import { beforeEach, expect, test, vi } from "vitest";

const database = vi.hoisted(() => ({
  tablecloth: { findMany: vi.fn() },
  order: { create: vi.fn(), findMany: vi.fn() },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ prisma: database }));

import { createOrder } from "./order-action";

const initial = { error: "", success: false };

function form() {
  const data = new FormData();
  data.set("name", "  שרה ישראלי  ");
  data.set("phone", "050-1234567");
  data.set("email", "");
  data.set("eventDate", "2099-01-01");
  data.set("pickupDate", "2098-12-31");
  data.set("selection", JSON.stringify([{ id: "cloth-1", quantity: 2 }]));
  return data;
}

beforeEach(() => {
  vi.resetAllMocks();
  database.tablecloth.findMany.mockResolvedValue([{ id: "cloth-1", quantity: 3 }]);
  database.order.findMany.mockResolvedValue([]);
  database.order.create.mockResolvedValue({});
  database.$transaction.mockImplementation((callback) => callback(database));
});

test("saves the order and selected quantities", async () => {
  expect(await createOrder(initial, form())).toEqual({ error: "", success: true, pickupConflict: false, returnConflict: false });
  expect(database.order.create).toHaveBeenCalledWith({ data: {
    name: "שרה ישראלי", phone: "050-1234567", email: null, eventDate: new Date("2099-01-01T00:00:00Z"), pickupDate: new Date("2098-12-31T00:00:00Z"),
    items: { create: [{ tableclothId: "cloth-1", quantity: 2 }] },
  } });
});

test("saves an optional email", async () => {
  const data = form();
  data.set("email", "  sara@example.com  ");
  expect(await createOrder(initial, data)).toEqual({ error: "", success: true, pickupConflict: false, returnConflict: false });
  expect(database.order.create.mock.calls[0][0].data.email).toBe("sara@example.com");
});

test.each([
  ["name", "   "], ["phone", "abc"], ["email", "not-an-email"], ["eventDate", "2024-02-30"],
  ["eventDate", "2000-01-01"], ["selection", "[]"], ["selection", "invalid"],
  ["pickupDate", "2098-12-29"], ["pickupDate", "2099-01-02"],
  ["selection", JSON.stringify([{ id: "cloth-1", quantity: -1 }])],
  ["selection", JSON.stringify([{ id: "cloth-1", quantity: 1 }, { id: "cloth-1", quantity: 1 }])],
  ["selection", JSON.stringify([{ id: "cloth-1", quantity: 4 }])],
  ["selection", JSON.stringify([{ id: "unknown", quantity: 1 }])],
])("rejects invalid %s: %s", async (field, value) => {
  const data = form();
  data.set(field, value);
  if (value.includes("unknown")) database.tablecloth.findMany.mockResolvedValue([]);
  expect((await createOrder(initial, data)).success).toBe(false);
  expect(database.order.create).not.toHaveBeenCalled();
});

test("returns an error when the database cannot save", async () => {
  database.order.create.mockRejectedValue(new Error("unavailable"));
  expect(await createOrder(initial, form())).toEqual({ error: "לא הצלחנו לשמור את ההזמנה. אפשר לנסות שוב.", success: false });
});

test("rejects stock reserved by another order", async () => {
  database.order.findMany.mockResolvedValue([{
    eventDate: new Date("2099-01-01T00:00:00Z"), pickupDate: new Date("2098-12-31T00:00:00Z"),
    items: [{ tableclothId: "cloth-1", quantity: 2 }],
  }]);
  expect((await createOrder(initial, form())).success).toBe(false);
  expect(database.order.create).not.toHaveBeenCalled();
});

test("reports a same-day return discovered at submission", async () => {
  database.order.findMany.mockResolvedValue([{
    eventDate: new Date("2098-12-29T00:00:00Z"), pickupDate: new Date("2098-12-28T00:00:00Z"),
    items: [{ tableclothId: "cloth-1", quantity: 2 }],
  }]);
  expect(await createOrder(initial, form())).toEqual({ error: "", success: true, pickupConflict: true, returnConflict: false });
});