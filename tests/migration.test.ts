import { it, expect } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
it("真实旧 V3 结构升级保留订单与幂等记录，未指定账号默认失去访问", async () => {
  const db = new PGlite();
  const user = "10000000-0000-4000-8000-000000000001",
    chef = "10000000-0000-4000-8000-000000000003",
    dish = "20000000-0000-4000-8000-000000000001",
    key = "30000000-0000-4000-8000-000000000001";
  try {
    await db.exec(
      `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid,bucket_id text);alter table storage.objects enable row level security;create publication supabase_realtime;`,
    );
    await db.exec(fs.readFileSync("tests/fixtures/schema-v3.sql", "utf8"));
    await db.exec(
      `insert into auth.users values('${user}'),('${chef}');insert into public.kitchen_admins values('${chef}');insert into public.dishes(id,category_id,name)select '${dish}',id,'旧菜单快照' from public.categories limit 1;set request.jwt.claim.sub='${user}';set role authenticated;`,
    );
    const submit = `select public.submit_order('${key}','[{"dish_id":"${dish}","quantity":2,"note":"少辣"}]','原备注') as id`;
    const first = await db.query<{ id: string }>(submit);
    await db.exec("reset role;");
    await db.exec(
      fs.readFileSync(
        "supabase/migrations/20261127_private_membership.sql",
        "utf8",
      ),
    );
    await db.exec(`set role authenticated;`);
    expect((await db.query("select * from public.orders")).rows).toEqual([]);
    await expect(db.query(submit)).rejects.toThrow();
    await db.exec(
      `reset role;insert into public.kitchen_members values('${user}');set role authenticated;`,
    );
    expect((await db.query(submit)).rows).toEqual(first.rows);
    expect(
      (await db.query("select name,quantity from public.order_items")).rows,
    ).toEqual([{ name: "旧菜单快照", quantity: 2 }]);
  } finally {
    await db.close();
  }
}, 30000);
