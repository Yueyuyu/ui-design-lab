import { useEffect, useMemo, useRef, useState } from "react";
import { CaretLeft, CaretRight, Info } from "@phosphor-icons/react";
import "./demo.css";

const MONTHS = [
  {
    id: "2027-01",
    label: "January 2027",
    dueText: "Due in January",
    leadingDays: [28, 29, 30, 31],
    daysInMonth: 31,
    items: [
      { id: "notes", day: 2, dateLabel: "Saturday, Jan 2", name: "Notes Pro", price: 12.0, mark: "N", bg: "#18181b", fg: "#ffffff" },
      { id: "cloud", day: 6, dateLabel: "Wednesday, Jan 6", name: "Cloud One", price: 2.99, mark: "C", bg: "#2563eb", fg: "#ffffff" },
      { id: "music", day: 18, dateLabel: "Monday, Jan 18", name: "SoundFlow", price: 12.99, mark: "S", bg: "#16a34a", fg: "#ffffff" },
      { id: "design", day: 21, dateLabel: "Thursday, Jan 21", name: "VectorKit", price: 16.0, mark: "V", bg: "#7c3aed", fg: "#ffffff" },
      { id: "drive", day: 24, dateLabel: "Sunday, Jan 24", name: "SyncBox", price: 11.99, mark: "B", bg: "#0284c7", fg: "#ffffff" },
      { id: "stream", day: 28, dateLabel: "Thursday, Jan 28", name: "CineMax", price: 17.99, mark: "M", bg: "#dc2626", fg: "#ffffff" }
    ]
  },
  {
    id: "2027-02",
    label: "February 2027",
    dueText: "Due in February",
    leadingDays: [],
    daysInMonth: 28,
    items: [
      { id: "notes", day: 2, dateLabel: "Tuesday, Feb 2", name: "Notes Pro", price: 12.0, mark: "N", bg: "#18181b", fg: "#ffffff" },
      { id: "cloud", day: 6, dateLabel: "Saturday, Feb 6", name: "Cloud One", price: 2.99, mark: "C", bg: "#2563eb", fg: "#ffffff" },
      { id: "music", day: 18, dateLabel: "Thursday, Feb 18", name: "SoundFlow", price: 12.99, mark: "S", bg: "#16a34a", fg: "#ffffff" },
      { id: "design", day: 21, dateLabel: "Sunday, Feb 21", name: "VectorKit", price: 16.0, mark: "V", bg: "#7c3aed", fg: "#ffffff" },
      { id: "stream", day: 26, dateLabel: "Friday, Feb 26", name: "CineMax", price: 17.99, mark: "M", bg: "#dc2626", fg: "#ffffff" }
    ]
  }
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function SpiralSubscriptionCalendarDemo({ autoPlay = false, onInteract } = {}) {
  const [monthIndex, setMonthIndex] = useState(0);
  const [sortBy, setSortBy] = useState("date");
  const [selectedId, setSelectedId] = useState("notes");
  const listRef = useRef(null);
  const autoStepRef = useRef(0);

  const month = MONTHS[monthIndex];
  const totalAmount = useMemo(
    () => month.items.reduce((sum, item) => sum + item.price, 0).toFixed(2),
    [month]
  );

  const sortedItems = useMemo(() => {
    const copy = [...month.items];
    if (sortBy === "price") {
      return copy.sort((a, b) => b.price - a.price);
    }
    return copy.sort((a, b) => a.day - b.day);
  }, [month, sortBy]);

  const itemByDay = useMemo(() => {
    const map = new Map();
    for (const item of month.items) map.set(item.day, item);
    return map;
  }, [month]);

  const scrollRowWithinList = (itemId) => {
    const container = listRef.current;
    const row = container?.querySelector(`[data-sub-id="${itemId}"]`);
    if (!container || !row) return;
    const targetTop = Math.max(0, row.offsetTop - 20);
    container.scrollTo({ top: targetTop, behavior: "smooth" });
  };

  const selectAndScroll = (itemId) => {
    setSelectedId(itemId);
    scrollRowWithinList(itemId);
  };

  useEffect(() => {
    if (!autoPlay) return undefined;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return undefined;

    const timer = window.setInterval(() => {
      const sequence = [
        { m: 0, id: "cloud" },
        { m: 0, id: "music" },
        { m: 0, id: "design" },
        { m: 0, id: "stream" },
        { m: 1, id: "notes" },
        { m: 1, id: "design" },
        { m: 0, id: "notes" }
      ];
      const next = sequence[autoStepRef.current % sequence.length];
      autoStepRef.current += 1;
      setMonthIndex(next.m);
      setSelectedId(next.id);
      window.requestAnimationFrame(() => scrollRowWithinList(next.id));
    }, 1750);

    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const handleListScroll = (event) => {
    const container = event.currentTarget;
    const rows = [...container.querySelectorAll("[data-sub-id]")];
    const threshold = container.scrollTop + 26;
    const topVisible = rows.find((row) => row.offsetTop + row.offsetHeight >= threshold);
    if (topVisible?.dataset.subId && topVisible.dataset.subId !== selectedId) {
      setSelectedId(topVisible.dataset.subId);
    }
  };

  const switchMonth = (nextIndex) => {
    const target = MONTHS[nextIndex];
    setMonthIndex(nextIndex);
    setSelectedId(target.items[0]?.id ?? null);
    if (listRef.current) listRef.current.scrollTop = 0;
  };

  return (
    <div
      data-recipe-demo="spiral-subscription-calendar"
      className="ssc-stage"
      onPointerDownCapture={() => onInteract?.()}
    >
      <div className="ssc-phone">
        <header className="ssc-topbar">
          <span className="ssc-topbar__ghost" aria-hidden="true">
            <CaretLeft size={16} />
          </span>
          <strong>Subscriptions</strong>
          <span className="ssc-topbar__ghost" aria-hidden="true">
            <Info size={16} />
          </span>
        </header>

        <div className="ssc-hero">
          <strong className="ssc-num">${totalAmount}</strong>
          <span>{month.dueText}</span>
        </div>

        {/* 螺旋线圈台历卡片 */}
        <section className="ssc-calendar-wrap" aria-label={`${month.label} 订阅日历`}>
          <div className="ssc-rings" aria-hidden="true">
            {Array.from({ length: 11 }).map((_, idx) => (
              <span key={idx} className="ssc-ring">
                <i />
              </span>
            ))}
          </div>

          <div className="ssc-calendar">
            <div className="ssc-calendar__head">
              <strong>{month.label}</strong>
              <div className="ssc-calendar__nav">
                <button
                  type="button"
                  aria-label="上一月"
                  disabled={monthIndex === 0}
                  onClick={() => switchMonth(0)}
                >
                  <CaretLeft size={14} weight="bold" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="下一月"
                  disabled={monthIndex === MONTHS.length - 1}
                  onClick={() => switchMonth(1)}
                >
                  <CaretRight size={14} weight="bold" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="ssc-weekdays" aria-hidden="true">
              {WEEKDAYS.map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>

            <div className="ssc-days">
              {month.leadingDays.map((day) => (
                <span key={`prev-${day}`} className="ssc-day ssc-day--muted ssc-num">
                  {day}
                </span>
              ))}
              {Array.from({ length: month.daysInMonth }, (_, idx) => idx + 1).map((day) => {
                const sub = itemByDay.get(day);
                if (!sub) {
                  return (
                    <span key={day} className="ssc-day ssc-num">
                      {day}
                    </span>
                  );
                }
                const active = selectedId === sub.id;
                return (
                  <button
                    key={day}
                    type="button"
                    className={`ssc-day ssc-day--sub ${active ? "is-active" : ""}`}
                    onClick={() => selectAndScroll(sub.id)}
                    aria-label={`${day} 日 ${sub.name} $${sub.price.toFixed(2)}`}
                    aria-pressed={active}
                  >
                    <span className="ssc-app-tile" style={{ background: sub.bg, color: sub.fg }}>
                      {sub.mark}
                    </span>
                    <em className="ssc-day-sub ssc-num">{day}</em>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 下方带上下渐隐遮罩的待扣款列表 */}
        <section className="ssc-upcoming" aria-label="待扣款订阅列表">
          <div className="ssc-upcoming__head">
            <h4>Upcoming</h4>
            <button
              type="button"
              className="ssc-sort-pill"
              onClick={() => setSortBy((value) => (value === "date" ? "price" : "date"))}
            >
              {sortBy === "date" ? "By date ⌄" : "By price ⌄"}
            </button>
          </div>

          <div className="ssc-list" ref={listRef} onScroll={handleListScroll}>
            {sortedItems.map((item) => {
              const active = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-sub-id={item.id}
                  className={`ssc-row ${active ? "is-active" : ""}`}
                  onClick={() => setSelectedId(item.id)}
                >
                  <span className="ssc-row__icon" style={{ background: item.bg, color: item.fg }}>
                    {item.mark}
                  </span>
                  <span className="ssc-row__text">
                    <strong>{item.name}</strong>
                    <small>{item.dateLabel}</small>
                  </span>
                  <strong className="ssc-row__price ssc-num">${item.price.toFixed(2)}</strong>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
