"use server";

import { prisma } from "@/lib/db";

export async function createOrder(_previous: { error: string; success: boolean }, formData: FormData) {
  const name = formData.get("name");
  const phone = formData.get("phone");
  const emailValue = formData.get("email");
  const date = formData.get("eventDate");
  const selection = formData.get("selection");
  const invalid = { error: "יש לבדוק את הפרטים ואת בחירת המפות ולנסות שוב.", success: false };

  if (typeof name !== "string" || !name.trim() || name.trim().length > 100 ||
      typeof phone !== "string" || !/^[+\d\s()-]{7,30}$/.test(phone) || phone.replace(/\D/g, "").length < 7 ||
      (emailValue !== null && typeof emailValue !== "string") ||
      typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      typeof selection !== "string") return invalid;

    const email = typeof emailValue === "string" ? emailValue.trim() : "";
    if (email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return invalid;

  const eventDate = new Date(`${date}T00:00:00Z`);
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" }).format(new Date());
  if (Number.isNaN(eventDate.getTime()) || eventDate.toISOString().slice(0, 10) !== date || date < today) return invalid;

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
    const tablecloths = await prisma.tablecloth.findMany({ where: { id: { in: items.map((item) => item.id) } } });
    if (tablecloths.length !== items.length || items.some((item) =>
      item.quantity > (tablecloths.find((tablecloth) => tablecloth.id === item.id)?.quantity ?? 0)
    )) return invalid;

    await prisma.order.create({
      data: {
        name: name.trim(), phone: phone.trim(), email: email || null, eventDate,
        items: { create: items.map((item) => ({ tableclothId: item.id, quantity: item.quantity })) },
      },
    });
    return { error: "", success: true };
  } catch {
    return { error: "לא הצלחנו לשמור את ההזמנה. אפשר לנסות שוב.", success: false };
  }
}