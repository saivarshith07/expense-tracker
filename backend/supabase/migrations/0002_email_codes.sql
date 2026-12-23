-- Login by a code sent to the person's email.

-- Email login also lets anyone who calls Supabase directly put a password on an
-- invited address they don't own. Passwords prove nothing, so they open nothing.
create function private.used_password() returns boolean
language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() -> 'amr', '[]'::jsonb) @> '[{"method": "password"}]'::jsonb;
$$;

create or replace function private.is_invited() returns boolean
language sql stable security definer set search_path = '' as $$
  select not private.used_password() and exists (
    select 1 from auth.users u join public.invites i on i.email = lower(u.email)
    where u.id = auth.uid()
  );
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select not private.used_password() and exists (
    select 1 from auth.users u join public.invites i on i.email = lower(u.email)
    where u.id = auth.uid() and i.is_admin
  );
$$;

-- Asking for a code already creates a user, so "joined" now means they have
-- logged in and started.
create or replace function public.list_friends() returns table (email text, is_admin boolean, joined boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'admin only' using errcode = '42501';
  end if;
  return query
    select i.email, i.is_admin,
      exists (select 1 from auth.users u join public.profiles p on p.user_id = u.id
              where lower(u.email) = i.email)
    from public.invites i order by i.is_admin desc, i.email;
end $$;

-- Invited people may join by emailed code, or by Google once that is set up.
-- Both prove the person owns the address.
create or replace function public.check_invite(event jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if event -> 'user' -> 'app_metadata' ->> 'provider' in ('email', 'google')
    and exists (select 1 from public.invites i
             where i.email = lower(btrim(event -> 'user' ->> 'email'))) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'not_invited'));
end $$;

revoke execute on function private.used_password() from public, anon, authenticated;
