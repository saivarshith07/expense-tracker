-- Expense tracker: tables, access rules and functions.
-- Row-level security is what keeps people's expenses private. The website's
-- key is public, so every table must stay protected here.

create schema if not exists private;

-- Tables -------------------------------------------------------------------

create table public.invites (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%'),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index invites_one_admin on public.invites (is_admin) where is_admin;

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  now_and_then boolean not null default false,
  position integer not null default 0,
  unique (id, user_id)
);
create unique index groups_name_per_person on public.groups (user_id, lower(btrim(name)));

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  group_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  -- Both columns, so a category can only use a group of the same person.
  foreign key (group_id, user_id) references public.groups (id, user_id)
);
create unique index categories_name_per_person on public.categories (user_id, lower(btrim(name)));
create index categories_group on public.categories (group_id, user_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id uuid not null,
  amount numeric(12, 2) not null check (amount > 0),
  -- One day of slack, because "today" is the date on the person's device.
  spent_on date not null check (spent_on <= current_date + 1),
  name text check (char_length(name) <= 80),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (category_id, user_id) references public.categories (id, user_id)
);
create index expenses_by_date on public.expenses (user_id, spent_on desc, id);
create index expenses_category on public.expenses (category_id, user_id);

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger expenses_touch before update on public.expenses
  for each row execute function private.touch_updated_at();

-- Who is asking --------------------------------------------------------------
-- These read the invite list on every request, so removing an invite blocks
-- the person straight away, even if they are still logged in.

create function private.is_invited() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.invites i on i.email = lower(u.email)
    where u.id = auth.uid()
  );
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join public.invites i on i.email = lower(u.email)
    where u.id = auth.uid() and i.is_admin
  );
$$;

-- Access rules ---------------------------------------------------------------

alter table public.invites enable row level security;
alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.categories enable row level security;
alter table public.expenses enable row level security;

create policy own_rows on public.profiles for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_invited()))
  with check (user_id = (select auth.uid()) and (select private.is_invited()));
create policy own_rows on public.groups for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_invited()))
  with check (user_id = (select auth.uid()) and (select private.is_invited()));
create policy own_rows on public.categories for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_invited()))
  with check (user_id = (select auth.uid()) and (select private.is_invited()));
create policy own_rows on public.expenses for all to authenticated
  using (user_id = (select auth.uid()) and (select private.is_invited()))
  with check (user_id = (select auth.uid()) and (select private.is_invited()));

-- The admin row itself can only be changed in the Supabase dashboard.
create policy admin_reads on public.invites for select to authenticated
  using ((select private.is_admin()));
create policy admin_adds on public.invites for insert to authenticated
  with check ((select private.is_admin()) and not is_admin);
create policy admin_removes on public.invites for delete to authenticated
  using ((select private.is_admin()) and not is_admin);

revoke all on public.invites, public.profiles, public.groups, public.categories, public.expenses
  from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.groups, public.categories, public.expenses
  to authenticated;
grant select, insert, delete on public.invites to authenticated;
grant usage on schema private to authenticated;

-- Functions the website calls --------------------------------------------------

create function public.my_account() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'invited', private.is_invited(),
    'admin', private.is_admin(),
    'currency', (select p.currency from public.profiles p
                 where p.user_id = auth.uid() and private.is_invited())
  );
$$;

-- First visit: saves the currency and copies the predefined list, once.
create function public.start_account(p_currency text) returns void
language plpgsql set search_path = '' as $$
begin
  insert into public.profiles (user_id, currency) values (auth.uid(), p_currency)
    on conflict (user_id) do nothing;
  if not found then return; end if;

  insert into public.groups (name, now_and_then, position) values
    ('Essentials', false, 0), ('Lifestyle', false, 1), ('Occasional', true, 2);

  insert into public.categories (group_id, name)
  select g.id, d.name
  from (values
    ('Essentials', 'Groceries'), ('Essentials', 'Rent'), ('Essentials', 'Bills'),
    ('Essentials', 'Fuel & transport'), ('Essentials', 'Toiletries'),
    ('Lifestyle', 'Restaurants'), ('Lifestyle', 'Entertainment'), ('Lifestyle', 'Skincare'),
    ('Occasional', 'Clothes'), ('Occasional', 'Shoes'), ('Occasional', 'Bike servicing'),
    ('Occasional', 'Medical'), ('Occasional', 'Gifts'), ('Occasional', 'Repairs'),
    ('Occasional', 'Insurance'), ('Occasional', 'Other')
  ) as d (group_name, name)
  join public.groups g on g.name = d.group_name and g.user_id = auth.uid();
end $$;

create function public.list_friends() returns table (email text, is_admin boolean, joined boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
    select i.email, i.is_admin,
      exists (select 1 from auth.users u where lower(u.email) = i.email)
    from public.invites i order by i.is_admin desc, i.email;
end $$;

-- A tiny real request, used to keep a free project awake.
create function public.ping() returns integer
language sql stable set search_path = '' as $$ select 1 $$;

-- Supabase calls this before creating a user. Anyone not invited is refused.
-- So is any sign-up that isn't through Google, because only Google proves the
-- person owns the invited address.
create function public.check_invite(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if event -> 'user' -> 'app_metadata' ->> 'provider' = 'google'
    and exists (select 1 from public.invites i
             where i.email = lower(btrim(event -> 'user' ->> 'email'))) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'not_invited'));
end $$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.is_invited(), private.is_admin() to authenticated;

revoke execute on function public.my_account(), public.start_account(text),
  public.list_friends(), public.ping(), public.check_invite(jsonb)
  from public, anon, authenticated;
grant execute on function public.my_account(), public.start_account(text), public.list_friends()
  to authenticated;
grant execute on function public.ping() to anon, authenticated;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.check_invite(jsonb) to supabase_auth_admin;
