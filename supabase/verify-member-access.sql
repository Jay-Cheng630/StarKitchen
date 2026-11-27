-- Project owner SQL Editor only. Replace the UID below once.
-- Read-only RLS smoke test; NOT a real Auth login or Realtime test.
-- No users, orders, permissions or policies are changed.
begin read only;
select set_config('request.jwt.claim.sub', 'REPLACE_WITH_MEMBER_AUTH_UID', true);
select set_config('request.jwt.claims', jsonb_build_object('sub', current_setting('request.jwt.claim.sub'), 'role', 'authenticated')::text, true);
do $$
begin
 if not exists(select 1 from auth.users where id=auth.uid()) then
   raise exception 'Authentication user not found';
 end if;
 if exists(select 1 from public.kitchen_admins where user_id=auth.uid()) then
   raise exception 'Use an ordinary member UID, not an administrator';
 end if;
end $$;
set local role authenticated;
select
 current_user = 'authenticated' as authenticated_role,
 public.is_member() as member_allowed,
 not public.is_admin() as not_admin,
 not has_table_privilege(current_user,'public.kitchen_admins','INSERT') as cannot_self_grant_admin,
 not has_table_privilege(current_user,'public.kitchen_members','INSERT') as cannot_self_grant_membership,
 not has_table_privilege(current_user,'public.orders','INSERT') as cannot_bypass_order_rpc,
 row_security_active('public.dishes') as dish_rls_active,
 row_security_active('public.orders') as order_rls_active,
 not exists(select 1 from public.orders where user_id<>auth.uid()) as no_foreign_orders_visible;
rollback;
