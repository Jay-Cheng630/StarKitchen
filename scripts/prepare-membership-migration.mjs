import fs from "node:fs";
const schema = fs.readFileSync("supabase/schema.sql", "utf8");
function definition(name) {
  const start = schema.indexOf(`create function public.${name}(`);
  if (start < 0) throw new Error("missing function " + name);
  const end = schema.indexOf("$$;", start);
  if (end < 0) throw new Error("missing function end");
  return schema
    .slice(start, end + 3)
    .replace("create function", "create or replace function");
}
const sql = `-- Reviewed upgrade for the known V3 schema only. Run preflight first.
-- No tables, orders, users or images are deleted. Unlisted users lose kitchen access.
begin;
create table if not exists public.kitchen_members(user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.kitchen_members enable row level security;
revoke all on public.kitchen_members from anon,authenticated;
${definition("is_member")}
revoke all on function public.is_member() from public,anon;
grant execute on function public.is_member() to authenticated;
alter policy category_read on public.categories using(public.is_member());
alter policy dish_read on public.dishes using((active and public.is_member()) or public.is_admin());
alter policy order_read on public.orders using((user_id=auth.uid() and public.is_member()) or public.is_admin());
alter policy favorite_own on public.favorites using(user_id=auth.uid() and public.is_member()) with check(user_id=auth.uid() and public.is_member());
alter policy dish_image_read on storage.objects using(bucket_id='dish-images' and public.is_member());
${definition("submit_order")}
${definition("transition_order")}
commit;
`;
fs.mkdirSync("supabase/migrations", { recursive: true });
fs.writeFileSync("supabase/migrations/20261127_private_membership.sql", sql);
console.log(
  "Prepared additive membership migration; not applied to any cloud database.",
);
