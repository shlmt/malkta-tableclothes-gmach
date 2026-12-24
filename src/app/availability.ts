import { addDays } from "./calendar-dates";

type Stock = { id: string; quantity: number };
type Reservation = {
  pickupDate: Date;
  eventDate: Date;
  items: { tableclothId: string; quantity: number }[];
};

export function availableStock<T extends Stock>(stock: T[], reservations: Reservation[], pickupDate: Date, eventDate: Date) {
  const returnDate = addDays(eventDate, 2);
  return stock.map((cloth) => {
    let maximum = 0;
    let maximumWithoutPickupHandoff = 0;
    let maximumWithoutReturnHandoff = 0;
    for (let date = pickupDate; date < returnDate; date = addDays(date, 1)) {
      const reserved = reservations.reduce((total, reservation) => {
        if (reservation.pickupDate > date || addDays(reservation.eventDate, 2) <= date) return total;
        return total + (reservation.items.find((item) => item.tableclothId === cloth.id)?.quantity ?? 0);
      }, 0);
      const pickupHandoff = date.getTime() === pickupDate.getTime() ? reservations.reduce((total, reservation) =>
        total + (addDays(reservation.eventDate, 2).getTime() === pickupDate.getTime()
          ? reservation.items.find((item) => item.tableclothId === cloth.id)?.quantity ?? 0 : 0), 0) : 0;
      const returnHandoff = addDays(date, 1).getTime() === returnDate.getTime() ? reservations.reduce((total, reservation) =>
        total + (reservation.pickupDate.getTime() === returnDate.getTime()
          ? reservation.items.find((item) => item.tableclothId === cloth.id)?.quantity ?? 0 : 0), 0) : 0;
      maximum = Math.max(maximum, reserved);
      maximumWithoutPickupHandoff = Math.max(maximumWithoutPickupHandoff, reserved + pickupHandoff);
      maximumWithoutReturnHandoff = Math.max(maximumWithoutReturnHandoff, reserved + returnHandoff);
    }
    const thirdDay = addDays(returnDate, 1);
    const thirdDayReserved = reservations.reduce((total, reservation) => {
      if (reservation.pickupDate > thirdDay || addDays(reservation.eventDate, 2) <= thirdDay) return total;
      return total + (reservation.items.find((item) => item.tableclothId === cloth.id)?.quantity ?? 0);
    }, 0);
    maximumWithoutReturnHandoff = Math.max(maximumWithoutReturnHandoff, thirdDayReserved);
    return {
      ...cloth,
      quantity: Math.max(0, cloth.quantity - maximum),
      pickupWithoutHandoff: Math.max(0, cloth.quantity - maximumWithoutPickupHandoff),
      returnWithoutHandoff: Math.max(0, cloth.quantity - maximumWithoutReturnHandoff),
    };
  });
}