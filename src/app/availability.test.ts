import { expect, test } from "vitest";
import { availableStock } from "./availability";

function date(value: string) {
  return new Date(`${value}T00:00:00Z`);
}

function reservation(pickup: string, event: string, quantity: number) {
  return { pickupDate: date(pickup), eventDate: date(event), items: [{ tableclothId: "cloth", quantity }] };
}

test("counts overlapping reservations and allows pickup on return day", () => {
  const stock = [{ id: "cloth", quantity: 10 }];
  const reservations = [reservation("2099-01-01", "2099-01-02", 4)];
  expect(availableStock(stock, reservations, date("2099-01-03"), date("2099-01-04"))[0].quantity).toBe(6);
  expect(availableStock(stock, reservations, date("2099-01-04"), date("2099-01-04"))[0].quantity).toBe(10);
});

test("counts the highest simultaneous demand, not sequential reservations together", () => {
  const reservations = [reservation("2099-01-01", "2099-01-02", 4), reservation("2099-01-04", "2099-01-05", 5)];
  expect(availableStock([{ id: "cloth", quantity: 10 }], reservations, date("2099-01-03"), date("2099-01-05"))[0].quantity).toBe(5);
});

test("never returns a negative quantity", () => {
  expect(availableStock([{ id: "cloth", quantity: 1 }], [reservation("2099-01-01", "2099-01-02", 2)], date("2099-01-02"), date("2099-01-02"))[0].quantity).toBe(0);
});

test("identifies how many can be taken without depending on a same-day return", () => {
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], [reservation("2099-01-01", "2099-01-02", 4)], date("2099-01-04"), date("2099-01-05"));
  expect(cloth.quantity).toBe(10);
  expect(cloth.pickupWithoutHandoff).toBe(6);
  expect(cloth.returnWithoutHandoff).toBe(10);
});

test("identifies how many can be returned without a same-day pickup", () => {
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], [reservation("2099-01-07", "2099-01-08", 3)], date("2099-01-04"), date("2099-01-05"));
  expect(cloth.quantity).toBe(10);
  expect(cloth.pickupWithoutHandoff).toBe(10);
  expect(cloth.returnWithoutHandoff).toBe(7);
});

test("ignores same-day handoffs of another type of cloth", () => {
  const reservations = [{ ...reservation("2099-01-01", "2099-01-02", 4), items: [{ tableclothId: "other", quantity: 4 }] }];
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], reservations, date("2099-01-04"), date("2099-01-05"));
  expect(cloth.pickupWithoutHandoff).toBe(10);
});

// 2099-01-07 is a Wednesday, so its third day is Shabbat.
test.each([
  ["Shabbat", "2099-01-09", "2099-01-10", 7],
  ["Sunday", "2099-01-10", "2099-01-11", 10],
])("third day return before an order for %s", (_day, pickup, event, expected) => {
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], [reservation(pickup, event, 3)], date("2099-01-06"), date("2099-01-07"));
  expect(cloth.freeOnThirdDay).toBe(expected);
});

test("does not count sequential reservations together on the third day", () => {
  const reservations = [reservation("2099-01-06", "2099-01-06", 4), reservation("2099-01-08", "2099-01-08", 4)];
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], reservations, date("2099-01-04"), date("2099-01-05"));
  expect(cloth.freeOnThirdDay).toBe(6);
});

test("warns the next borrower when the previous one may return on the third day", () => {
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], [reservation("2099-01-06", "2099-01-07", 3)], date("2099-01-10"), date("2099-01-11"));
  expect(cloth.pickupWithoutHandoff).toBe(7);
});