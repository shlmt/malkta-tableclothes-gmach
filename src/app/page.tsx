import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import logo from "../../LOGO.png";
import { prisma } from "@/lib/db";
import Catalog from "./catalog";
import styles from "./page.module.css";

async function CatalogContent() {
  await connection();
  const tablecloths = await prisma.tablecloth.findMany({ orderBy: { position: "asc" } });
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" }).format(new Date());

  return <Catalog tablecloths={tablecloths} today={today} />;
}

export default function Home() {
  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <Image className={styles.logo} src={logo} alt="סמל גמ״ח מלכתא" priority />
        <div className={styles.brand}>
          <strong>גמ״ח מלכתא</strong>
          <span>מפות קטיפה לשמחות</span>
        </div>
      </header>
      <Suspense fallback={<div className={styles.content}>טוען...</div>}>
        <CatalogContent />
      </Suspense>
    </main>
  );
}
