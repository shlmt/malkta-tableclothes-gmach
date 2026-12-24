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

test("warns when an existing reservation needs the cloth on the third day", () => {
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], [reservation("2099-01-08", "2099-01-10", 3)], date("2099-01-04"), date("2099-01-05"));
  expect(cloth.quantity).toBe(10);
  expect(cloth.returnWithoutHandoff).toBe(7);
});

test("does not warn about a reservation starting after the third day", () => {
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], [reservation("2099-01-09", "2099-01-10", 3)], date("2099-01-04"), date("2099-01-05"));
  expect(cloth.returnWithoutHandoff).toBe(10);
});

test("does not count sequential reservations together on the third day", () => {
  const reservations = [reservation("2099-01-06", "2099-01-06", 4), reservation("2099-01-08", "2099-01-08", 4)];
  const [cloth] = availableStock([{ id: "cloth", quantity: 10 }], reservations, date("2099-01-04"), date("2099-01-05"));
  expect(cloth.quantity).toBe(6);
  expect(cloth.returnWithoutHandoff).toBe(6);
});