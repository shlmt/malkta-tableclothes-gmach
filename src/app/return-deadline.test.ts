import { expect, test } from "vitest";
import { returnDeadline } from "./calendar-dates";

// 2099-01-07 is a Wednesday.
test.each([
  [2, "יום שישי"],
  [3, "מוצאי שבת"],
] as const)("returns %i days after the event: %s", (days, weekday) => {
  expect(returnDeadline(new Date("2099-01-07T00:00:00Z"), days)).toContain(weekday);
});
