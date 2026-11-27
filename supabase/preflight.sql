-- Read-only. Run first; returns structure only, no orders, emails or passwords.
select c.relname as table_name,c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('kitchen_admins','kitchen_members','categories','dishes','orders','order_items','favorites')
order by c.relname;
select routine_name from information_schema.routines
where routine_schema='public' and routine_name in ('is_admin','is_member','submit_order','transition_order','delete_my_data')
order by routine_name;
select id,public,file_size_limit from storage.buckets where id='dish-images';
select tablename from pg_publication_tables where pubname='supabase_realtime' and schemaname='public'
and tablename in ('orders','dishes','categories');
