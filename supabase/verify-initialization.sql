-- Read-only. Run as project owner after schema.sql succeeds.
select 'kitchen tables (expected 7)' as check_name, count(*)::integer as actual
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' and c.relname in ('kitchen_admins','kitchen_members','categories','dishes','orders','order_items','favorites')
union all
select 'tables with RLS enabled (expected 7)', count(*)::integer
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' and c.relrowsecurity and c.relname in ('kitchen_admins','kitchen_members','categories','dishes','orders','order_items','favorites')
union all
select 'kitchen functions (expected 5)', count(*)::integer
from information_schema.routines where routine_schema='public' and routine_name in ('is_admin','is_member','submit_order','transition_order','delete_my_data')
union all
select 'private dish-images bucket (expected 1)', count(*)::integer
from storage.buckets where id='dish-images' and not public
union all
select 'realtime kitchen tables (expected 3)', count(*)::integer
from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename in ('orders','dishes','categories')
union all
select 'initial categories (expected 11 before edits)', count(*)::integer
from public.categories
order by check_name;
