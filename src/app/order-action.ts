"use server";

import { prisma } from "@/lib/db";
import { Prisma } from "../generated/prisma/client";
import { availableStock } from "./availability";
import { addDays } from "./calendar-dates";

type OrderState = { error: string; success: boolean; pickupConflict?: boolean; returnConflict?: boolean };

function parseDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function validDates(eventValue: unknown, pickupValue: unknown) {
  const eventDate = parseDate(eventValue);
  const pickupDate = parseDate(pickupValue);
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" }).format(new Date());
  if (!eventDate || !pickupDate || eventDate.toISOString().slice(0, 10) < today ||
      pickupDate.toISOString().slice(0, 10) < today || pickupDate > eventDate || pickupDate < addDays(eventDate, -2)) return null;
  return { eventDate, pickupDate };
}

async function reservationsFor(database: Prisma.TransactionClient, pickupDate: Date, eventDate: Date) {
  return database.order.findMany({
    where: { eventDate: { gte: addDays(pickupDate, -2), lte: addDays(eventDate, 5) } },
    select: { eventDate: true, pickupDate: true, items: { select: { tableclothId: true, quantity: true } } },
  });
}

export async function getAvailability(eventValue: string, pickupValue: string) {
  const dates = validDates(eventValue, pickupValue);
  if (!dates) throw new Error("Invalid date");
  const [stock, reservations] = await Promise.all([
    prisma.tablecloth.findMany({ orderBy: { position: "asc" } }),
    reservationsFor(prisma, dates.pickupDate, dates.eventDate),
  ]);
  return availableStock(stock, reservations, dates.pickupDate, dates.eventDate);
}

export async function createOrder(_previous: OrderState, formData: FormData): Promise<OrderState> {
  const name = formData.get("name");
  const phone = formData.get("phone");
  const emailValue = formData.get("email");
  const date = formData.get("eventDate");
  const pickup = formData.get("pickupDate");
  const selection = formData.get("selection");
  const invalid = { error: "יש לבדוק את הפרטים ואת בחירת המפות ולנסות שוב.", success: false };

  if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
      typeof phone !== "string" || !/^[+\d\s()-]{7,30}$/.test(phone) || phone.replace(/\D/g, "").length < 7 ||
      (emailValue !== null && typeof emailValue !== "string") ||
      typeof selection !== "string") return invalid;

    const email = typeof emailValue === "string" ? emailValue.trim() : "";
    if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return invalid;

  const dates = validDates(date, pickup);
  if (!dates) return invalid;
  const { eventDate, pickupDate } = dates;

  let items: unknown;
  try {
    items = JSON.parse(selection);
  } catch {
    return invalid;
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 200 || items.some((item) =>
    !item || typeof item.id !== "string" || !Number.isSafeInteger(item.quantity) || item.quantity < 1
  ) || new Set(items.map((item) => item.id)).size !== items.length) return invalid;

  try {
    const saved = await prisma.$transaction(async (database) => {
      const ids = items.map((item) => item.id).sort();
      await database.$queryRaw`SELECT "id" FROM "Tablecloth" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR UPDATE`;
      const tablecloths = await database.tablecloth.findMany({ where: { id: { in: ids } } });
      const reservations = await reservationsFor(database, pickupDate, eventDate);
      const available = availableStock(tablecloths, reservations, pickupDate, eventDate);
      if (available.length !== items.length || items.some((item) =>
        item.quantity > (available.find((cloth) => cloth.id === item.id)?.quantity ?? 0)
      )) return false;

      await database.order.create({
        data: {
          name: name.trim(), phone: phone.trim(), email: email || null, eventDate, pickupDate,
          items: { create: items.map((item) => ({ tableclothId: item.id, quantity: item.quantity })) },
        },
      });
      return {
        pickupConflict: items.some((item) => item.quantity > (available.find((cloth) => cloth.id === item.id)?.pickupWithoutHandoff ?? 0)),
        returnConflict: items.some((item) => item.quantity > (available.find((cloth) => cloth.id === item.id)?.returnWithoutHandoff ?? 0)),
      };
    });
    if (!saved) return { error: "חלק מהמפות שבחרת כבר אינן זמינות. חזרי לבחירה ועדכני אותה.", success: false };
    return { error: "", success: true, ...saved };
  } catch {
    return { error: "לא הצלחנו לשמור את ההזמנה. אפשר לנסות שוב.", success: false };
  }
}