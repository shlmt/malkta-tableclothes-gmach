const hebrewFormatter = new Intl.DateTimeFormat("he-IL-u-ca-hebrew-nu-latn", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function addDays(date: Date, count: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + count));
}

export function startOfHebrewMonth(date: Date) {
  const day = hebrewFormatter.formatToParts(date).find((part) => part.type === "day");
  return addDays(date, 1 - Number(day?.value));
}

export function hebrewMonthDays(date: Date) {
  const first = startOfHebrewMonth(date);
  const length = startOfHebrewMonth(addDays(first, 29)).getTime() === first.getTime() ? 30 : 29;

  return Array.from({ length: 42 }, (_, index) => {
    const day = index - first.getUTCDay();
    return day >= 0 && day < length ? addDays(first, day) : null;
  });
}

function hebrewNumber(number: number) {
  const letters: [number, string][] = [
    [400, "ת"], [300, "ש"], [200, "ר"], [100, "ק"], [90, "צ"], [80, "פ"],
    [70, "ע"], [60, "ס"], [50, "נ"], [40, "מ"], [30, "ל"], [20, "כ"],
    [10, "י"], [9, "ט"], [8, "ח"], [7, "ז"], [6, "ו"], [5, "ה"],
    [4, "ד"], [3, "ג"], [2, "ב"], [1, "א"],
  ];
  let result = "";
  for (const [value, letter] of letters) {
    if (number === 15 || number === 16) {
      result += number === 15 ? "טו" : "טז";
      break;
    }
    while (number >= value) {
      result += letter;
      number -= value;
    }
  }
  return result.length === 1 ? `${result}׳` : `${result.slice(0, -1)}״${result.slice(-1)}`;
}

export function hebrewDay(date: Date) {
  const day = hebrewFormatter.formatToParts(date).find((part) => part.type === "day");
  return hebrewNumber(Number(day?.value));
}

function hebrewYear(year: number) {
  return year % 1000 ? hebrewNumber(year % 1000) : `${hebrewNumber(year / 1000)} אלפים`;
}

export function hebrewMonth(date: Date) {
  const parts = hebrewFormatter.formatToParts(date);
  const month = parts.find((part) => part.type === "month")?.value;
  const year = parts.find((part) => part.type === "year")?.value;
  return `${month} ${hebrewYear(Number(year))}`;
}

export function gregorianMonthRange(first: Date, last: Date) {
  const month = new Intl.DateTimeFormat("he-IL", { month: "long", timeZone: "UTC" });
  const firstName = month.format(first);
  const lastName = month.format(last);
  const firstYear = first.getUTCFullYear();
  const lastYear = last.getUTCFullYear();

  if (firstYear !== lastYear) return `${firstName} ${firstYear} – ${lastName} ${lastYear}`;
  return `${firstName}${firstName !== lastName ? ` – ${lastName}` : ""} ${firstYear}`;
}

export function formatDate(date: Date, calendar: "gregory" | "hebrew") {
  if (calendar === "hebrew") {
    return hebrewFormatter.formatToParts(date).map((part) => {
      if (part.type === "day") return hebrewNumber(Number(part.value));
      if (part.type === "year") return hebrewYear(Number(part.value));
      return part.value;
    }).join("");
  }
  return new Intl.DateTimeFormat("he-IL-u-ca-gregory", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatPickup(date: Date) {
  return `${date.getUTCDay() === 6 ? "מוצאי שבת " : ""}${formatShortDate(date)}`;
}

export function returnDeadline(eventDate: Date, daysAfter: 2 | 3) {
  const date = addDays(eventDate, daysAfter);
  const weekday = new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" }).format(date);
  return `${date.getUTCDay() === 6 ? "מוצאי שבת" : weekday}, ${formatShortDate(date)}`;
}

export function formatShortDate(date: Date) {
  return new Intl.DateTimeFormat("he-IL-u-ca-gregory", {
    day: "numeric",
    month: "numeric",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}