import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import RootLayout from "./layout";

test("renders the site in Hebrew from right to left", () => {
  const html = renderToStaticMarkup(
    <RootLayout params={Promise.resolve({})}>תוכן</RootLayout>,
  );

  expect(html).toContain('lang="he"');
  expect(html).toContain('dir="rtl"');
  expect(html).toContain("תוכן");
});