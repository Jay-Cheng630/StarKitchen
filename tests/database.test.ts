import { PGlite } from "@electric-sql/pglite";
import { beforeAll, afterAll, describe, it, expect } from "vitest";
import fs from "node:fs";
const db = new PGlite();
const alice = "10000000-0000-4000-8000-000000000001",
  bob = "10000000-0000-4000-8000-000000000002",
  chef = "10000000-0000-4000-8000-000000000003";
const dish = "20000000-0000-4000-8000-000000000001";
let order = "";
async function asUser(id: string, sql: string) {
  await db.exec(
    `reset role;set request.jwt.claim.sub='${id}';set role authenticated;`,
  );
  return db.query<Record<string, unknown>>(sql);
}
beforeAll(async () => {
  await db.exec(
    `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid,bucket_id text);alter table storage.objects enable row level security;create publication supabase_realtime;`,
  );
  await db.exec(fs.readFileSync("supabase/schema.sql", "utf8"));
  await db.exec(
    `insert into auth.users values('${alice}'),('${bob}'),('${chef}');insert into public.kitchen_admins values('${chef}');insert into public.dishes(id,category_id,name)select '${dish}',id,'测试菜' from public.categories limit 1;`,
  );
  await db.exec(
    `insert into public.kitchen_members values('${alice}'),('${bob}');`,
  );
}, 30000);
afterAll(async () => {
  await db.close();
});
describe("真实 PostgreSQL 引擎：RLS、事务、状态机", () => {
  it("只读云端成员验收脚本使用 authenticated 角色且全部断言为真", async () => {
    const script = fs.readFileSync("supabase/verify-member-access.sql", "utf8");
    const results = await db.exec(
      script.replaceAll("REPLACE_WITH_MEMBER_AUTH_UID", bob),
    );
    const check = results
      .flatMap((result) => result.rows)
      .find((row) => "authenticated_role" in row);
    expect(check).toBeDefined();
    expect(Object.values(check ?? {}).every((value) => value === true)).toBe(
      true,
    );
  });
  it("普通账号绑定脚本拒绝管理员 UID，保留原权限且支持重复绑定成员", async () => {
    const script = fs.readFileSync("supabase/bind-member.sql", "utf8");
    await expect(
      db.exec(script.replaceAll("REPLACE_WITH_MEMBER_AUTH_UID", chef)),
    ).rejects.toThrow("already an administrator");
    await db.exec("rollback;");
    expect(
      (await db.query("select count(*)::int as n from public.kitchen_admins"))
        .rows,
    ).toEqual([{ n: 1 }]);
    expect(
      (
        await db.query(
          `select count(*)::int as n from public.kitchen_members where user_id='${chef}'`,
        )
      ).rows,
    ).toEqual([{ n: 0 }]);
    await db.exec(script.replaceAll("REPLACE_WITH_MEMBER_AUTH_UID", bob));
    await db.exec(script.replaceAll("REPLACE_WITH_MEMBER_AUTH_UID", bob));
    expect(
      (
        await db.query(
          `select count(*)::int as n from public.kitchen_members where user_id='${bob}'`,
        )
      ).rows,
    ).toEqual([{ n: 1 }]);
  });
  it("已有登录账号但未列入指定名单时，不能读取菜单或提交", async () => {
    const guest = "10000000-0000-4000-8000-000000000004";
    await db.exec(`reset role;insert into auth.users values('${guest}');`);
    expect((await asUser(guest, "select * from public.dishes")).rows).toEqual(
      [],
    );
    expect(
      (await asUser(guest, "select * from public.categories")).rows,
    ).toEqual([]);
    await expect(
      asUser(guest, `insert into public.kitchen_members values('${guest}')`),
    ).rejects.toThrow();
    await expect(
      asUser(
        guest,
        `select public.submit_order(gen_random_uuid(),'[{"dish_id":"${dish}","quantity":1}]','')`,
      ),
    ).rejects.toThrow();
    await asUser(guest, "select public.delete_my_data()");
  });
  it("普通用户不能成为管理员或修改菜单", async () => {
    await expect(
      asUser(alice, `insert into public.kitchen_admins values('${alice}')`),
    ).rejects.toThrow();
    await expect(
      asUser(alice, `insert into public.categories(name)values('非法分类')`),
    ).rejects.toThrow();
    const r = await asUser(alice, "select public.is_admin() as admin");
    expect(r.rows).toEqual([{ admin: false }]);
  });
  it("原子提交保留快照，重试幂等，不信任传入名字", async () => {
    const sql = `select public.submit_order('30000000-0000-4000-8000-000000000001','[{"dish_id":"${dish}","quantity":2,"name":"伪造名称","note":"少辣"}]','晚餐') as id`;
    const r = await asUser(alice, sql);
    order = String(r.rows[0].id);
    const again = await asUser(alice, sql);
    expect(again.rows[0].id).toBe(order);
    const snapshot = await asUser(
      alice,
      `select name,quantity from public.order_items where order_id='${order}'`,
    );
    expect(snapshot.rows).toEqual([{ name: "测试菜", quantity: 2 }]);
  });
  it("相同请求键不同内容拒绝，非法条目整体回滚", async () => {
    await expect(
      asUser(
        alice,
        `select public.submit_order('30000000-0000-4000-8000-000000000001','[{"dish_id":"${dish}","quantity":3}]','')`,
      ),
    ).rejects.toThrow();
    await expect(
      asUser(
        alice,
        `select public.submit_order('30000000-0000-4000-8000-000000000002','[{"dish_id":"${dish}","quantity":1},{"dish_id":"${dish}","quantity":0}]','')`,
      ),
    ).rejects.toThrow();
    const r = await asUser(
      alice,
      "select count(*)::int as n from public.orders",
    );
    expect(r.rows).toEqual([{ n: 1 }]);
  });
  it("跨账号订单及明细读取不可见，不能修改订单或他人收藏", async () => {
    expect((await asUser(bob, "select * from public.orders")).rows).toEqual([]);
    expect(
      (await asUser(bob, "select * from public.order_items")).rows,
    ).toEqual([]);
    await expect(
      asUser(
        bob,
        `update public.orders set status='completed' where id='${order}'`,
      ),
    ).rejects.toThrow();
    await expect(
      asUser(bob, `insert into public.favorites values('${alice}','${dish}')`),
    ).rejects.toThrow();
    await expect(
      asUser(bob, `select public.transition_order('${order}','cancelled')`),
    ).rejects.toThrow();
  });
  it("接单仅管理员，状态不可跳跃或倒退", async () => {
    await expect(
      asUser(alice, `select public.transition_order('${order}','accepted')`),
    ).rejects.toThrow();
    expect(
      (await asUser(chef, "select * from public.orders")).rows,
    ).toHaveLength(1);
    await expect(
      asUser(chef, `select public.transition_order('${order}','completed')`),
    ).rejects.toThrow();
    await asUser(chef, `select public.transition_order('${order}','accepted')`);
    await expect(
      asUser(alice, `select public.transition_order('${order}','cancelled')`),
    ).rejects.toThrow();
    await asUser(
      chef,
      `select public.transition_order('${order}','preparing')`,
    );
    await asUser(
      chef,
      `select public.transition_order('${order}','completed')`,
    );
    await expect(
      asUser(chef, `select public.transition_order('${order}','pending')`),
    ).rejects.toThrow();
  });
  it("匿名不可调用提交或读取私有表", async () => {
    await db.exec("reset role;set role anon;");
    await expect(db.query("select * from public.orders")).rejects.toThrow();
    await expect(
      db.query(`select public.submit_order(gen_random_uuid(),'[]','')`),
    ).rejects.toThrow();
  });
  it("不接受非文本备注、过大载荷，失败不产生半张订单", async () => {
    await expect(
      asUser(
        alice,
        `select public.submit_order(gen_random_uuid(),'[{"dish_id":"${dish}","quantity":1,"note":{}}]','')`,
      ),
    ).rejects.toThrow();
    await expect(
      asUser(
        alice,
        `select public.submit_order(gen_random_uuid(),jsonb_build_array(jsonb_build_object('dish_id','${dish}','quantity',1,'extra',repeat('x',31000))),'')`,
      ),
    ).rejects.toThrow();
    expect(
      (await asUser(alice, "select count(*)::int as n from public.orders"))
        .rows,
    ).toEqual([{ n: 1 }]);
  });
  it("下架菜品不能提交，既有订单快照不随菜名变化", async () => {
    await asUser(
      chef,
      `update public.dishes set active=false,name='改名后的菜' where id='${dish}'`,
    );
    await expect(
      asUser(
        alice,
        `select public.submit_order(gen_random_uuid(),'[{"dish_id":"${dish}","quantity":1}]','')`,
      ),
    ).rejects.toThrow();
    expect(
      (
        await asUser(
          alice,
          `select name from public.order_items where order_id='${order}'`,
        )
      ).rows,
    ).toEqual([{ name: "测试菜" }]);
    await asUser(
      chef,
      `update public.dishes set active=true where id='${dish}'`,
    );
  });
  it("用户可以取消自己的待接单订单，取消后不可恢复", async () => {
    const r = await asUser(
      alice,
      `select public.submit_order(gen_random_uuid(),'[{"dish_id":"${dish}","quantity":1}]','') as id`,
    );
    const id = String(r.rows[0].id);
    await asUser(alice, `select public.transition_order('${id}','cancelled')`);
    await expect(
      asUser(chef, `select public.transition_order('${id}','accepted')`),
    ).rejects.toThrow();
  });
  it("账号删除级联本人数据，保留共享菜品及他人账号", async () => {
    await asUser(
      alice,
      `insert into public.favorites values('${alice}','${dish}')`,
    );
    await asUser(alice, "select public.delete_my_data()");
    await db.exec("reset role;");
    expect(
      (await db.query("select count(*)::int as n from public.orders")).rows,
    ).toEqual([{ n: 0 }]);
    expect(
      (await db.query("select count(*)::int as n from public.order_items"))
        .rows,
    ).toEqual([{ n: 0 }]);
    expect(
      (await db.query("select count(*)::int as n from public.favorites")).rows,
    ).toEqual([{ n: 0 }]);
    expect(
      (await db.query("select count(*)::int as n from public.dishes")).rows,
    ).toEqual([{ n: 1 }]);
    expect(
      (await db.query("select count(*)::int as n from auth.users")).rows,
    ).toEqual([{ n: 2 }]);
  });
});
