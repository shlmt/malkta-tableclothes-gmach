"use client";

import { useRef, useState } from "react";
import { Circle, RectangleHorizontal, Square } from "lucide-react";
import { addDays, formatDate, formatPickup } from "./calendar-dates";
import EventCalendar from "./event-calendar";
import OrderForm from "./order-form";
import { getAvailability } from "./order-action";
import styles from "./page.module.css";

export type Tablecloth = {
  id: string;
  size: string;
  color: string;
  shade: string | null;
  swatch: string;
  quantity: number;
  pickupWithoutHandoff: number;
  returnWithoutHandoff: number;
  freeOnThirdDay: number;
};

function displaySize(size: string) {
  return size.replace(/^מיוחדת · /, "");
}

function colorOrder(swatch: string) {
  if (!/^#[0-9a-f]{6}$/i.test(swatch)) return Infinity;
  const [red, green, blue] = [1, 3, 5].map((index) => parseInt(swatch.slice(index, index + 2), 16));
  const highest = Math.max(red, green, blue);
  const lowest = Math.min(red, green, blue);
  const difference = highest - lowest;
  if (difference < 25) return -1000 + (255 - highest);
  if (highest === red) return (60 * (green - blue) / difference + 360) % 360;
  if (highest === green) return 60 * ((blue - red) / difference + 2);
  return 60 * ((red - green) / difference + 4);
}

export default function Catalog({ today }: { today: string }) {
  const [eventDate, setEventDate] = useState<string | null>(null);
  const [pickupDate, setPickupDate] = useState("");
  const [tablecloths, setTablecloths] = useState<Tablecloth[]>([]);
  const [loading, setLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(false);
  const [selectionAdjusted, setSelectionAdjusted] = useState(false);
  const [choosingDate, setChoosingDate] = useState(true);
  const [mode, setMode] = useState<"size" | "color">("size");
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [needed, setNeeded] = useState("");
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const requestId = useRef(0);

  async function loadAvailability(event: string, pickup: string) {
    const request = ++requestId.current;
    setLoading(true);
    setAvailabilityError(false);
    try {
      const available = await getAvailability(event, pickup);
      if (request !== requestId.current) return;
      setTablecloths(available);
      setSelectionAdjusted(available.some((item) => (selected[item.id] ?? 0) > item.quantity));
      setSelected((current) => Object.fromEntries(available.map((item) => [item.id, Math.min(current[item.id] ?? 0, item.quantity)])));
      setEventDate(event);
      setPickupDate(pickup);
      setChoosingDate(false);
    } catch {
      if (request !== requestId.current) return;
      setAvailabilityError(true);
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }

  const sizes = [...new Set(tablecloths.map((item) => item.size))];
  const shapes = [
    { label: "כל העגולים", icon: Circle, sizes: sizes.filter((size) => size === "עגול") },
    { label: "כל המלבנים", icon: RectangleHorizontal, sizes: sizes.filter((size) => size.includes("מלבן")) },
    { label: "כל המרובעים", icon: Square, sizes: sizes.filter((size) => size.startsWith("מרובע")) },
  ].filter((shape) => shape.sizes.length > 0);
  const colors = [...new Map(tablecloths.map((item) => [item.color, item.swatch])).entries()]
    .sort((first, second) => colorOrder(first[1]) - colorOrder(second[1]))
    .map(([color]) => color);
  const visible = tablecloths.filter((item) => mode === "size"
    ? selectedSizes.length === 0 || selectedSizes.includes(item.size)
    : selectedColors.length === 0 || selectedColors.includes(item.color));
  const groups = mode === "size"
    ? sizes.filter((size) => visible.some((item) => item.size === size))
    : visible.length > 0 ? ["colors"] : [];
  const chosen = tablecloths.filter((item) => selected[item.id] > 0);
  const total = chosen.reduce((sum, item) => sum + selected[item.id], 0);
  const target = Number(needed) || 0;

  function setQuantity(item: Tablecloth, quantity: number) {
    setSelected((current) => ({
      ...current,
      [item.id]: Math.max(0, Math.min(item.quantity, Math.floor(quantity) || 0)),
    }));
  }

  function toggleFilter(value: string) {
    const update = (current: string[]) => current.includes(value)
      ? current.filter((entry) => entry !== value)
      : [...current, value];
    if (mode === "size") setSelectedSizes(update);
    else setSelectedColors(update);
  }

  function toggleShape(shapeSizes: string[]) {
    setSelectedSizes((current) => shapeSizes.every((size) => current.includes(size))
      ? current.filter((size) => !shapeSizes.includes(size))
      : [...new Set([...current, ...shapeSizes])]);
  }

  if (choosingDate) {
    return <div className={styles.content}><EventCalendar today={today} initialDate={eventDate} loading={loading} onContinue={(date) => {
      const previousDay = addDays(new Date(`${date}T00:00:00Z`), -1).toISOString().slice(0, 10);
      void loadAvailability(date, previousDay < today ? date : previousDay);
    }} />{availabilityError && <p role="alert">לא הצלחנו לבדוק זמינות. אפשר לנסות שוב.</p>}</div>;
  }

  if (ordering && eventDate) {
    return <OrderForm eventDate={eventDate} pickupDate={pickupDate} items={chosen.map((item) => ({ ...item, selectedQuantity: selected[item.id] }))} onBack={() => { setOrdering(false); void loadAvailability(eventDate, pickupDate); }} />;
  }

  return (
    <div className={styles.content}>
      <section className={styles.intro}>
        <p className={styles.eyebrow}>לשמחות שלכם, באהבה</p>
        <h1>בוחרות מפות לשולחן</h1>
        {eventDate && <p>תאריך השמחה: {formatDate(new Date(`${eventDate}T00:00:00Z`), "hebrew")} · {formatDate(new Date(`${eventDate}T00:00:00Z`), "gregory")} <button type="button" className={styles.changeDate} onClick={() => setChoosingDate(true)}>שינוי תאריך</button></p>}
        {eventDate && <div className={styles.pickup}>
          <strong>מועד איסוף</strong>
          <div className={styles.filterOptions} role="group" aria-label="מועד איסוף">
            {[-2, -1, 0].map((offset) => {
              const date = addDays(new Date(`${eventDate}T00:00:00Z`), offset);
              const value = date.toISOString().slice(0, 10);
              if (value < today || (offset === 0 && date.getUTCDay() === 6)) return null;
              return <button type="button" className={styles.filterOption} key={value} aria-pressed={pickupDate === value} onClick={() => void loadAvailability(eventDate, value)}>
                {offset === 0 ? "ביום השמחה" : offset === -1 ? "יום לפני" : "יומיים לפני"} · {formatPickup(date)}
              </button>;
            })}
          </div>
          <p>הזמינות מוצגת לפי מועד האיסוף שנבחר. איסוף ביום החזרה של הזמנה אחרת יתואם עם המנהלת.</p>
          {loading && <p className={styles.visuallyHidden} role="status">מעדכנות זמינות...</p>}
          {availabilityError && <p role="alert">לא הצלחנו לעדכן זמינות. אפשר לנסות שוב.</p>}
          {selectionAdjusted && <p role="status">הבחירה עודכנה בהתאם למלאי הזמין במועד החדש.</p>}
        </div>}
      </section>

      <div className={styles.layout}>
        <section className={styles.catalog} aria-label="קטלוג מפות">
          <div className={styles.filters}>
            <div className={styles.filtersHeading}>
              <div>
                <h2>מוצאות את המפות</h2>
                {/* <p>איך נוח לך להתחיל?</p> */}
              </div>
              <div className={styles.mode} aria-label="סדר חיפוש">
                <button type="button" aria-pressed={mode === "size"} onClick={() => setMode("size")}>לפי גודל</button>
                <button type="button" aria-pressed={mode === "color"} onClick={() => setMode("color")}>לפי צבע</button>
              </div>
            </div>
            <div className={styles.filterFields}>
              <div className={styles.filterChoices}>
              {mode === "size" && <div className={styles.filterOptions} role="group" aria-label="בחירה לפי צורת המפה">
                <button type="button" className={styles.filterOption} aria-pressed={selectedSizes.length === 0} onClick={() => setSelectedSizes([])}>הכל</button>
                {shapes.map((shape) => (
                  <button type="button" className={`${styles.filterOption} ${styles.shapeOption}`} key={shape.label} aria-pressed={shape.sizes.every((value) => selectedSizes.includes(value))} onClick={() => toggleShape(shape.sizes)}><shape.icon size={18} aria-hidden="true" />{shape.label}</button>
                ))}
              </div>}
              <div className={styles.filterOptions} role="group" aria-label={mode === "size" ? "גודל המפה" : "צבע המפה"}>
                {mode === "color" && <button type="button" className={styles.filterOption} aria-pressed={selectedColors.length === 0} onClick={() => setSelectedColors([])}>הכל</button>}
                {mode === "size" ? sizes.map((value) => (
                  <button type="button" className={styles.filterOption} key={value} aria-pressed={selectedSizes.includes(value)} onClick={() => toggleFilter(value)}>{displaySize(value)}</button>
                )) : colors.map((value) => (
                  <button type="button" className={styles.colorOption} key={value} aria-pressed={selectedColors.includes(value)} onClick={() => toggleFilter(value)}>
                    <span className={styles.colorDot} style={{ backgroundColor: tablecloths.find((item) => item.color === value)?.swatch }} aria-hidden="true" />
                    {value}
                  </button>
                ))}
              </div>
              </div>
              <label className={styles.field}>
                <span>כמה מפות צריך?</span>
                <input type="number" min="1" inputMode="numeric" placeholder="כמות רצויה" value={needed} onChange={(event) => setNeeded(event.target.value)} />
              </label>
            </div>
          </div>

          {groups.length === 0 && <p className={styles.empty}>לא נמצאו מפות בשילוב הזה. אפשר לבחור גודל או צבע אחרים.</p>}
          {groups.map((group) => (
            <section className={styles.group} key={group}>
              {mode === "size" && <div className={styles.groupHeading}><h2>{displaySize(group)}</h2><span>{visible.filter((item) => item.size === group).length} אפשרויות</span></div>}
              <div className={styles.grid}>
                {visible.filter((item) => mode === "color" || item.size === group).sort((first, second) => colors.indexOf(first.color) - colors.indexOf(second.color)).map((item) => (
                  <article className={styles.item} key={item.id} data-selected={(selected[item.id] ?? 0) > 0}>
                    <div className={styles.swatch} style={{ backgroundColor: item.swatch }} aria-hidden="true" />
                    <div className={styles.itemDetails}>
                      <h3>{item.color}{item.shade ? ` · ${item.shade}` : ""}{item.size.startsWith("מיוחדת · ") ? " · מיוחדת" : ""}</h3>
                      <p>{displaySize(item.size)}</p>
                      <span className={styles.stock}>{item.quantity > 0 ? `${item.quantity} זמינות` : "לא זמינה במועד זה"}</span>
                      {(selected[item.id] ?? 0) > item.pickupWithoutHandoff && <p className={styles.handoff}>חלק מהמפות חוזרות ביום האיסוף. יש לוודא עם המנהלת שהן הוחזרו.</p>}
                      {(selected[item.id] ?? 0) > item.returnWithoutHandoff && <p className={styles.handoff}>חלק מהמפות נדרשות להזמנה נוספת סמוך למועד ההחזרה. יש להחזירן בתוך יומיים.</p>}
                      <div className={styles.quantityControls}>
                        <label className={styles.quantityLabel}>
                          <span>כמות</span>
                          <input type="number" min="0" max={item.quantity} disabled={loading || item.quantity === 0} inputMode="numeric" aria-label={`כמות ${item.color} ${item.shade ?? ""} ${displaySize(item.size)}`} value={selected[item.id] || ""} placeholder="0" onChange={(event) => setQuantity(item, Number(event.target.value))} />
                        </label>
                        <button type="button" className={styles.allButton} disabled={loading || item.quantity === 0} aria-pressed={item.quantity > 0 && selected[item.id] === item.quantity} onClick={() => setQuantity(item, selected[item.id] === item.quantity ? 0 : item.quantity)}>
                          {item.quantity > 0 && selected[item.id] === item.quantity ? "נבחר הכול" : "בחרי הכול"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </section>

      </div>
      <aside className={styles.summary} aria-label="הבחירה שלך">
        {summaryOpen && <div className={styles.summaryDetails} id="selection-details">
          {chosen.length === 0 ? <p className={styles.summaryEmpty}>עדיין לא נבחרו מפות</p> : (
            <ul className={styles.chosen}>
              {chosen.map((item) => <li key={item.id}>
                <span className={styles.smallSwatch} style={{ backgroundColor: item.swatch }} aria-hidden="true" />
                <span><strong>{item.color}{item.shade ? ` · ${item.shade}` : ""}{item.size.startsWith("מיוחדת · ") ? " · מיוחדת" : ""}</strong> <b className={styles.chosenQuantity}>כמות: {selected[item.id]}</b><small>{displaySize(item.size)}</small></span>
              </li>)}
            </ul>
          )}
        </div>}
        <div className={styles.summaryBar}>
          <div className={styles.summaryCount}><span>הבחירה שלך</span><strong aria-live="polite">{total} מפות{target > 0 ? ` מתוך ${target}` : ""}</strong></div>
          {target > 0 && <div className={styles.progress}>
            <strong>{total >= target ? "הגעת לכמות" : `עוד ${target - total} להשלמה`}</strong>
            <progress value={Math.min(total, target)} max={target} aria-label="התקדמות לבחירת הכמות הרצויה" />
          </div>}
          <button type="button" className={`${styles.summaryToggle} ${styles.summaryExpand}`} aria-expanded={summaryOpen} aria-controls="selection-details" onClick={() => setSummaryOpen(!summaryOpen)}>{summaryOpen ? "סגירת הסיכום" : "לסיכום הבחירה"}</button>
          <button type="button" className={styles.summaryToggle} disabled={loading || availabilityError || total === 0} onClick={() => { setOrdering(true); window.scrollTo(0, 0); }}>להמשך ההזמנה</button>
        </div>
      </aside>
    </div>
  );
}