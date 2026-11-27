-- Optional: only for a DIFFERENT existing, voluntarily participating user.
-- Run as project owner after schema.sql succeeds.
-- This grants membership; it does NOT remove existing administrator access.
begin;
do $$
declare target uuid := 'REPLACE_WITH_MEMBER_AUTH_UID'::uuid;
begin
  if not exists(select 1 from auth.users where id=target) then
    raise exception 'Authentication user not found in this project';
  end if;
  if exists(select 1 from public.kitchen_admins where user_id=target) then
    raise exception 'This UID is already an administrator. Use a different test account; no permissions changed.';
  end if;
end $$;
insert into public.kitchen_members(user_id)
values ('REPLACE_WITH_MEMBER_AUTH_UID'::uuid)
on conflict (user_id) do nothing;

select m.user_id,
  case when a.user_id is not null then 'admin (also member)'
       else 'member' end as kitchen_role
from public.kitchen_members m
left join public.kitchen_admins a on a.user_id = m.user_id
where m.user_id = 'REPLACE_WITH_MEMBER_AUTH_UID'::uuid;
commit;
