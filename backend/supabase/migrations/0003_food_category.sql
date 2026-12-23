-- A general Food category: in the starting list, and for people who have already started.

create or replace function public.start_account(p_currency text) returns void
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
    ('Essentials', 'Food'), ('Essentials', 'Groceries'), ('Essentials', 'Rent'), ('Essentials', 'Bills'),
    ('Essentials', 'Fuel & transport'), ('Essentials', 'Toiletries'),
    ('Lifestyle', 'Restaurants'), ('Lifestyle', 'Entertainment'), ('Lifestyle', 'Skincare'),
    ('Occasional', 'Clothes'), ('Occasional', 'Shoes'), ('Occasional', 'Bike servicing'),
    ('Occasional', 'Medical'), ('Occasional', 'Gifts'), ('Occasional', 'Repairs'),
    ('Occasional', 'Insurance'), ('Occasional', 'Other')
  ) as d (group_name, name)
  join public.groups g on g.name = d.group_name and g.user_id = auth.uid();
end $$;

-- Skips anyone who already has a category called Food, in any group, or no Essentials group.
insert into public.categories (user_id, group_id, name)
select g.user_id, g.id, 'Food'
from public.groups g
where g.name = 'Essentials'
  and not exists (select 1 from public.categories c
                  where c.user_id = g.user_id and lower(btrim(c.name)) = 'food');
