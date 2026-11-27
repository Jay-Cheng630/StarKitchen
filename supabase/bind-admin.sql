-- Run in Supabase SQL Editor as project owner after schema.sql succeeds.
-- Replace the placeholder with your existing Authentication user's UID.
-- An administrator is automatically a member through is_member().
insert into public.kitchen_admins(user_id)
values ('REPLACE_WITH_ADMIN_AUTH_UID'::uuid)
on conflict (user_id) do nothing;

select user_id, 'admin (also member)' as kitchen_role
from public.kitchen_admins
where user_id = 'REPLACE_WITH_ADMIN_AUTH_UID'::uuid;
