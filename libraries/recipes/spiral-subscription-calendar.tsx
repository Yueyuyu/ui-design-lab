"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/*
 * Spiral Subscription Calendar – a neo-skeuomorphic spiral-bound monthly bill calendar
 * paired with an edge-faded upcoming list and live rolling tabular totals,
 * in a single self-contained file (zero external dependencies).
 *
 * Tactile interaction study inspired by Maksym Kunytsia (@marten_maxxx):
 * https://x.com/marten_maxxx/status/2135395547121176906
 * Uses original sample subscription services & custom vector marks.
 */

export type SubscriptionItem = {
  id: string;
  name: string;
  day: number;
  weekdayLabel: string;
  price: number;
  color: string;
  mark: "notes" | "cloud" | "audio" | "studio" | "box" | "cinema";
};

export type SpiralSubscriptionCalendarProps = {
  /** Compact height for thumbnail cards (trims list height while keeping spiral card crisp) */
  compact?: boolean;
  className?: string;
};

type MonthData = {
  key: string;
  monthName: string;
  year: number;
  leadingMutedDays: number[];
  totalDays: number;
  items: SubscriptionItem[];
};

const MONTHS: MonthData[] = [
  {
    key: "2027-01",
    monthName: "January",
    year: 2027,
    leadingMutedDays: [28, 29, 30, 31],
    totalDays: 31,
    items: [
      { id: "notes", name: "Folio Notes", day: 2, weekdayLabel: "Saturday, Jan 2", price: 12.0, color: "#18181b", mark: "notes" },
      { id: "cloud", name: "Cloud One", day: 6, weekdayLabel: "Wednesday, Jan 6", price: 2.99, color: "#ffffff", mark: "cloud" },
      { id: "audio", name: "Pulse Audio", day: 18, weekdayLabel: "Monday, Jan 18", price: 12.99, color: "#16a34a", mark: "audio" },
      { id: "studio", name: "Vector Studio", day: 21, weekdayLabel: "Thursday, Jan 21", price: 16.0, color: "#27272a", mark: "studio" },
      { id: "box", name: "Sync Vault", day: 24, weekdayLabel: "Sunday, Jan 24", price: 11.99, color: "#2563eb", mark: "box" },
      { id: "cinema", name: "Cinema Stream", day: 28, weekdayLabel: "Thursday, Jan 28", price: 17.99, color: "#18181b", mark: "cinema" },
    ],
  },
  {
    key: "2027-02",
    monthName: "February",
    year: 2027,
    leadingMutedDays: [],
    totalDays: 28,
    items: [
      { id: "notes", name: "Folio Notes", day: 2, weekdayLabel: "Tuesday, Feb 2", price: 12.0, color: "#18181b", mark: "notes" },
      { id: "cloud", name: "Cloud One", day: 6, weekdayLabel: "Saturday, Feb 6", price: 2.99, color: "#ffffff", mark: "cloud" },
      { id: "audio", name: "Pulse Audio", day: 18, weekdayLabel: "Thursday, Feb 18", price: 12.99, color: "#16a34a", mark: "audio" },
      { id: "studio", name: "Vector Studio", day: 21, weekdayLabel: "Sunday, Feb 21", price: 16.0, color: "#27272a", mark: "studio" },
      { id: "cinema", name: "Cinema Stream", day: 26, weekdayLabel: "Friday, Feb 26", price: 17.99, color: "#18181b", mark: "cinema" },
    ],
  },
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const RINGS = Array.from({ length: 11 }, (_, index) => index);

/** Smooth rAF number roller for tabular currency readout */
function useAnimatedCurrency(target: number) {
  const [display, setDisplay] = useState(target);
  const valueRef = useRef(target);

  useEffect(() => {
    const start = valueRef.current;
    const diff = target - start;
    if (Math.abs(diff) < 0.005) {
      valueRef.current = target;
      setDisplay(target);
      return undefined;
    }
    const duration = 340;
    const t0 = performance.now();
    let frame = 0;

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = start + diff * eased;
      valueRef.current = next;
      setDisplay(next);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return display.toFixed(2);
}

/** Original crisp geometric service marks */
function ServiceIcon({ item }: { item: SubscriptionItem }) {
  switch (item.mark) {
    case "notes":
      return (
        <span className="ssc-appIcon" style={{ background: "#18181b", color: "#ffffff" }}>
          <svg viewBox="0 0 20 20" width="14" height="14" fill="none">
            <rect x="3.5" y="3.5" width="13" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
            <path d="M7 13V7l6 6V7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      );
    case "cloud":
      return (
        <span className="ssc-appIcon ssc-appIcon--light">
          <svg viewBox="0 0 20 20" width="14" height="14" fill="none">
            <path d="M10.5 4.5v11" stroke="#2563eb" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M7.5 7l3-2.5" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="10.5" cy="15.2" r="1.3" fill="#16a34a" />
          </svg>
        </span>
      );
    case "audio":
      return (
        <span className="ssc-appIcon" style={{ background: "#16a34a", color: "#052e16" }}>
          <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round">
            <path d="M5 7.5c3.2-1.1 6.8-.9 10 .6" />
            <path d="M5.8 10.3c2.6-.8 5.6-.7 8.2.5" />
            <path d="M6.8 13c1.9-.6 4.1-.5 6 .4" />
          </svg>
        </span>
      );
    case "studio":
      return (
        <span className="ssc-appIcon" style={{ background: "#1f2026" }}>
          <svg viewBox="0 0 20 20" width="13" height="13" fill="none">
            <circle cx="8" cy="6.5" r="2.3" fill="#f97316" />
            <circle cx="12.5" cy="6.5" r="2.3" fill="#fb7185" />
            <circle cx="8" cy="10.8" r="2.3" fill="#a855f7" />
            <circle cx="12.5" cy="10.8" r="2.3" fill="#38bdf8" />
            <circle cx="8" cy="14.8" r="2.1" fill="#34d399" />
          </svg>
        </span>
      );
    case "box":
      return (
        <span className="ssc-appIcon" style={{ background: "#2563eb", color: "#ffffff" }}>
          <svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor">
            <path d="M6.5 4.5L10 6.8l3.5-2.3L17 6.8l-3.5 2.3L17 11.4l-3.5 2.3L10 11.4l-3.5 2.3L3 11.4l3.5-2.3L3 6.8z" />
          </svg>
        </span>
      );
    case "cinema":
    default:
      return (
        <span className="ssc-appIcon" style={{ background: "#141417" }}>
          <svg viewBox="0 0 20 20" width="13" height="13" fill="none">
            <path d="M6.5 4.2v11.6M13.5 4.2v11.6M6.5 4.4l7 11.2" stroke="#ef4444" strokeWidth="2.3" strokeLinecap="round" />
          </svg>
        </span>
      );
  }
}

export function SpiralSubscriptionCalendar({
  compact = false,
  className,
}: SpiralSubscriptionCalendarProps) {
  const [monthIdx, setMonthIdx] = useState(0);
  const [sortBy, setSortBy] = useState<"date" | "price">("date");
  const [activeId, setActiveId] = useState<string>("audio");
  const rowRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const month = MONTHS[monthIdx] ?? MONTHS[0];
  const byDay = useMemo(() => new Map(month.items.map((item) => [item.day, item])), [month]);
  const totalAmount = useMemo(
    () => month.items.reduce((sum, item) => sum + item.price, 0),
    [month],
  );
  const formattedTotal = useAnimatedCurrency(totalAmount);

  const sortedItems = useMemo(() => {
    const copy = [...month.items];
    return sortBy === "price"
      ? copy.sort((a, b) => b.price - a.price || a.day - b.day)
      : copy.sort((a, b) => a.day - b.day);
  }, [month, sortBy]);

  const handleSelectDay = (item: SubscriptionItem) => {
    setActiveId(item.id);
    const row = rowRefs.current[item.id];
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const daysArray = useMemo(
    () => Array.from({ length: month.totalDays }, (_, i) => i + 1),
    [month.totalDays],
  );

  return (
    <div
      className={["ssc-shell", className].filter(Boolean).join(" ")}
      data-compact={compact ? "" : undefined}
    >
      <style href="ui-spiral-subscription-calendar" precedence="default">
        {css}
      </style>

      {/* Top navigation & tabular monthly bill summary */}
      <header className="ssc-top">
        <div className="ssc-navRow">
          <button
            type="button"
            className="ssc-circleBtn"
            aria-label="Previous month"
            onClick={() => setMonthIdx((i) => (i === 0 ? MONTHS.length - 1 : i - 1))}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M9.8 3.8L5.6 8l4.2 4.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <span className="ssc-screenTitle">Subscriptions</span>
          <span className="ssc-badgeCount" title="Active subscriptions">
            {month.items.length}
          </span>
        </div>

        <div className="ssc-heroAmount">
          <strong>${formattedTotal}</strong>
          <span>Due in {month.monthName}</span>
        </div>
      </header>

      {/* Tactile spiral-bound desk calendar card */}
      <section className="ssc-paper" aria-label={`${month.monthName} ${month.year} subscription calendar`}>
        {/* 11 metallic spiral binding rings + punched paper holes */}
        <div className="ssc-rings" aria-hidden="true">
          {RINGS.map((ring) => (
            <span key={ring} className="ssc-ring">
              <i className="ssc-ring__wire" />
              <i className="ssc-ring__hole" />
            </span>
          ))}
        </div>

        <div className="ssc-calHead">
          <div className="ssc-calMonth">
            <strong>{month.monthName}</strong>
            <span>{month.year}</span>
          </div>
          <div className="ssc-calArrows">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setMonthIdx((i) => (i === 0 ? MONTHS.length - 1 : i - 1))}
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonthIdx((i) => (i + 1) % MONTHS.length)}
            >
              ›
            </button>
          </div>
        </div>

        <div className="ssc-weekdays" aria-hidden="true">
          {WEEKDAYS.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>

        <div className="ssc-grid">
          {month.leadingMutedDays.map((muted) => (
            <span key={`m-${muted}`} className="ssc-cell ssc-cell--muted">
              {muted}
            </span>
          ))}

          {daysArray.map((day) => {
            const sub = byDay.get(day);
            if (!sub) {
              return (
                <span key={day} className="ssc-cell">
                  {day}
                </span>
              );
            }
            const isSelected = activeId === sub.id;
            return (
              <button
                key={day}
                type="button"
                className="ssc-cell ssc-cell--due"
                data-selected={isSelected ? "" : undefined}
                aria-label={`${sub.name}, $${sub.price.toFixed(2)} due on ${month.monthName} ${day}`}
                onClick={() => handleSelectDay(sub)}
              >
                <ServiceIcon item={sub} />
                <em className="ssc-dayCorner">{day}</em>
              </button>
            );
          })}
        </div>
      </section>

      {/* Upcoming list with soft top/bottom mask-image edge fade */}
      <section className="ssc-upcoming" aria-label="Upcoming charges">
        <div className="ssc-upcoming__head">
          <h3>Upcoming</h3>
          <button
            type="button"
            className="ssc-sortPill"
            onClick={() => setSortBy((prev) => (prev === "date" ? "price" : "date"))}
          >
            <span>{sortBy === "date" ? "By date" : "By price"}</span>
            <svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M2.5 4.5L6 8l3.5-3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <div className="ssc-listScroller">
          {sortedItems.map((item) => {
            const isSelected = activeId === item.id;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  rowRefs.current[item.id] = node;
                }}
                type="button"
                className="ssc-row"
                data-selected={isSelected ? "" : undefined}
                onClick={() => setActiveId(item.id)}
              >
                <ServiceIcon item={item} />
                <span className="ssc-row__meta">
                  <strong>{item.name}</strong>
                  <small>{item.weekdayLabel}</small>
                </span>
                <span className="ssc-row__price">${item.price.toFixed(2)}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

const css = /* css */ `
.ssc-shell {
  --ssc-bg: #f6f6f8;
  --ssc-paper: #ffffff;
  --ssc-ink: #141519;
  --ssc-muted: #8a8f9c;
  --ssc-faint: #cfd3dc;
  --ssc-pill: #eceef2;
  --ssc-row-active: rgba(20, 21, 25, 0.055);
  --ssc-ring-highlight: #2563eb;
  --ssc-border: rgba(15, 23, 42, 0.07);
  --ssc-paper-shadow:
    0 12px 28px -10px rgba(15, 23, 42, 0.1),
    0 2px 6px rgba(15, 23, 42, 0.04),
    inset 0 0 0 1px rgba(15, 23, 42, 0.05);
  width: 348px;
  max-width: 100%;
  border-radius: 32px;
  background: var(--ssc-bg);
  box-shadow:
    0 18px 44px -14px rgba(15, 23, 42, 0.13),
    inset 0 0 0 1px var(--ssc-border);
  padding: 18px 18px 14px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--ssc-ink);
  -webkit-font-smoothing: antialiased;
  user-select: none;
}

:where(.dark, [data-theme="dark"]) .ssc-shell {
  --ssc-bg: #16181f;
  --ssc-paper: #20232d;
  --ssc-ink: #f4f5f8;
  --ssc-muted: #949ba8;
  --ssc-faint: #4b5162;
  --ssc-pill: #2a2e3b;
  --ssc-row-active: rgba(255, 255, 255, 0.08);
  --ssc-ring-highlight: #60a5fa;
  --ssc-border: rgba(255, 255, 255, 0.09);
  --ssc-paper-shadow:
    0 16px 32px -10px rgba(0, 0, 0, 0.55),
    inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

.ssc-shell *,
.ssc-shell *::before,
.ssc-shell *::after {
  box-sizing: border-box;
}

/* Header & big tabular monthly total */
.ssc-top {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ssc-navRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.ssc-circleBtn {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: var(--ssc-muted);
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease;
}
.ssc-circleBtn:hover {
  background: var(--ssc-pill);
  color: var(--ssc-ink);
}

.ssc-screenTitle {
  font-size: 13.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.ssc-badgeCount {
  min-width: 24px;
  height: 22px;
  padding: 0 7px;
  border-radius: 999px;
  background: var(--ssc-pill);
  color: var(--ssc-muted);
  font-size: 11.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  display: inline-grid;
  place-items: center;
}

.ssc-heroAmount {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding-bottom: 2px;
}
.ssc-heroAmount strong {
  font-size: 34px;
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}
.ssc-heroAmount span {
  font-size: 12px;
  font-weight: 500;
  color: var(--ssc-muted);
}

/* Tactile spiral-bound paper card */
.ssc-paper {
  position: relative;
  border-radius: 22px;
  background: var(--ssc-paper);
  box-shadow: var(--ssc-paper-shadow);
  padding: 18px 14px 14px;
  margin-top: 4px;
}

.ssc-rings {
  position: absolute;
  top: -8px;
  left: 18px;
  right: 18px;
  display: flex;
  justify-content: space-between;
  pointer-events: none;
}

.ssc-ring {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ssc-ring__wire {
  width: 4.5px;
  height: 14px;
  border-radius: 999px;
  background: linear-gradient(
    180deg,
    #cbd5e1 0%,
    #ffffff 32%,
    #94a3b8 72%,
    #e2e8f0 100%
  );
  box-shadow:
    0 1px 2px rgba(15, 23, 42, 0.25),
    inset 0 0 0 0.5px rgba(15, 23, 42, 0.16);
  z-index: 2;
}

.ssc-ring__hole {
  width: 6.5px;
  height: 6.5px;
  margin-top: -3px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.18);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.35);
}

.ssc-calHead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 4px 10px;
}

.ssc-calMonth {
  display: inline-flex;
  align-items: baseline;
  gap: 5px;
  font-size: 14px;
}
.ssc-calMonth strong {
  font-weight: 700;
}
.ssc-calMonth span {
  color: var(--ssc-muted);
  font-weight: 500;
}

.ssc-calArrows {
  display: inline-flex;
  gap: 4px;
}
.ssc-calArrows button {
  width: 24px;
  height: 24px;
  border-radius: 8px;
  border: 0;
  background: transparent;
  color: var(--ssc-muted);
  font-size: 16px;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.ssc-calArrows button:hover {
  background: var(--ssc-pill);
  color: var(--ssc-ink);
}

.ssc-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  text-align: center;
  font-size: 10.5px;
  font-weight: 550;
  color: var(--ssc-muted);
  padding-bottom: 6px;
}

.ssc-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  row-gap: 6px;
  column-gap: 2px;
}

.ssc-cell {
  position: relative;
  height: 34px;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 550;
  font-variant-numeric: tabular-nums;
  color: var(--ssc-ink);
}
.ssc-cell--muted {
  color: var(--ssc-faint);
}

.ssc-cell--due {
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
  border-radius: 10px;
  transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.ssc-cell--due:hover {
  transform: scale(1.1);
}
.ssc-cell--due[data-selected] {
  transform: scale(1.1);
}
.ssc-cell--due[data-selected] .ssc-appIcon {
  box-shadow:
    0 0 0 2px var(--ssc-paper),
    0 0 0 3.5px var(--ssc-ring-highlight);
}

.ssc-appIcon {
  width: 27px;
  height: 27px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  flex: none;
  box-shadow: 0 2px 5px rgba(15, 23, 42, 0.14);
  transition: box-shadow 180ms ease;
}
.ssc-appIcon--light {
  background: #ffffff;
  box-shadow:
    0 2px 5px rgba(15, 23, 42, 0.08),
    inset 0 0 0 1px rgba(15, 23, 42, 0.1);
}

.ssc-dayCorner {
  position: absolute;
  right: 3px;
  bottom: 0;
  min-width: 13px;
  height: 13px;
  padding: 0 3px;
  border-radius: 999px;
  background: var(--ssc-paper);
  color: var(--ssc-ink);
  font-style: normal;
  font-size: 8.5px;
  font-weight: 750;
  line-height: 13px;
  text-align: center;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.16);
}

/* Upcoming charges list with top/bottom mask-image dissolve */
.ssc-upcoming {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.ssc-upcoming__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2px;
}
.ssc-upcoming__head h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.ssc-sortPill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  border: 0;
  background: var(--ssc-pill);
  color: var(--ssc-muted);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: color 150ms ease;
}
.ssc-sortPill:hover {
  color: var(--ssc-ink);
}

.ssc-listScroller {
  display: flex;
  flex-direction: column;
  gap: 3px;
  max-height: 162px;
  overflow-y: auto;
  padding: 4px 0 12px;
  scrollbar-width: none;
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    #000 8%,
    #000 80%,
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    #000 8%,
    #000 80%,
    transparent 100%
  );
}
.ssc-listScroller::-webkit-scrollbar {
  display: none;
}

.ssc-shell[data-compact] {
  padding: 14px 16px 10px;
  gap: 11px;
}

.ssc-shell[data-compact] .ssc-listScroller {
  max-height: 84px;
}

.ssc-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 8px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: var(--ssc-ink);
  text-align: left;
  cursor: pointer;
  transition: background-color 150ms ease, transform 150ms ease;
}
.ssc-row:hover,
.ssc-row[data-selected] {
  background: var(--ssc-row-active);
}

.ssc-row__meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.ssc-row__meta strong {
  font-size: 12.5px;
  font-weight: 650;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ssc-row__meta small {
  font-size: 10.5px;
  color: var(--ssc-muted);
}

.ssc-row__price {
  font-size: 12.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
  .ssc-cell--due,
  .ssc-row {
    transition: none !important;
  }
}
`;
