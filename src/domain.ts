export type Status =
  "pending" | "accepted" | "preparing" | "completed" | "cancelled";
export const statusLabels: Record<Status, string> = {
  pending: "等待接单",
  accepted: "已接单",
  preparing: "准备中",
  completed: "已完成",
  cancelled: "已取消",
};
export const nextStatuses: Record<Status, Status[]> = {
  pending: ["accepted", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};
export interface Category {
  id: string;
  name: string;
  position: number;
}
export interface Dish {
  id: string;
  category_id: string;
  name: string;
  description: string;
  ingredients: string;
  image_path: string;
  recommended: boolean;
  active: boolean;
  position: number;
}
export interface CartLine {
  dishId: string;
  quantity: number;
  note: string;
}
export interface OrderItem {
  id?: string;
  dish_id: string | null;
  name: string;
  quantity: number;
  note: string;
  image_path: string;
}
export interface Order {
  id: string;
  user_id: string;
  status: Status;
  note: string;
  created_at: string;
  order_items: OrderItem[];
}
export function changeQuantity(
  lines: CartLine[],
  dishId: string,
  delta: number,
): CartLine[] {
  const line = lines.find((x) => x.dishId === dishId);
  const quantity = Math.max(0, Math.min(99, (line?.quantity ?? 0) + delta));
  return quantity === 0
    ? lines.filter((x) => x.dishId !== dishId)
    : line
      ? lines.map((x) => (x.dishId === dishId ? { ...x, quantity } : x))
      : [...lines, { dishId, quantity, note: "" }];
}
export function validCart(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  const found = new Set<string>();
  return value
    .filter(
      (x): x is CartLine =>
        typeof x === "object" &&
        x !== null &&
        typeof x.dishId === "string" &&
        Number.isInteger(x.quantity) &&
        x.quantity > 0 &&
        x.quantity <= 99 &&
        typeof x.note === "string" &&
        x.note.length <= 300 &&
        !found.has(x.dishId) &&
        !!found.add(x.dishId),
    )
    .slice(0, 50);
}
export function readLocal<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function writeLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    /* UI may keep memory state; submit checks durability before sending. */
    return false;
  }
}
export interface PendingOrder {
  key: string;
  payload: string;
  userId: string;
}
export function validPendingOrder(raw: unknown): PendingOrder | null {
  if (
    typeof raw !== "object" ||
    raw === null ||
    !("key" in raw) ||
    !("payload" in raw) ||
    !("userId" in raw) ||
    typeof raw.key !== "string" ||
    typeof raw.payload !== "string" ||
    typeof raw.userId !== "string" ||
    !raw.userId ||
    raw.payload.length > 30_000 ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      raw.key,
    )
  )
    return null;
  try {
    const data: unknown = JSON.parse(raw.payload);
    if (
      typeof data !== "object" ||
      data === null ||
      !("items" in data) ||
      !Array.isArray(data.items) ||
      !data.items.length ||
      data.items.length > 50 ||
      !("note" in data) ||
      typeof data.note !== "string" ||
      data.note.length > 500
    )
      return null;
    const valid = (data.items as unknown[]).every(
      (x) =>
        typeof x === "object" &&
        x !== null &&
        "dish_id" in x &&
        typeof x.dish_id === "string" &&
        "quantity" in x &&
        typeof x.quantity === "number" &&
        Number.isInteger(x.quantity) &&
        x.quantity > 0 &&
        x.quantity <= 99 &&
        "note" in x &&
        typeof x.note === "string" &&
        x.note.length <= 300,
    );
    return valid
      ? { key: raw.key, payload: raw.payload, userId: raw.userId }
      : null;
  } catch {
    return null;
  }
}
