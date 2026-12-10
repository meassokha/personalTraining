-- Trial on request, and a place for the KHQR image. Run once in Supabase's SQL Editor,
-- after 0002_admin.sql and BEFORE deploying the app version that needs it.

-- True until the account has used, or given up, its one free trial.
alter table public.users add column if not exists trial_available boolean not null default false;

create table if not exists public.app_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
grant select, insert, update, delete on public.app_settings to service_role;

/* Creates or refreshes a user. A new account has no access until it starts the trial or pays. */
create or replace function public.register_user(
  p_telegram_id bigint, p_first_name text, p_username text, p_language_code text, p_trial_days integer
) returns public.users
language plpgsql set search_path = public as $$
declare
  claim_end timestamptz;
  result public.users;
begin
  select ends_at into claim_end from trial_claims where telegram_id = p_telegram_id;

  insert into users (telegram_id, first_name, username, language_code, trial_ends_at, trial_available)
  values (p_telegram_id, p_first_name, p_username, p_language_code, coalesce(claim_end, now()), claim_end is null)
  on conflict (telegram_id) do update
    set first_name = excluded.first_name, username = excluded.username,
        language_code = excluded.language_code, last_seen_at = now()
  returning * into result;

  insert into user_state (telegram_id) values (p_telegram_id) on conflict (telegram_id) do nothing;
  return result;
end $$;

/* Starts the one-time trial. Returns no row if it was already used. */
create or replace function public.start_trial(p_telegram_id bigint, p_trial_days integer) returns setof public.users
language plpgsql set search_path = public as $$
declare
  claim_end timestamptz;
begin
  insert into trial_claims (telegram_id, ends_at)
  select telegram_id, now() + make_interval(days => p_trial_days) from users
  where telegram_id = p_telegram_id and trial_available
  on conflict (telegram_id) do nothing
  returning ends_at into claim_end;
  if claim_end is null then return; end if;

  return query
  update users set trial_ends_at = claim_end, trial_available = false
  where telegram_id = p_telegram_id returning *;
end $$;

/* Paying, redeeming days, a manual activation or a deactivation all end the offer of a trial. */
create or replace function public.close_trial_offer() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.trial_available and (new.paid_until is distinct from old.paid_until or new.trial_ends_at is distinct from old.trial_ends_at) then
    new.trial_available := false;
    insert into trial_claims (telegram_id, ends_at) values (new.telegram_id, now()) on conflict (telegram_id) do nothing;
  end if;
  return new;
end $$;

drop trigger if exists users_close_trial_offer on public.users;
create trigger users_close_trial_offer before update of paid_until, trial_ends_at on public.users
for each row execute function public.close_trial_offer();

/* Deactivating a never-started account changes no date, so the offer is closed explicitly. */
create or replace function public.admin_revoke(p_telegram_id bigint, p_note text) returns table (telegram_id bigint)
language plpgsql set search_path = public as $$
#variable_conflict use_column
begin
  insert into trial_claims (telegram_id, ends_at)
  select u.telegram_id, now() from users u where u.telegram_id = p_telegram_id
  on conflict (telegram_id) do nothing;

  return query
  with changed as (
    update users u set paid_until = null, trial_ends_at = least(u.trial_ends_at, now()), trial_available = false
    where u.telegram_id = p_telegram_id returning u.telegram_id
  ), logged as (
    insert into access_log (telegram_id, action, note) select changed.telegram_id, 'revoke', p_note from changed
  )
  select changed.telegram_id from changed;
end $$;

create or replace function public.admin_stats() returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'users',    count(*),
    'trial',    count(*) filter (where coalesce(paid_until <= now(), true) and trial_ends_at > now()),
    'active',   count(*) filter (where paid_until > now()),
    'expired',  count(*) filter (where coalesce(paid_until <= now(), true) and trial_ends_at <= now() and not trial_available),
    'pending',  (select count(*) from payments where status = 'pending'),
    'approved30', (select count(*) from payments where status = 'approved' and reviewed_at > now() - interval '30 days')
  ) from users
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array['start_trial(bigint, integer)', 'close_trial_offer()'] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', fn);
    execute format('grant execute on function public.%s to service_role', fn);
  end loop;
end $$;
