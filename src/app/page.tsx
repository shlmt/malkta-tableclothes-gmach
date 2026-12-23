import Image from "next/image";
import { connection } from "next/server";
import logo from "../../LOGO.png";
import { prisma } from "@/lib/db";
import Catalog from "./catalog";
import styles from "./page.module.css";

export default async function Home() {
  await connection();
  const tablecloths = await prisma.tablecloth.findMany({ orderBy: { position: "asc" } });

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <Image className={styles.logo} src={logo} alt="סמל גמ״ח מלכתא" priority />
        <div className={styles.brand}>
          <strong>גמ״ח מלכתא</strong>
          <span>מפות קטיפה לשמחות</span>
        </div>
      </header>
      <Catalog tablecloths={tablecloths} />
    </main>
  );
}
