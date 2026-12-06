-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Only the server (secret key) can read or write. Browsers have no access at all.

create table if not exists public.users (
  telegram_id   bigint primary key,
  first_name    text not null default '',
  username      text,
  language_code text,
  trial_ends_at timestamptz not null,
  paid_until    timestamptz,
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now()
);

-- One row per Telegram account, ever. Do not delete rows here: it keeps the free trial
-- one-time even if the user row is removed and the same account signs up again.
create table if not exists public.trial_claims (
  telegram_id bigint primary key,
  started_at  timestamptz not null default now(),
  ends_at     timestamptz not null
);

create table if not exists public.user_state (
  telegram_id bigint primary key references public.users on delete cascade,
  state       jsonb,
  revision    integer not null default 0,
  updated_at  timestamptz not null default now()
);

create table if not exists public.payments (
  id                 uuid primary key default gen_random_uuid(),
  telegram_id        bigint not null references public.users on delete cascade,
  amount_label       text not null,
  days               integer not null check (days > 0),
  status             text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  screenshot_file_id text,
  created_at         timestamptz not null default now(),
  reviewed_at        timestamptz
);

create unique index if not exists payments_one_pending on public.payments (telegram_id) where status = 'pending';

alter table public.users        enable row level security;
alter table public.trial_claims enable row level security;
alter table public.user_state   enable row level security;
alter table public.payments     enable row level security;

grant select, insert, update, delete on public.users, public.trial_claims, public.user_state, public.payments to service_role;

/* Creates or refreshes a user. The trial dates come from trial_claims, which is written only once. */
create or replace function public.register_user(
  p_telegram_id bigint, p_first_name text, p_username text, p_language_code text, p_trial_days integer
) returns public.users
language plpgsql set search_path = public as $$
declare
  claim_end timestamptz;
  result public.users;
begin
  insert into trial_claims (telegram_id, ends_at)
  values (p_telegram_id, now() + make_interval(days => p_trial_days))
  on conflict (telegram_id) do nothing;

  select ends_at into claim_end from trial_claims where telegram_id = p_telegram_id;

  insert into users (telegram_id, first_name, username, language_code, trial_ends_at)
  values (p_telegram_id, p_first_name, p_username, p_language_code, claim_end)
  on conflict (telegram_id) do update
    set first_name = excluded.first_name, username = excluded.username,
        language_code = excluded.language_code, last_seen_at = now()
  returning * into result;

  insert into user_state (telegram_id) values (p_telegram_id) on conflict (telegram_id) do nothing;
  return result;
end $$;

/* Approves a pending payment and adds its days after whatever access the user still has.
   Returns no row when the payment was already reviewed, so a double tap cannot add days twice. */
create or replace function public.approve_payment(p_payment_id uuid)
returns table (telegram_id bigint, paid_until timestamptz)
language plpgsql set search_path = public as $$
#variable_conflict use_column
declare
  paid public.payments;
begin
  update payments set status = 'approved', reviewed_at = now()
  where id = p_payment_id and status = 'pending'
  returning * into paid;
  if not found then return; end if;

  return query
  update users u
  set paid_until = greatest(now(), u.trial_ends_at, coalesce(u.paid_until, now())) + make_interval(days => paid.days)
  where u.telegram_id = paid.telegram_id
  returning u.telegram_id, u.paid_until;
end $$;

revoke execute on function public.register_user(bigint, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.approve_payment(uuid) from public, anon, authenticated;
grant execute on function public.register_user(bigint, text, text, text, integer) to service_role;
grant execute on function public.approve_payment(uuid) to service_role;
