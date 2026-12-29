"use client";

import { useActionState, useState } from "react";
import { orderNotices } from "./availability";
import { formatDate, formatPickup, formatShortDate, returnDeadline } from "./calendar-dates";
import type { Tablecloth } from "./catalog";
import { createOrder } from "./order-action";
import styles from "./order-form.module.css";

type SelectedItem = Tablecloth & { selectedQuantity: number };

export default function OrderForm({ eventDate, pickupDate, items, onBack }: { eventDate: string; pickupDate: string; items: SelectedItem[]; onBack: () => void }) {
  const [state, action, pending] = useActionState(createOrder, { error: "", success: false });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const date = new Date(`${eventDate}T00:00:00Z`);
  const totalMaps = items.reduce((sum, item) => sum + item.selectedQuantity, 0);
  const { pickupConflict, returnConflict, thirdDayAllowed } = state.success ? state : orderNotices(items);

  return (
    <section className={styles.order} aria-labelledby="order-title">
      <p className={styles.eyebrow}>{state.success ? "תודה שבחרת בגמ״ח מלכתא" : "עוד רגע מסיימות"}</p>
      <h1 id="order-title">{state.success ? "ההזמנה נשמרה" : "פרטים וסיכום ההזמנה"}</h1>
      <div className={styles.summary}>
        <h2>סיכום ההזמנה</h2>
        <p>תאריך השמחה: <strong>{formatDate(date, "hebrew")} · {formatShortDate(date)}</strong></p>
        <p>מועד איסוף: <strong>{formatPickup(new Date(`${pickupDate}T00:00:00Z`))}</strong></p>
        {pickupConflict && <p className={styles.warning} role="status">חלק מהמפות חוזרות ביום האיסוף. יש לוודא עם המנהלת שהן הוחזרו לפני ההגעה.</p>}
        {returnConflict && <p className={styles.warning} role="status">חלק מהמפות נדרשות להזמנה נוספת סמוך למועד ההחזרה. יש להחזירן בתוך יומיים כדי שיספיקו לאיסוף הבא.</p>}
        <ul className={styles.items}>
          {items.map((item) => <li key={item.id}>
            <span className={styles.swatch} style={{ backgroundColor: item.swatch }} aria-hidden="true" />
            <span><strong>{item.color}{item.shade ? ` · ${item.shade}` : ""}</strong><small>{item.size}</small></span>
            <strong>כמות: {item.selectedQuantity}</strong>
          </li>)}
        </ul>
        <div className={styles.summaryFooter}>
          <strong className={styles.summaryTotal}>סה״כ מפות: {totalMaps}</strong>
          {!state.success && <button type="button" className={styles.summaryBack} disabled={pending} onClick={onBack}>חזרה לבחירת מפות</button>}
        </div>
        <p>יש להחזיר את המפות מכובסות ויבשות עד <strong>{returnDeadline(date, thirdDayAllowed ? 3 : 2)}</strong>.</p>
        {thirdDayAllowed && <p>אם תתקבל הזמנה נוספת למפות האלה, תתבקשי להחזיר עד {returnDeadline(date, 2)}.</p>}
      </div>
      {state.success ? <div className={styles.contact}><h2>פרטי ההזמנה</h2><p><strong>שם:</strong> {name}</p><p><strong>טלפון:</strong> <span dir="ltr">{phone}</span></p>{email && <p><strong>מייל:</strong> <span dir="ltr">{email}</span></p>}</div> : (
        <form action={action} className={styles.form}>
          <h2>הפרטים שלך</h2>
          <input type="hidden" name="eventDate" value={eventDate} />
          <input type="hidden" name="pickupDate" value={pickupDate} />
          <input type="hidden" name="selection" value={JSON.stringify(items.map((item) => ({ id: item.id, quantity: item.selectedQuantity })))} />
          <label>שם מלא<input name="name" autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>טלפון<input name="phone" type="tel" autoComplete="tel" required maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} /></label>
          <label>מייל (לא חובה)<input name="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          {state.error && <p className={styles.error} role="alert">{state.error}</p>}
          <div className={styles.actions}>
            <button type="submit" disabled={pending}>{pending ? "שומרות את ההזמנה..." : "שליחת ההזמנה"}</button>
          </div>
        </form>
      )}
    </section>
  );
}