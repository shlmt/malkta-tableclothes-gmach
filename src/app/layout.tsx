import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "גמ״ח מלכתא",
  description: "גמ״ח להשאלת מפות קטיפה לשמחות ולאירועים",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
