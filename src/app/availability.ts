import { addDays } from "./calendar-dates";

type Stock = { id: string; quantity: number };
type Reservation = {
  pickupDate: Date;
  eventDate: Date;
  items: { tableclothId: string; quantity: number }[];
};
type Order = { from: number; event: number; due: number; thirdDay: number; quantity: number };
type Limits = { pickupWithoutHandoff: number; returnWithoutHandoff: number; freeOnThirdDay: number };

function ordersOf(clothId: string, reservations: Reservation[]): Order[] {
  return reservations.flatMap(({ pickupDate, eventDate, items }) => {
    const quantity = items.find((item) => item.tableclothId === clothId)?.quantity;
    if (!quantity) return [];
    return [{ from: pickupDate.getTime(), event: eventDate.getTime(), due: addDays(eventDate, 2).getTime(), thirdDay: addDays(eventDate, 3).getTime(), quantity }];
  });
}

function total(orders: Order[], counts: (order: Order) => boolean) {
  return orders.filter(counts).reduce((sum, order) => sum + order.quantity, 0);
}

function isActive(order: Order, day: number) {
  return order.from <= day && day < order.due;
}

function daysBetween(first: Date, end: Date) {
  const days = [];
  for (let day = first; day < end; day = addDays(day, 1)) days.push(day.getTime());
  return days;
}

export function availableStock<T extends Stock>(stock: T[], reservations: Reservation[], pickupDate: Date, eventDate: Date) {
  const pickup = pickupDate.getTime();
  const due = addDays(eventDate, 2);
  const thirdDay = addDays(eventDate, 3).getTime();
  const days = daysBetween(pickupDate, due);
  const lastDay = days[days.length - 1];

  return stock.map((cloth) => {
    const orders = ordersOf(cloth.id, reservations);
    const free = (demand: number) => Math.max(0, cloth.quantity - demand);
    const peak = (alsoCounts: (order: Order, day: number) => boolean = () => false) =>
      Math.max(...days.map((day) => total(orders, (order) => isActive(order, day) || alsoCounts(order, day))));
    // An order picking up on the third day for a later event can still get the cloth that evening.
    const neededOnThirdDay = Math.max(
      total(orders, (order) => isActive(order, due.getTime())),
      total(orders, (order) => isActive(order, thirdDay) && (order.from < thirdDay || order.event === thirdDay)),
    );

    return {
      ...cloth,
      quantity: free(peak()),
      pickupWithoutHandoff: free(peak((order, day) => day === pickup && (order.due === pickup || order.thirdDay === pickup))),
      returnWithoutHandoff: free(peak((order, day) => day === lastDay && order.from === due.getTime())),
      freeOnThirdDay: free(Math.max(peak(), neededOnThirdDay)),
    };
  });
}

export function orderNotices(items: (Limits & { selectedQuantity: number })[]) {
  return {
    pickupConflict: items.some((item) => item.selectedQuantity > item.pickupWithoutHandoff),
    returnConflict: items.some((item) => item.selectedQuantity > item.returnWithoutHandoff),
    thirdDayAllowed: items.every((item) => item.selectedQuantity <= item.freeOnThirdDay),
  };
}
