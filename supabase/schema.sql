-- Apply once as project owner when the FOUR preflight-summary counts are 0.
-- Existing Authentication accounts are preserved. This does not reset the project.
-- Run the COMPLETE file (begin through commit), not selected lines.
begin;
do $$
begin
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('kitchen_admins','kitchen_members','categories','dishes','orders','order_items','favorites'))
 or exists(select 1 from information_schema.routines where routine_schema='public' and routine_name in ('is_admin','is_member','submit_order','transition_order','delete_my_data'))
 or exists(select 1 from storage.buckets where id='dish-images')
 or exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename in ('orders','dishes','categories'))
 then raise exception 'Existing kitchen structure detected. Initialization stopped without resetting data. Run preflight-summary.sql and review existing structure first.';
 end if;
end $$;
create table public.kitchen_admins(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.kitchen_admins enable row level security;
revoke all on public.kitchen_admins from anon,authenticated;
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.kitchen_admins where user_id=auth.uid()) $$;
revoke all on function public.is_admin() from public,anon;
grant execute on function public.is_admin() to authenticated;
create table public.kitchen_members(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.kitchen_members enable row level security;
revoke all on public.kitchen_members from anon,authenticated;
create function public.is_member() returns boolean language sql stable security definer set search_path='' as $$ select public.is_admin() or exists(select 1 from public.kitchen_members where user_id=auth.uid()) $$;
revoke all on function public.is_member() from public,anon;
grant execute on function public.is_member() to authenticated;

create table public.categories(id uuid primary key default gen_random_uuid(),name text not null unique check(length(trim(name)) between 1 and 30),position integer not null default 0);
create table public.dishes(id uuid primary key default gen_random_uuid(),category_id uuid not null references public.categories(id),name text not null check(length(trim(name)) between 1 and 60),description text not null default '' check(length(description)<=300),ingredients text not null default '' check(length(ingredients)<=500),image_path text not null default '' check(length(image_path)<=500 and image_path !~ '^https?://'),recommended boolean not null default false,active boolean not null default true,position integer not null default 0);
create table public.orders(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,status text not null default 'pending' check(status in ('pending','accepted','preparing','completed','cancelled')),note text not null default '' check(length(note)<=500),request_key uuid not null,payload jsonb not null,created_at timestamptz not null default now(),unique(user_id,request_key));
create table public.order_items(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id) on delete cascade,dish_id uuid references public.dishes(id) on delete set null,name text not null,quantity integer not null check(quantity between 1 and 99),note text not null default '' check(length(note)<=300),image_path text not null default '',unique(order_id,dish_id));
create table public.favorites(user_id uuid not null references auth.users(id) on delete cascade,dish_id uuid not null references public.dishes(id) on delete cascade,primary key(user_id,dish_id));
create index on public.orders(user_id,created_at desc);
create index on public.order_items(order_id);
create index on public.dishes(category_id,position);
alter table public.categories enable row level security;
alter table public.dishes enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.favorites enable row level security;
revoke all on public.categories,public.dishes,public.orders,public.order_items,public.favorites from anon,authenticated;
grant select,insert,update,delete on public.categories,public.dishes to authenticated;
grant select on public.orders,public.order_items to authenticated;
grant select,insert,delete on public.favorites to authenticated;
create policy category_read on public.categories for select to authenticated using(public.is_member());
create policy category_admin on public.categories for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy dish_read on public.dishes for select to authenticated using((active and public.is_member()) or public.is_admin());
create policy dish_admin on public.dishes for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy order_read on public.orders for select to authenticated using((user_id=auth.uid() and public.is_member()) or public.is_admin());
create policy item_read on public.order_items for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and (o.user_id=auth.uid() or public.is_admin())));
create policy favorite_own on public.favorites for all to authenticated using(user_id=auth.uid() and public.is_member()) with check(user_id=auth.uid() and public.is_member());

create function public.submit_order(p_key uuid,p_items jsonb,p_note text default '') returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); result uuid; existing public.orders; line jsonb; dish public.dishes; qty integer; ids uuid[]:='{}'; payload_value jsonb;
begin
 if uid is null then raise exception '请先登录'; end if;
 if not public.is_member() then raise exception '此账号尚未获准使用私人厨房';end if;
 if p_key is null or p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items) not between 1 and 50 or length(p_items::text)>30000 or p_note is null or length(p_note)>500 then raise exception '菜单格式不正确'; end if;
 -- Serialize identical request keys; retries return the same order, never create duplicates.
 perform pg_advisory_xact_lock(hashtextextended(uid::text||p_key::text,0));
 payload_value:=jsonb_build_object('items',p_items,'note',p_note);
 select * into existing from public.orders where user_id=uid and request_key=p_key;
 if found then if existing.payload<>payload_value then raise exception '重试内容与原菜单不一致'; end if;return existing.id;end if;
 insert into public.orders(user_id,note,request_key,payload)values(uid,p_note,p_key,payload_value)returning id into result;
 for line in select value from jsonb_array_elements(p_items) loop
  if jsonb_typeof(line)<>'object' or jsonb_typeof(line->'quantity')<>'number' or (line->>'quantity')!~'^[0-9]{1,2}$' or line->>'dish_id' is null or (line ? 'note' and jsonb_typeof(line->'note')<>'string') or length(coalesce(line->>'note',''))>300 then raise exception '菜品数量或备注不正确';end if;
  qty:=(line->>'quantity')::integer;if qty not between 1 and 99 then raise exception '数量应为 1 至 99';end if;
  if (line->>'dish_id')::uuid=any(ids) then raise exception '菜品重复';end if;
  ids:=array_append(ids,(line->>'dish_id')::uuid);
  select * into dish from public.dishes where id=(line->>'dish_id')::uuid and active for share;
  if not found then raise exception '菜品已下架，请刷新菜单';end if;
  insert into public.order_items(order_id,dish_id,name,quantity,note,image_path)values(result,dish.id,dish.name,qty,coalesce(line->>'note',''),dish.image_path);
 end loop;return result;
end $$;
create function public.transition_order(p_id uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
declare o public.orders; manager boolean:=public.is_admin();
begin
 if auth.uid() is null then raise exception '请先登录';end if;
 if not public.is_member() then raise exception '此账号尚未获准使用私人厨房';end if;
 select * into o from public.orders where id=p_id for update;
 if not found or (o.user_id<>auth.uid() and not manager)then raise exception '订单不可用';end if;
 if not manager and not(o.status='pending' and p_status='cancelled')then raise exception '无权操作';end if;
 if not((o.status='pending' and p_status in('accepted','cancelled'))or(o.status='accepted' and p_status in('preparing','cancelled'))or(o.status='preparing' and p_status in('completed','cancelled')))then raise exception '状态转换不允许，请刷新订单';end if;
 update public.orders set status=p_status where id=p_id;
end $$;
create function public.delete_my_data() returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception '请先登录';end if;
 delete from auth.users where id=auth.uid();
end $$;
revoke all on function public.submit_order(uuid,jsonb,text),public.transition_order(uuid,text),public.delete_my_data() from public,anon;
grant execute on function public.submit_order(uuid,jsonb,text),public.transition_order(uuid,text),public.delete_my_data() to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('dish-images','dish-images',false,3145728,array['image/jpeg','image/png','image/webp','image/avif']);
create policy dish_image_read on storage.objects for select to authenticated using(bucket_id='dish-images' and public.is_member());
create policy dish_image_insert on storage.objects for insert to authenticated with check(bucket_id='dish-images' and public.is_admin());
create policy dish_image_update on storage.objects for update to authenticated using(bucket_id='dish-images' and public.is_admin()) with check(bucket_id='dish-images' and public.is_admin());
create policy dish_image_delete on storage.objects for delete to authenticated using(bucket_id='dish-images' and public.is_admin());
alter publication supabase_realtime add table public.orders,public.dishes,public.categories;
insert into public.categories(name,position)select name,ordinality-1 from unnest(array['家常菜','下饭菜','一锅出','汤羹','早餐','小吃','甜品','饮品','水果','主食','自定义'])with ordinality as t(name,ordinality);
commit;
