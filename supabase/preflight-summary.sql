-- Read-only: all four checks in ONE result grid. Run as project owner.
-- Initialize only if all four existing_count values are 0.
select '1 kitchen tables' as check_name, count(*)::integer as existing_count
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('kitchen_admins','kitchen_members','categories','dishes','orders','order_items','favorites')
union all
select '2 kitchen functions', count(*)::integer
from information_schema.routines
where routine_schema='public' and routine_name in ('is_admin','is_member','submit_order','transition_order','delete_my_data')
union all
select '3 dish-images bucket', count(*)::integer
from storage.buckets where id='dish-images'
union all
select '4 realtime kitchen tables', count(*)::integer
from pg_publication_tables where pubname='supabase_realtime' and schemaname='public'
and tablename in ('orders','dishes','categories')
order by check_name;
