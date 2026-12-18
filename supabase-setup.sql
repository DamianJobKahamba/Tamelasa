-- ============================================================================
-- TAMELASA database setup for Supabase
-- Run ONCE: Supabase dashboard > SQL Editor > New query > paste all > Run.
-- It is safe to run again (it uses "if not exists" / "or replace").
--
-- Roles:  user  < admin  < super_admin
--   user         a registered member (manages only their own profile)
--   admin        edits site content, sees members and reports
--   super_admin  everything above, plus roles, payment links, payment records
--
-- The rules below are enforced by the database itself (Row Level Security),
-- so hiding a page in the website is never the only protection.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  email          text,
  full_name      text,
  phone          text,
  university     text,
  region         text,
  year_of_study  text,
  role           text not null default 'user' check (role in ('user','admin','super_admin')),
  payment_status text not null default 'none' check (payment_status in ('none','paid')),
  reg_no         text unique,
  paid_at        timestamptz,
  consented_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- Derived status shown on the profile and used in reports
  status text generated always as (
    case
      when payment_status = 'paid' then 'confirmed'
      when coalesce(full_name,'') <> '' and coalesce(university,'') <> ''
           and coalesce(region,'') <> '' and coalesce(year_of_study,'') <> '' then 'payment_pending'
      else 'profile_incomplete'
    end
  ) stored
);

create sequence if not exists public.reg_no_seq start 1;

create table if not exists public.payments (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references public.profiles(id) on delete set null,
  kind         text not null check (kind in ('membership','donation')),
  amount       numeric(12,2) not null check (amount >= 0),
  fee          numeric(12,2) not null default 0 check (fee >= 0),
  currency     text not null default 'TZS',
  provider     text,
  provider_ref text,
  status       text not null default 'paid' check (status in ('pending','paid','failed')),
  source       text not null default 'manual' check (source in ('manual','webhook')),
  created_by   uuid,
  created_at   timestamptz not null default now(),
  unique (provider, provider_ref)
);

create table if not exists public.payment_links (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null check (kind in ('membership','donation')),
  label        text not null,
  url          text not null,
  amount_label text,
  active       boolean not null default true,
  updated_at   timestamptz not null default now()
);

create table if not exists public.site_content (
  id          uuid primary key default gen_random_uuid(),
  type        text not null check (type in ('news','event','opportunity','resource','photo','leader','branch')),
  title       text not null,
  summary     text,
  category    text,
  item_date   date,
  event_time  text,
  place       text,
  org         text,
  deadline    date,
  url         text,
  file_path   text,
  file_format text,
  year        text,
  published   boolean not null default true,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.audit_log (
  id         bigint generated always as identity primary key,
  actor      uuid,
  actor_name text,
  action     text not null,
  target     text,
  details    jsonb,
  created_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles(role);
create index if not exists profiles_status_idx on public.profiles(status);
create index if not exists site_content_type_idx on public.site_content(type, item_date desc);
create index if not exists audit_created_idx on public.audit_log(created_at desc);

-- ---------------------------------------------------------------------------
-- 2. Helper functions
-- ---------------------------------------------------------------------------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role in ('admin','super_admin') from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'super_admin' from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.actor_name() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(full_name,''), email) from public.profiles where id = auth.uid()
$$;

-- ---------------------------------------------------------------------------
-- 3. Create a profile automatically when someone signs up
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, consented_at)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    case when (new.raw_user_meta_data ->> 'consented') = 'true' then now() end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 4. Protect sensitive profile columns
--    Members can edit their own name, phone, university, region and year.
--    They can NOT change role, registration number or payment status.
--    (The SQL editor and the payment webhook run without a logged-in user,
--     so they are allowed; that is how the first super admin is created.)
-- ---------------------------------------------------------------------------

create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();

  if auth.uid() is not null and not public.is_super_admin() then
    if new.id is distinct from old.id
       or new.email is distinct from old.email
       or new.role is distinct from old.role
       or new.reg_no is distinct from old.reg_no
       or new.payment_status is distinct from old.payment_status
       or new.paid_at is distinct from old.paid_at then
      raise exception 'You are not allowed to change this information';
    end if;
  end if;

  if old.role = 'super_admin' and new.role <> 'super_admin'
     and (select count(*) from public.profiles where role = 'super_admin') <= 1 then
    raise exception 'There must always be at least one super admin';
  end if;

  return new;
end $$;

drop trigger if exists protect_profile_trg on public.profiles;
create trigger protect_profile_trg
  before update on public.profiles
  for each row execute function public.protect_profile();

create or replace function public.touch_content() returns trigger
language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists touch_content_trg on public.site_content;
create trigger touch_content_trg before update on public.site_content
  for each row execute function public.touch_content();

-- ---------------------------------------------------------------------------
-- 5. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles       enable row level security;
alter table public.payments       enable row level security;
alter table public.payment_links  enable row level security;
alter table public.site_content   enable row level security;
alter table public.audit_log      enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- payments: members see their own; admins see all; nobody inserts directly
drop policy if exists payments_select on public.payments;
create policy payments_select on public.payments for select
  using (user_id = auth.uid() or public.is_admin());

-- payment links: everyone can read active links; only super admins change them
drop policy if exists links_select on public.payment_links;
create policy links_select on public.payment_links for select
  using (active or public.is_admin());

drop policy if exists links_insert on public.payment_links;
create policy links_insert on public.payment_links for insert with check (public.is_super_admin());
drop policy if exists links_update on public.payment_links;
create policy links_update on public.payment_links for update using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists links_delete on public.payment_links;
create policy links_delete on public.payment_links for delete using (public.is_super_admin());

-- site content: everyone reads published items; admins manage
drop policy if exists content_select on public.site_content;
create policy content_select on public.site_content for select
  using (published or public.is_admin());

drop policy if exists content_insert on public.site_content;
create policy content_insert on public.site_content for insert with check (public.is_admin());
drop policy if exists content_update on public.site_content;
create policy content_update on public.site_content for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists content_delete on public.site_content;
create policy content_delete on public.site_content for delete using (public.is_admin());

-- audit log: super admins can read; rows are written only by the functions below
drop policy if exists audit_select on public.audit_log;
create policy audit_select on public.audit_log for select using (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- 6. Actions that need extra checks (called by the website or the webhook)
-- ---------------------------------------------------------------------------

-- Change someone's role (super admin only)
create or replace function public.set_user_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = public as $$
declare old_r text; who text;
begin
  if not public.is_super_admin() then raise exception 'Only a super admin can change roles'; end if;
  if new_role not in ('user','admin','super_admin') then raise exception 'Invalid role'; end if;
  select role, coalesce(nullif(full_name,''), email) into old_r, who from public.profiles where id = target;
  if old_r is null then raise exception 'Member not found'; end if;
  if old_r = 'super_admin' and new_role <> 'super_admin'
     and (select count(*) from public.profiles where role = 'super_admin') <= 1 then
    raise exception 'There must always be at least one super admin';
  end if;
  update public.profiles set role = new_role where id = target;
  insert into public.audit_log (actor, actor_name, action, target, details)
  values (auth.uid(), public.actor_name(), 'role_changed', target::text,
          jsonb_build_object('member', who, 'from', old_r, 'to', new_role));
end $$;

-- Confirm a membership payment and assign the registration number.
-- Called by a super admin (manual) or by the payment webhook (service role).
create or replace function public.confirm_membership(
  p_user uuid, p_amount numeric, p_fee numeric default 0,
  p_provider text default null, p_ref text default null, p_source text default 'manual'
) returns text
language plpgsql security definer set search_path = public as $$
declare v_reg text; who text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' and not public.is_super_admin() then
    raise exception 'Not allowed';
  end if;
  select reg_no, coalesce(nullif(full_name,''), email) into v_reg, who from public.profiles where id = p_user;
  if not found then raise exception 'Member not found'; end if;

  -- The same provider reference is never recorded twice
  if p_ref is not null and exists (
       select 1 from public.payments where provider is not distinct from p_provider and provider_ref = p_ref) then
    return coalesce(v_reg, 'already recorded');
  end if;

  insert into public.payments (user_id, kind, amount, fee, provider, provider_ref, status, source, created_by)
  values (p_user, 'membership', p_amount, coalesce(p_fee,0), p_provider, p_ref, 'paid',
          case when p_source = 'webhook' then 'webhook' else 'manual' end, auth.uid());

  if v_reg is null then
    v_reg := 'TAM-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.reg_no_seq')::text, 5, '0');
  end if;

  update public.profiles
     set payment_status = 'paid', paid_at = coalesce(paid_at, now()), reg_no = v_reg
   where id = p_user;

  insert into public.audit_log (actor, actor_name, action, target, details)
  values (auth.uid(), coalesce(public.actor_name(), 'system'), 'membership_confirmed', p_user::text,
          jsonb_build_object('member', who, 'amount', p_amount, 'fee', coalesce(p_fee,0),
                             'provider', p_provider, 'reference', p_ref, 'reg_no', v_reg));
  return v_reg;
end $$;

-- Record a donation (super admin or webhook)
create or replace function public.record_donation(
  p_amount numeric, p_fee numeric default 0,
  p_provider text default null, p_ref text default null, p_source text default 'manual'
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role' and not public.is_super_admin() then
    raise exception 'Not allowed';
  end if;
  if p_ref is not null and exists (
       select 1 from public.payments where provider is not distinct from p_provider and provider_ref = p_ref) then
    return;
  end if;
  insert into public.payments (kind, amount, fee, provider, provider_ref, status, source, created_by)
  values ('donation', p_amount, coalesce(p_fee,0), p_provider, p_ref, 'paid',
          case when p_source = 'webhook' then 'webhook' else 'manual' end, auth.uid());
  insert into public.audit_log (actor, actor_name, action, target, details)
  values (auth.uid(), coalesce(public.actor_name(), 'system'), 'donation_recorded', null,
          jsonb_build_object('amount', p_amount, 'fee', coalesce(p_fee,0), 'provider', p_provider, 'reference', p_ref));
end $$;

-- Write an entry to the audit log (admins): viewing or exporting member data
create or replace function public.log_event(p_action text, p_details jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  insert into public.audit_log (actor, actor_name, action, details)
  values (auth.uid(), public.actor_name(), left(p_action, 80), p_details);
end $$;

-- Numbers for the admin dashboard (admins only)
create or replace function public.report_summary() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  select jsonb_build_object(
    'totals', jsonb_build_object(
      'accounts',           (select count(*) from public.profiles),
      'confirmed',          (select count(*) from public.profiles where status = 'confirmed'),
      'payment_pending',    (select count(*) from public.profiles where status = 'payment_pending'),
      'profile_incomplete', (select count(*) from public.profiles where status = 'profile_incomplete')
    ),
    'by_region', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select coalesce(nullif(region,''), 'Not set') as name, count(*) as accounts,
               count(*) filter (where status = 'confirmed') as confirmed
          from public.profiles group by 1 order by 2 desc) x),
    'by_university', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select coalesce(nullif(university,''), 'Not set') as name, count(*) as accounts,
               count(*) filter (where status = 'confirmed') as confirmed
          from public.profiles group by 1 order by 2 desc) x),
    'by_year', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select coalesce(nullif(year_of_study,''), 'Not set') as name, count(*) as accounts,
               count(*) filter (where status = 'confirmed') as confirmed
          from public.profiles group by 1 order by 2 desc) x),
    'monthly', (select coalesce(jsonb_agg(x order by x.month), '[]'::jsonb) from (
        select to_char(date_trunc('month', created_at), 'YYYY-MM') as month, count(*) as accounts,
               count(*) filter (where status = 'confirmed') as confirmed
          from public.profiles group by 1) x),
    'payments', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select kind, count(*) as count, coalesce(sum(amount),0) as amount, coalesce(sum(fee),0) as fees
          from public.payments where status = 'paid' group by kind) x)
  ) into r;
  return r;
end $$;

-- Only logged-in users may call these (and the function checks the role inside)
revoke execute on function public.set_user_role(uuid, text) from public, anon;
revoke execute on function public.confirm_membership(uuid, numeric, numeric, text, text, text) from public, anon;
revoke execute on function public.record_donation(numeric, numeric, text, text, text) from public, anon;
revoke execute on function public.log_event(text, jsonb) from public, anon;
revoke execute on function public.report_summary() from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated, service_role;
grant execute on function public.confirm_membership(uuid, numeric, numeric, text, text, text) to authenticated, service_role;
grant execute on function public.record_donation(numeric, numeric, text, text, text) to authenticated, service_role;
grant execute on function public.log_event(text, jsonb) to authenticated, service_role;
grant execute on function public.report_summary() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 7. File storage for documents (public to read, admins upload)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('documents', 'documents', true)
on conflict (id) do nothing;

drop policy if exists documents_read on storage.objects;
create policy documents_read on storage.objects for select using (bucket_id = 'documents');
drop policy if exists documents_insert on storage.objects;
create policy documents_insert on storage.objects for insert with check (bucket_id = 'documents' and public.is_admin());
drop policy if exists documents_update on storage.objects;
create policy documents_update on storage.objects for update using (bucket_id = 'documents' and public.is_admin());
drop policy if exists documents_delete on storage.objects;
create policy documents_delete on storage.objects for delete using (bucket_id = 'documents' and public.is_admin());

-- ---------------------------------------------------------------------------
-- 8. Make YOURSELF the first super admin
--    1) Create your account on the website (signup.html) and confirm the email.
--    2) Replace the email below with yours and run just this one line:
--
--    update public.profiles set role = 'super_admin' where email = 'you@example.com';
--
--    After that you can grant admin or super admin to others inside the admin panel.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- Table permissions (required: new Supabase tables are not readable until granted)
-- Row-level security still decides which rows each person can see or change.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.payments to authenticated;
grant select on public.payment_links to anon, authenticated;
grant insert, update, delete on public.payment_links to authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
grant select on public.audit_log to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_super_admin() to anon, authenticated;
grant execute on function public.actor_name() to authenticated;

-- extra content fields (pictures, ordering)
alter table public.site_content add column if not exists image text;
alter table public.site_content add column if not exists sort_order integer;
