import Image from "next/image";
import logo from "../../LOGO.png";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <Image className={styles.logo} src={logo} alt="סמל גמ״ח מלכתא" priority />
      <h1>גמ״ח מלכתא</h1>
      <p>השאלת מפות קטיפה לשמחות ולאירועים</p>
    </main>
  );
}
