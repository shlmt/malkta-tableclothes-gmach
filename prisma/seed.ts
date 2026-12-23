import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: ".env.local", quiet: true });

const groups: [string, [string, string, number, string?][]][] = [
  ["רגיל · מלבן 2.80×1.60", [
    ["כסף", "#b3b6b6", 8], ["שחור", "#262a29", 7], ["בורדו", "#773a4b", 8],
    ["ירוק בקבוק", "#315746", 8], ["תורכיז", "#56a3a2", 7, "גוון 1"],
    ["תורכיז", "#75bdb7", 1, "גוון 2"], ["ורוד עתיק", "#c98e91", 9],
    ["כחול כהה", "#343e61", 9], ["שמנת", "#e9dfc9", 9, "גוון 1"],
    ["שמנת", "#f4ead7", 6, "גוון 2"], ["זהב כהה", "#a98949", 3],
    ["זהב בהיר", "#d2bc83", 11], ["פרחוני", "#b8a9a2", 1, "גוון 1"],
    ["פרחוני", "#c4b8ac", 2, "גוון 2"], ["פרחוני", "#a99f99", 2, "גוון 3"],
  ]],
  ["מעט קטן מרגיל · מלבן", [["ירוק תפוח", "#a8b86c", 9]]],
  ["קטן · 1.75×1.60 · שתיים לשולחן עגול", [
    ["שחור", "#262a29", 6], ["כחול כהה", "#343e61", 6], ["לבן", "#f1f0eb", 16],
  ]],
  ["עגול", [
    ["כסף", "#b3b6b6", 9], ["שחור", "#262a29", 9],
    ["זהב בהיר עם שמנת (טלאים)", "#d4c5a0", 9], ["לילך עדין", "#c5b4cb", 9],
  ]],
  ["מרובע · 2.40×2.40", [
    ["זהב בהיר", "#d2bc83", 10, "גוון 1"], ["זהב בהיר", "#e2d0a6", 10, "גוון 2"],
    ["ורוד עדין", "#e2c3c4", 10],
  ]],
  ["מרובע · 2.80×2.80", [["זהב בהיר", "#d2bc83", 9], ["ירוק בהיר", "#b1c29d", 9]]],
  ["מתקפל · שולחן כתר 2.20", [["לבן", "#f1f0eb", 5]]],
  ["מיוחדת · 3.10×1.80", [["לילך עדין", "#c5b4cb", 1]]],
  ["מיוחדת · 3 מטר", [["כתום", "#d28c54", 1]]],
  ["מיוחדת · 4.20 מטר", [["סגול בהיר", "#b9a2c6", 1]]],
  ["מיוחדת · 4 מטר", [["מנטה", "#a2c9b8", 1], ["ורוד", "#d69fa8", 1], ["זהב עם עלים", "#cbb783", 1]]],
  ["מיוחדת · 2.60 מטר", [["ירוק כהה", "#385b4d", 1]]],
  ["מיוחדת · 4.5 מטר", [["כסף עם עלים", "#b3b6b6", 1]]],
];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_UNPOOLED }),
});

async function main() {
  const tablecloths = groups.flatMap(([size, colors], groupIndex) =>
    colors.map(([color, swatch, quantity, shade], colorIndex) => ({
      id: `${groupIndex + 1}-${colorIndex + 1}`,
      size,
      color,
      swatch,
      quantity,
      shade,
      position: groupIndex * 100 + colorIndex,
    })),
  );

  await prisma.tablecloth.createMany({ data: tablecloths, skipDuplicates: true });
}

main().finally(() => prisma.$disconnect());