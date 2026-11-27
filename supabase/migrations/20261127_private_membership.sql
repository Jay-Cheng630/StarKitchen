-- Reviewed upgrade for the known V3 schema only. Run preflight first.
-- No tables, orders, users or images are deleted. Unlisted users lose kitchen access.
begin;
create table if not exists public.kitchen_members(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.kitchen_members enable row level security;
revoke all on public.kitchen_members from anon,authenticated;
create or replace function public.is_member() returns boolean language sql stable security definer set search_path='' as $$ select public.is_admin() or exists(select 1 from public.kitchen_members where user_id=auth.uid()) $$;
revoke all on function public.is_member() from public,anon;
grant execute on function public.is_member() to authenticated;
alter policy category_read on public.categories using(public.is_member());
alter policy dish_read on public.dishes using((active and public.is_member()) or public.is_admin());
alter policy order_read on public.orders using((user_id=auth.uid() and public.is_member()) or public.is_admin());
alter policy favorite_own on public.favorites using(user_id=auth.uid() and public.is_member()) with check(user_id=auth.uid() and public.is_member());
alter policy dish_image_read on storage.objects using(bucket_id='dish-images' and public.is_member());
create or replace function public.submit_order(p_key uuid,p_items jsonb,p_note text default '') returns uuid language plpgsql security definer set search_path='' as $$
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
create or replace function public.transition_order(p_id uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$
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
commit;
