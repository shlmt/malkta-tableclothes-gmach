import { expect, test } from "vitest";
import { addDays, formatDate, formatShortDate, gregorianMonthRange, hebrewDay, hebrewMonth, hebrewMonthDays, startOfHebrewMonth } from "./calendar-dates";

test("formats the same date in both calendars", () => {
  const date = new Date("2024-04-23T00:00:00.000Z");

  expect(formatDate(date, "gregory")).toContain("אפריל");
  expect(formatShortDate(new Date("2026-02-12T00:00:00Z"))).toBe("12.2.26");
  expect(formatDate(date, "hebrew")).toBe("ט״ו בניסן תשפ״ד");
});

test("formats Hebrew dates with letters, including the special 15th and 16th days", () => {
  expect(hebrewDay(new Date("2024-04-09T00:00:00Z"))).toBe("א׳");
  expect(hebrewDay(new Date("2024-04-23T00:00:00Z"))).toBe("ט״ו");
  expect(hebrewDay(new Date("2024-04-24T00:00:00Z"))).toBe("ט״ז");
  expect(formatDate(new Date("2024-03-11T00:00:00Z"), "hebrew")).toBe("א׳ באדר ב׳ תשפ״ד");
  expect(hebrewMonth(new Date("2024-03-11T00:00:00Z"))).toBe("אדר ב׳ תשפ״ד");
});

test("lays out both Adar months in a leap year", () => {
  const firstAdar = new Date("2024-02-20T00:00:00Z");
  const secondAdar = new Date("2024-03-20T00:00:00Z");
  const firstDays = hebrewMonthDays(firstAdar).filter((date) => date !== null);
  const secondDays = hebrewMonthDays(secondAdar).filter((date) => date !== null);

  expect(startOfHebrewMonth(firstAdar).toISOString()).toBe("2024-02-10T00:00:00.000Z");
  expect(hebrewMonthDays(firstAdar)[6]?.toISOString()).toBe("2024-02-10T00:00:00.000Z");
  expect(firstDays).toHaveLength(30);
  expect(firstDays.at(-1)?.toISOString()).toBe("2024-03-10T00:00:00.000Z");
  expect(secondDays).toHaveLength(29);
  expect(secondDays[0].toISOString()).toBe("2024-03-11T00:00:00.000Z");
  expect(secondDays.at(-1)?.toISOString()).toBe("2024-04-08T00:00:00.000Z");
  expect(hebrewMonth(startOfHebrewMonth(addDays(secondDays[0], -1)))).toBe("אדר א׳ תשפ״ד");
});

test("shows Gregorian years once unless the year changes", () => {
  expect(gregorianMonthRange(new Date("2024-03-11T00:00:00Z"), new Date("2024-04-08T00:00:00Z"))).toBe("מרץ – אפריל 2024");
  expect(gregorianMonthRange(new Date("2024-12-01T00:00:00Z"), new Date("2025-01-01T00:00:00Z"))).toBe("דצמבר 2024 – ינואר 2025");
  expect(gregorianMonthRange(new Date("2024-03-01T00:00:00Z"), new Date("2024-03-29T00:00:00Z"))).toBe("מרץ 2024");
});