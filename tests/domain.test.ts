import { describe, it, expect } from "vitest";
import {
  changeQuantity,
  validCart,
  nextStatuses,
  validPendingOrder,
} from "../src/domain";
describe("本机菜单与状态约束", () => {
  it("待核对订单的幂等键、载荷和账号作为同一条记录恢复，拒绝损坏数据", () => {
    const pending = {
      key: "30000000-0000-4000-8000-000000000001",
      userId: "owner",
      payload: JSON.stringify({
        items: [{ dish_id: "dish", quantity: 1, note: "" }],
        note: "",
      }),
    };
    expect(validPendingOrder(pending)).toEqual(pending);
    for (const invalid of [
      null,
      { ...pending, key: "broken" },
      { ...pending, payload: "{}" },
      { ...pending, userId: "" },
    ])
      expect(validPendingOrder(invalid)).toBeNull();
  });
  it("连续加减不丢失更新，数量上限 99，减至零删除", () => {
    let lines = changeQuantity([], "dish", 1);
    for (let i = 0; i < 150; i++) lines = changeQuantity(lines, "dish", 1);
    expect(lines[0].quantity).toBe(99);
    for (let i = 0; i < 99; i++) lines = changeQuantity(lines, "dish", -1);
    expect(lines).toEqual([]);
  });
  it("不接受损坏、负数、非整数和重复本机数据", () => {
    expect(validCart(null)).toEqual([]);
    expect(
      validCart([
        { dishId: "a", quantity: 1, note: "" },
        { dishId: "a", quantity: 2, note: "" },
        { dishId: "b", quantity: -1, note: "" },
        { dishId: "c", quantity: 2.1, note: "" },
      ]),
    ).toEqual([{ dishId: "a", quantity: 1, note: "" }]);
  });
  it("完成和取消均为终态，等待接单不可跳到完成", () => {
    expect(nextStatuses.completed).toEqual([]);
    expect(nextStatuses.cancelled).toEqual([]);
    expect(nextStatuses.pending).not.toContain("completed");
  });
});
