-- Admin panel and promo codes. Run once in Supabase's SQL Editor, after 0001_init.sql.

create table if not exists public.promo_codes (
  code       text primary key check (code ~ '^[A-Z0-9]{4,20}$'),
  kind       text not null check (kind in ('days', 'percent')),
  value      integer not null check (value > 0),
  max_uses   integer check (max_uses > 0),
  expires_at timestamptz,
  active     boolean not null default true,
  note       text not null default '',
  created_at timestamptz not null default now(),
  check ((kind = 'days' and value <= 730) or (kind = 'percent' and value < 100))
);

-- The primary key allows each account to use a code once. A discount tied to a payment
-- is released when that payment is rejected or removed.
create table if not exists public.promo_redemptions (
  code        text not null references public.promo_codes on delete cascade,
  telegram_id bigint not null,
  payment_id  uuid references public.payments on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (code, telegram_id)
);

alter table public.payments add column if not exists promo_code text;

-- Record of manual activations and deactivations.
create table if not exists public.access_log (
  id          bigint generated always as identity primary key,
  telegram_id bigint not null references public.users on delete cascade,
  action      text not null check (action in ('grant', 'revoke')),
  days        integer,
  note        text not null default '',
  created_at  timestamptz not null default now()
);

alter table public.promo_codes       enable row level security;
alter table public.promo_redemptions enable row level security;
alter table public.access_log        enable row level security;

grant select, insert, update, delete on public.promo_codes, public.promo_redemptions, public.access_log to service_role;

/* Locks the code so concurrent uses cannot exceed the limit, and says why it cannot be used (or null). */
create or replace function public.promo_problem(p_code text, p_telegram_id bigint) returns text
language plpgsql set search_path = public as $$
declare
  promo public.promo_codes;
begin
  select * into promo from promo_codes where code = p_code for update;
  if not found or not promo.active then return 'promo_invalid'; end if;
  if promo.expires_at <= now() then return 'promo_expired'; end if;
  if exists (select 1 from promo_redemptions where code = p_code and telegram_id = p_telegram_id) then return 'promo_used'; end if;
  if promo.max_uses <= (select count(*) from promo_redemptions where code = p_code) then return 'promo_exhausted'; end if;
  return null;
end $$;

create or replace function public.check_promo(p_code text, p_telegram_id bigint) returns jsonb
language plpgsql set search_path = public as $$
declare
  problem text := promo_problem(p_code, p_telegram_id);
begin
  if problem is not null then return jsonb_build_object('error', problem); end if;
  return (select jsonb_build_object('kind', kind, 'value', value) from promo_codes where code = p_code);
end $$;

/* Uses a free-days code: the days are added after any access the user still has. */
create or replace function public.redeem_days_promo(p_code text, p_telegram_id bigint) returns jsonb
language plpgsql set search_path = public as $$
declare
  problem text := promo_problem(p_code, p_telegram_id);
  promo public.promo_codes;
  until_date timestamptz;
begin
  if problem is not null then return jsonb_build_object('error', problem); end if;
  select * into promo from promo_codes where code = p_code;
  if promo.kind <> 'days' then return jsonb_build_object('error', 'promo_invalid'); end if;

  update users set paid_until = greatest(now(), trial_ends_at, coalesce(paid_until, now())) + make_interval(days => promo.value)
  where telegram_id = p_telegram_id returning paid_until into until_date;
  if not found then return jsonb_build_object('error', 'promo_invalid'); end if;

  insert into promo_redemptions (code, telegram_id) values (p_code, p_telegram_id);
  return jsonb_build_object('kind', 'days', 'value', promo.value, 'paid_until', until_date);
end $$;

/* Creates a discounted payment and claims the code in one step. */
create or replace function public.create_promo_payment(p_code text, p_telegram_id bigint, p_amount_label text, p_days integer) returns jsonb
language plpgsql set search_path = public as $$
declare
  problem text := promo_problem(p_code, p_telegram_id);
  payment public.payments;
begin
  if problem is not null then return jsonb_build_object('error', problem); end if;
  insert into payments (telegram_id, amount_label, days, promo_code) values (p_telegram_id, p_amount_label, p_days, p_code) returning * into payment;
  insert into promo_redemptions (code, telegram_id, payment_id) values (p_code, p_telegram_id, payment.id);
  return to_jsonb(payment);
end $$;

create or replace function public.reject_payment(p_payment_id uuid) returns table (telegram_id bigint)
language plpgsql set search_path = public as $$
#variable_conflict use_column
declare
  rejected bigint;
begin
  update payments p set status = 'rejected', reviewed_at = now()
  where p.id = p_payment_id and p.status = 'pending' returning p.telegram_id into rejected;
  if not found then return; end if;
  delete from promo_redemptions r where r.payment_id = p_payment_id;
  return query select rejected;
end $$;

/* Manual activation: adds days after any access the user still has. */
create or replace function public.admin_grant(p_telegram_id bigint, p_days integer, p_note text) returns table (paid_until timestamptz)
language plpgsql set search_path = public as $$
#variable_conflict use_column
begin
  return query
  with changed as (
    update users u set paid_until = greatest(now(), u.trial_ends_at, coalesce(u.paid_until, now())) + make_interval(days => p_days)
    where u.telegram_id = p_telegram_id returning u.paid_until
  ), logged as (
    insert into access_log (telegram_id, action, days, note) select p_telegram_id, 'grant', p_days, p_note from changed
  )
  select changed.paid_until from changed;
end $$;

/* Ends access now, including any trial left. The one-time trial record is not reset. */
create or replace function public.admin_revoke(p_telegram_id bigint, p_note text) returns table (telegram_id bigint)
language plpgsql set search_path = public as $$
#variable_conflict use_column
begin
  return query
  with changed as (
    update users u set paid_until = null, trial_ends_at = least(u.trial_ends_at, now())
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
    'expired',  count(*) filter (where coalesce(paid_until <= now(), true) and trial_ends_at <= now()),
    'pending',  (select count(*) from payments where status = 'pending'),
    'approved30', (select count(*) from payments where status = 'approved' and reviewed_at > now() - interval '30 days')
  ) from users
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'promo_problem(text, bigint)', 'check_promo(text, bigint)', 'redeem_days_promo(text, bigint)',
    'create_promo_payment(text, bigint, text, integer)', 'reject_payment(uuid)',
    'admin_grant(bigint, integer, text)', 'admin_revoke(bigint, text)', 'admin_stats()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', fn);
    execute format('grant execute on function public.%s to service_role', fn);
  end loop;
end $$;
