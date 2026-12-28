"use client";

import { useEffect, useMemo, useState } from "react";

/*
 * Apple Minimalist Bento Widgets – four Scandinavian / iOS-inspired high-craft cards
 * (270° radial-tick thermostat, 3-stage live ramen delivery tracker, color-morphing
 * Nordic enamel kettle, and spring avatar split-bill calculator),
 * in a single self-contained file (zero external dependencies).
 *
 * Inspired by Harshit (@oiharshit):
 * https://x.com/oiharshit/status/2135232713632395650
 */

export type AppleBentoWidgetsProps = {
  /** Subtle ambient cycling for gallery thumbnail previews */
  autoDemo?: boolean;
  className?: string;
};

type KettleColor = {
  id: string;
  name: string;
  body: string;
  shade: string;
  highlight: string;
  swatch: string;
};

const KETTLE_COLORS: KettleColor[] = [
  { id: "butter", name: "Butter Yellow", body: "#f4dc68", shade: "#d9ba38", highlight: "#fef9c3", swatch: "#eab308" },
  { id: "cobalt", name: "Nordic Sky", body: "#6ba4f8", shade: "#3b7be0", highlight: "#dbeafe", swatch: "#60a5fa" },
  { id: "coral", name: "Terracotta", body: "#f26b5b", shade: "#d04636", highlight: "#fee2e2", swatch: "#ef4444" },
];

const DELIVERY_STAGES = [
  { status: "Preparing", eta: "16 min", filled: 1 },
  { status: "On the way", eta: "8 min", filled: 2 },
  { status: "Delivered", eta: "19:42", filled: 3 },
];

const FRIENDS = [
  { id: "f1", name: "Mia", bg: "#fef3c7", shirt: "#d97706", hair: "#451a03", skin: "#fde68a" },
  { id: "f2", name: "Leo", bg: "#dbeafe", shirt: "#2563eb", hair: "#1e293b", skin: "#fed7aa" },
  { id: "f3", name: "Noa", bg: "#ffe4e6", shirt: "#e11d48", hair: "#7c2d12", skin: "#fecdd3" },
  { id: "f4", name: "Kai", bg: "#dcfce7", shirt: "#059669", hair: "#0f172a", skin: "#fde68a" },
  { id: "f5", name: "Eli", bg: "#f3e8ff", shirt: "#7c3aed", hair: "#3b0764", skin: "#fed7aa" },
];

function MiniPortrait({
  hair,
  skin,
  shirt,
}: {
  hair: string;
  skin: string;
  shirt: string;
}) {
  return (
    <svg viewBox="0 0 32 32" width="100%" height="100%" aria-hidden="true">
      <path d="M6 31c1.5-5.8 5.2-8.5 10-8.5s8.5 2.7 10 8.5Z" fill={shirt} />
      <circle cx="16" cy="14.2" r="5.6" fill={skin} />
      <path
        d="M10.2 13.4c0-4 2.6-6.6 6-6.6 3.3 0 5.7 2.4 5.8 6.2-1.6-1.5-3.4-2.1-5.6-2.1-2.4 0-4.4.8-6.2 2.5Z"
        fill={hair}
      />
    </svg>
  );
}

const TOTAL_TICKS = 33;
const MIN_TEMP = 16;
const MAX_TEMP = 28;

export function AppleBentoWidgets({
  autoDemo = false,
  className,
}: AppleBentoWidgetsProps) {
  const [temp, setTemp] = useState(23);
  const [stageIdx, setStageIdx] = useState(1);
  const [kettleIdx, setKettleIdx] = useState(0);
  const [addedBag, setAddedBag] = useState(false);
  const [diners, setDiners] = useState(4);
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    if (!autoDemo) return undefined;
    const id = window.setInterval(() => {
      setKettleIdx((i) => (i + 1) % KETTLE_COLORS.length);
      setStageIdx((s) => (s + 1) % DELIVERY_STAGES.length);
      setTemp((t) => (t >= 25 ? 21 : t + 2));
    }, 2900);
    return () => window.clearInterval(id);
  }, [autoDemo]);

  const activeTicks = Math.round(((temp - MIN_TEMP) / (MAX_TEMP - MIN_TEMP)) * TOTAL_TICKS);
  const stage = DELIVERY_STAGES[stageIdx] ?? DELIVERY_STAGES[1];
  const kettle = KETTLE_COLORS[kettleIdx] ?? KETTLE_COLORS[0];
  const billTotal = 84.6;
  const splitEach = useMemo(() => (billTotal / diners).toFixed(2), [diners]);

  const ticks = useMemo(() => {
    return Array.from({ length: TOTAL_TICKS }, (_, index) => {
      // -135deg to +135deg radial sweep
      const angleDeg = -135 + (index / (TOTAL_TICKS - 1)) * 270;
      const rad = ((angleDeg - 90) * Math.PI) / 180;
      const rOuter = 54;
      const rInner = 45;
      const x1 = 64 + Math.cos(rad) * rInner;
      const y1 = 64 + Math.sin(rad) * rInner;
      const x2 = 64 + Math.cos(rad) * rOuter;
      const y2 = 64 + Math.sin(rad) * rOuter;
      const ratio = index / (TOTAL_TICKS - 1);
      const activeColor = ratio < 0.5 ? "#f59e0b" : "#ef4444";
      return { index, x1, y1, x2, y2, activeColor };
    });
  }, []);

  return (
    <div className={["abw-grid", className].filter(Boolean).join(" ")}>
      <style href="ui-apple-bento-widgets" precedence="default">
        {css}
      </style>

      {/* Widget 1: Radial Tick Living Room Thermostat */}
      <section className="abw-card abw-thermo" aria-label="Living room thermostat">
        <span className="abw-cardLabel">Living room</span>

        <div className="abw-dialWrap">
          <svg viewBox="0 0 128 118" className="abw-dialSvg">
            {ticks.map((tick) => {
              const lit = tick.index <= activeTicks;
              return (
                <line
                  key={tick.index}
                  x1={tick.x1}
                  y1={tick.y1}
                  x2={tick.x2}
                  y2={tick.y2}
                  stroke={lit ? tick.activeColor : "var(--abw-tick-off)"}
                  strokeWidth={lit ? "2.2" : "1.8"}
                  strokeLinecap="round"
                  className="abw-tick"
                  onClick={() => {
                    const next = Math.round(
                      MIN_TEMP + (tick.index / (TOTAL_TICKS - 1)) * (MAX_TEMP - MIN_TEMP),
                    );
                    setTemp(next);
                  }}
                />
              );
            })}
          </svg>
          <strong className="abw-tempValue">{temp}°</strong>
        </div>

        <div className="abw-thermoFoot">
          <button
            type="button"
            className="abw-roundStep"
            aria-label="Decrease temperature"
            onClick={() => setTemp((t) => Math.max(MIN_TEMP, t - 1))}
          >
            −
          </button>
          <span className="abw-thermoMode">
            {temp >= 23 ? "Heating" : temp <= 19 ? "Eco Cool" : "Balanced"}
          </span>
          <button
            type="button"
            className="abw-roundStep"
            aria-label="Increase temperature"
            onClick={() => setTemp((t) => Math.min(MAX_TEMP, t + 1))}
          >
            +
          </button>
        </div>
      </section>

      {/* Widget 2: 3-Segment Live Delivery Progress Card */}
      <section className="abw-card abw-delivery" aria-label="Order delivery status">
        <div
          className="abw-delivery__top"
          role="button"
          tabIndex={0}
          aria-label="Advance order status"
          onClick={() => setStageIdx((s) => (s + 1) % DELIVERY_STAGES.length)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setStageIdx((s) => (s + 1) % DELIVERY_STAGES.length);
            }
          }}
        >
          <div className="abw-delivery__brand">
            <span className="abw-ramenBadge" aria-hidden="true">
              <svg viewBox="0 0 28 28" width="22" height="22" fill="none">
                <path d="M6 13.5h16c-.5 5.2-3.7 8-8 8s-7.5-2.8-8-8Z" fill="#ea580c" />
                <ellipse cx="14" cy="13.5" rx="8" ry="2.6" fill="#fde68a" stroke="#d97706" strokeWidth="1" />
                <circle cx="11.5" cy="13.4" r="1.4" fill="#ffffff" />
                <circle cx="11.5" cy="13.4" r="0.7" fill="#f59e0b" />
                <path d="M15 7.5l6.5-2M14.5 9.8l7-1.2" stroke="#78350f" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <strong>{stage.status}</strong>
              <small>Kogane Ramen</small>
            </div>
          </div>
          <span className="abw-eta">{stage.eta}</span>
        </div>

        {/* 3-segment Apple green progress bar */}
        <div className="abw-segments" aria-hidden="true">
          {[1, 2, 3].map((seg) => (
            <span key={seg} className="abw-segTrack">
              <i
                className="abw-segFill"
                style={{ transform: `scaleX(${stage.filled >= seg ? 1 : 0})` }}
              />
            </span>
          ))}
        </div>

        <div className="abw-courier">
          <div className="abw-courier__who">
            <span className="abw-courierAvatar" aria-hidden="true">
              <MiniPortrait hair="#1e293b" skin="#fdba74" shirt="#ea580c" />
            </span>
            <div>
              <strong>Dario</strong>
              <small>Your courier · Tap status to advance</small>
            </div>
          </div>
          <div className="abw-courier__actions">
            <button
              type="button"
              className="abw-roundStep"
              aria-label="Advance delivery step"
              onClick={() => setStageIdx((s) => (s + 1) % DELIVERY_STAGES.length)}
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* Widget 3: Nordic Enamel Kettle Color-Swatch Product Card */}
      <section className="abw-card abw-kettle" aria-label="Enamel kettle product card">
        <div className="abw-kettleStage">
          <svg viewBox="0 0 160 116" className="abw-kettleSvg" aria-hidden="true">
            {/* Soft contact shadow */}
            <ellipse cx="78" cy="104" rx="44" ry="6" fill="rgba(15, 23, 42, 0.08)" />
            {/* Overhead handle */}
            <path
              d="M48 48 C48 18, 108 18, 108 48"
              fill="none"
              stroke="var(--abw-kettle-handle)"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            {/* Curved pouring spout */}
            <path
              d="M108 74 C122 72, 128 54, 136 48 L140 53 C132 62, 126 84, 108 88 Z"
              fill={kettle.shade}
              style={{ transition: "fill 280ms ease" }}
            />
            {/* Main rounded enamel body */}
            <path
              d="M44 52 C42 46, 114 46, 112 52 L118 88 C119 96, 111 101, 78 101 C45 101, 37 96, 38 88 Z"
              fill={kettle.body}
              style={{ transition: "fill 280ms ease" }}
            />
            {/* Studio specular highlight */}
            <path
              d="M52 58 C50 72, 49 84, 51 92"
              fill="none"
              stroke={kettle.highlight}
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.72"
              style={{ transition: "stroke 280ms ease" }}
            />
            {/* Lid & beechwood knob */}
            <ellipse cx="78" cy="48" rx="26" ry="4.5" fill={kettle.shade} style={{ transition: "fill 280ms ease" }} />
            <circle cx="78" cy="41" r="5" fill="#475569" />
          </svg>
        </div>

        <div className="abw-kettleMeta">
          <strong>Enamel kettle</strong>
          <span>$84 · {kettle.name}</span>
        </div>

        <div className="abw-kettleFoot">
          <div className="abw-swatches" role="radiogroup" aria-label="Kettle color">
            {KETTLE_COLORS.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={kettleIdx === idx}
                aria-label={c.name}
                className="abw-swatch"
                data-active={kettleIdx === idx ? "" : undefined}
                style={{ backgroundColor: c.swatch }}
                onClick={() => {
                  setKettleIdx(idx);
                  setAddedBag(false);
                }}
              />
            ))}
          </div>

          <button
            type="button"
            className="abw-bagBtn"
            data-added={addedBag ? "" : undefined}
            aria-label={addedBag ? "Added to bag" : "Add enamel kettle to bag"}
            onClick={() => setAddedBag((v) => !v)}
          >
            {addedBag ? "✓" : "+"}
          </button>
        </div>
      </section>

      {/* Widget 4: Split-Bill Dinner Card with Spring Avatar Stack */}
      <section className="abw-card abw-split" aria-label="Split dinner bill">
        <div className="abw-splitHead">
          <div>
            <strong className="abw-billAmount">${billTotal.toFixed(2)}</strong>
            <small>Dinner at Nilo</small>
          </div>
          <div className="abw-dinerControls" aria-label="Adjust number of people">
            <button
              type="button"
              className="abw-roundStep"
              aria-label="Remove person"
              disabled={diners <= 2}
              onClick={() => {
                setDiners((d) => Math.max(2, d - 1));
                setRequested(false);
              }}
            >
              −
            </button>
            <span>{diners}</span>
            <button
              type="button"
              className="abw-roundStep"
              aria-label="Add person"
              disabled={diners >= FRIENDS.length}
              onClick={() => {
                setDiners((d) => Math.min(FRIENDS.length, d + 1));
                setRequested(false);
              }}
            >
              +
            </button>
          </div>
        </div>

        <div className="abw-avatars" aria-label={`${diners} friends splitting the bill`}>
          {FRIENDS.slice(0, diners).map((friend) => (
            <span
              key={friend.id}
              className="abw-avatar"
              style={{ backgroundColor: friend.bg }}
              title={friend.name}
            >
              <MiniPortrait hair={friend.hair} skin={friend.skin} shirt={friend.shirt} />
            </span>
          ))}
        </div>

        <button
          type="button"
          className="abw-blackCta"
          data-done={requested ? "" : undefined}
          onClick={() => setRequested((v) => !v)}
        >
          {requested ? `Requested from ${diners} friends ✓` : `Request $${splitEach} each`}
        </button>
      </section>
    </div>
  );
}

const css = /* css */ `
.abw-grid {
  --abw-tray: #f2f3f6;
  --abw-card: #ffffff;
  --abw-inset: #f6f7f9;
  --abw-ink: #141519;
  --abw-muted: #868c98;
  --abw-tick-off: #e4e6ec;
  --abw-cta-bg: #141519;
  --abw-cta-ink: #ffffff;
  --abw-kettle-handle: #334155;
  --abw-border: rgba(15, 23, 42, 0.055);
  width: 640px;
  max-width: 100%;
  border-radius: 28px;
  background: var(--abw-tray);
  padding: 16px;
  display: grid;
  grid-template-columns: 0.88fr 1.12fr;
  gap: 14px;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--abw-ink);
  -webkit-font-smoothing: antialiased;
  user-select: none;
}

:where(.dark, [data-theme="dark"]) .abw-grid {
  --abw-tray: #14161c;
  --abw-card: #1e212a;
  --abw-inset: #272b36;
  --abw-ink: #f4f5f8;
  --abw-muted: #949ba8;
  --abw-tick-off: #343947;
  --abw-cta-bg: #f4f5f8;
  --abw-cta-ink: #141519;
  --abw-kettle-handle: #cbd5e1;
  --abw-border: rgba(255, 255, 255, 0.08);
}

.abw-grid *,
.abw-grid *::before,
.abw-grid *::after {
  box-sizing: border-box;
}

.abw-card {
  border-radius: 24px;
  background: var(--abw-card);
  box-shadow:
    0 8px 24px -12px rgba(15, 23, 42, 0.07),
    inset 0 0 0 1px var(--abw-border);
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

/* 1. Radial Tick Thermostat */
.abw-thermo {
  align-items: center;
  gap: 6px;
}
.abw-cardLabel {
  font-size: 12px;
  font-weight: 600;
  color: var(--abw-ink);
}

.abw-dialWrap {
  position: relative;
  width: 132px;
  height: 118px;
  display: grid;
  place-items: center;
}
.abw-dialSvg {
  width: 100%;
  height: 100%;
  overflow: visible;
}
.abw-tick {
  cursor: pointer;
  transition: stroke 180ms ease;
}
.abw-tempValue {
  position: absolute;
  font-size: 31px;
  font-weight: 750;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
  margin-top: 4px;
}

.abw-thermoFoot {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.abw-thermoMode {
  font-size: 11.5px;
  font-weight: 550;
  color: var(--abw-muted);
}

.abw-roundStep {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 0;
  background: var(--abw-inset);
  color: var(--abw-ink);
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform 140ms ease, opacity 140ms ease;
}
.abw-roundStep:active:not(:disabled) {
  transform: scale(0.92);
}
.abw-roundStep:disabled {
  opacity: 0.38;
  cursor: default;
}

/* 2. 3-Stage Delivery Card */
.abw-delivery {
  gap: 14px;
}
.abw-delivery__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
}
.abw-delivery__brand {
  display: flex;
  align-items: center;
  gap: 10px;
}
.abw-ramenBadge {
  width: 36px;
  height: 36px;
  border-radius: 999px;
  background: var(--abw-inset);
  display: grid;
  place-items: center;
  font-size: 18px;
}
.abw-delivery__brand strong {
  display: block;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.015em;
}
.abw-delivery__brand small {
  display: block;
  font-size: 11.5px;
  color: var(--abw-muted);
}
.abw-eta {
  font-size: 17px;
  font-weight: 750;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.abw-segments {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.abw-segTrack {
  height: 5px;
  border-radius: 999px;
  background: var(--abw-inset);
  overflow: hidden;
  display: block;
}
.abw-segFill {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 999px;
  background: #34c759;
  transform-origin: left center;
  transition: transform 360ms cubic-bezier(0.22, 1, 0.36, 1);
}

.abw-courier {
  padding: 9px 11px;
  border-radius: 16px;
  background: var(--abw-inset);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.abw-courier__who {
  display: flex;
  align-items: center;
  gap: 9px;
}
.abw-courierAvatar {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  background: #ffedd5;
  overflow: hidden;
  display: grid;
  place-items: center;
}
.abw-courier__who strong {
  display: block;
  font-size: 12.5px;
  font-weight: 650;
}
.abw-courier__who small {
  display: block;
  font-size: 10.5px;
  color: var(--abw-muted);
}

/* 3. Enamel Kettle Card */
.abw-kettle {
  gap: 8px;
}
.abw-kettleStage {
  height: 98px;
  display: grid;
  place-items: center;
}
.abw-kettleSvg {
  width: 142px;
  height: 102px;
}
.abw-kettleMeta {
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.abw-kettleMeta strong {
  font-size: 13.5px;
  font-weight: 700;
}
.abw-kettleMeta span {
  font-size: 11.5px;
  color: var(--abw-muted);
  font-variant-numeric: tabular-nums;
}
.abw-kettleFoot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 2px;
}
.abw-swatches {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.abw-swatch {
  width: 18px;
  height: 18px;
  border-radius: 999px;
  border: 0;
  padding: 0;
  cursor: pointer;
  transition: transform 200ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 180ms ease;
}
.abw-swatch[data-active] {
  transform: scale(1.12);
  box-shadow:
    0 0 0 2px var(--abw-card),
    0 0 0 3.5px var(--abw-ink);
}

.abw-bagBtn {
  width: 30px;
  height: 30px;
  border-radius: 999px;
  border: 0;
  background: var(--abw-cta-bg);
  color: var(--abw-cta-ink);
  font-size: 16px;
  font-weight: 650;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1), background-color 180ms ease;
}
.abw-bagBtn[data-added] {
  background: #34c759;
  color: #ffffff;
  font-size: 13px;
}

/* 4. Split-Bill Friends Card */
.abw-split {
  gap: 14px;
}
.abw-splitHead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.abw-billAmount {
  display: block;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.abw-splitHead small {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--abw-muted);
}

.abw-dinerControls {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.abw-avatars {
  display: flex;
  align-items: center;
  padding-left: 6px;
}
.abw-avatar {
  width: 34px;
  height: 34px;
  margin-left: -6px;
  border-radius: 999px;
  box-shadow: 0 0 0 2.5px var(--abw-card);
  overflow: hidden;
  display: grid;
  place-items: center;
  animation: abw-avatar-pop 320ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

@keyframes abw-avatar-pop {
  from {
    opacity: 0;
    transform: scale(0.5) translateX(-8px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateX(0);
  }
}

.abw-blackCta {
  width: 100%;
  height: 38px;
  border: 0;
  border-radius: 999px;
  background: var(--abw-cta-bg);
  color: var(--abw-cta-ink);
  font-size: 12.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: transform 160ms ease, background-color 180ms ease, color 180ms ease;
}
.abw-blackCta:active {
  transform: scale(0.98);
}
.abw-blackCta[data-done] {
  background: #34c759;
  color: #ffffff;
}

@media (max-width: 560px) {
  .abw-grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .abw-segFill,
  .abw-swatch,
  .abw-bagBtn {
    transition: none !important;
  }
  .abw-avatar {
    animation: none !important;
  }
}
`;
