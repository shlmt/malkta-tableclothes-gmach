"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, formatDate, gregorianMonthRange, hebrewDay, hebrewMonth, hebrewMonthDays, startOfHebrewMonth } from "./calendar-dates";
import styles from "./event-calendar.module.css";

const weekdays = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
const gregorianMonth = new Intl.DateTimeFormat("he-IL", { month: "long", timeZone: "UTC" });
const shortMonths = ["ינו.", "פבר.", "מרץ", "אפר.", "מאי", "יוני", "יולי", "אוג.", "ספט.", "אוק.", "נוב.", "דצמ."];

export default function EventCalendar({ today, initialDate, loading, onContinue }: {
  today: string;
  initialDate: string | null;
  loading: boolean;
  onContinue: (date: string) => void;
}) {
  const [selected, setSelected] = useState(initialDate);
  const [month, setMonth] = useState(() => startOfHebrewMonth(new Date(`${initialDate ?? today}T00:00:00Z`)));
  const days = hebrewMonthDays(month);
  const currentMonth = startOfHebrewMonth(new Date(`${today}T00:00:00Z`));
  const lastDay = days.findLast((day) => day !== null) ?? month;

  function changeMonth(offset: number) {
    setMonth(startOfHebrewMonth(addDays(month, offset < 0 ? -1 : 30)));
  }

  return (
    <section className={styles.calendar} aria-labelledby="calendar-title">
      <div className={styles.intro}>
        <p>מתחילות בתאריך</p>
        <h1 id="calendar-title">מתי השמחה שלך?</h1>
        <span>בחרי את תאריך האירוע</span>
      </div>
      <div className={styles.header}>
        <button type="button" aria-label="החודש הקודם" title="החודש הקודם" disabled={loading || month.getTime() <= currentMonth.getTime()} onClick={() => changeMonth(-1)}><ChevronRight aria-hidden="true" /></button>
        <div className={styles.monthTitle} aria-live="polite">
          <h2>{hebrewMonth(month)}</h2>
          <span>{gregorianMonthRange(month, lastDay)}</span>
        </div>
        <button type="button" aria-label="החודש הבא" title="החודש הבא" disabled={loading} onClick={() => changeMonth(1)}><ChevronLeft aria-hidden="true" /></button>
      </div>
      <div className={styles.weekdays} aria-hidden="true">
        {weekdays.map((day) => <span key={day}>{day}</span>)}
      </div>
      <div className={styles.days} role="group" aria-label="ימי החודש">
        {days.map((date, index) => {
          if (!date) return <span key={`empty-${index}`} />;
          const value = date.toISOString().slice(0, 10);
          return <button type="button" key={value} disabled={loading || value < today} aria-pressed={selected === value} aria-label={`${weekdays[date.getUTCDay()]}, ${formatDate(date, "gregory")}, ${formatDate(date, "hebrew")}`} onClick={() => setSelected(value)}>
            <strong>{hebrewDay(date)}</strong>
            <span>{date.getUTCDate()}{date.getUTCDate() === 1 && <> <span className={styles.longMonth}>{gregorianMonth.format(date)}</span><span className={styles.shortMonth}>{shortMonths[date.getUTCMonth()]}</span></>}</span>
          </button>;
        })}
      </div>
      <div className={styles.footer}>
        <div className={styles.selection} aria-live="polite">
          {selected ? <><strong>{formatDate(new Date(`${selected}T00:00:00Z`), "hebrew")}</strong><span>{formatDate(new Date(`${selected}T00:00:00Z`), "gregory")}</span></> : <span>טרם נבחר תאריך</span>}
        </div>
        <button type="button" className={styles.continue} disabled={!selected || loading} onClick={() => selected && onContinue(selected)}>
          {loading ? <><span className={styles.spinner} aria-hidden="true" /><span role="status">בודקות זמינות...</span></> : "לבחירת מפות"}
        </button>
      </div>
    </section>
  );
}