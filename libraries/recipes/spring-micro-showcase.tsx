"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Spring Micro-interactions Showcase – four tactile cards driven by spring overshoot,
 * staggered card-wallet fan-out, hold-to-claim tension progress, and a 60fps damped
 * harmonic pendulum price tag, in a single self-contained file (zero external dependencies).
 *
 * Inspired by Damini Maurya (@UxDamini_):
 * https://x.com/UxDamini_/status/2135281498672832800
 */

export type SpringMicroShowcaseProps = {
  /** Gentle automatic demo pulse for silent gallery thumbnails */
  autoDemo?: boolean;
  className?: string;
};

type WalletCardItem = {
  id: string;
  currency: string;
  amount: string;
  masked: string;
  bg: string;
};

const WALLET_CARDS: WalletCardItem[] = [
  { id: "eur", currency: "Euro", amount: "€2,900", masked: "€••••", bg: "linear-gradient(135deg, #2563eb, #1d4ed8)" },
  { id: "usd", currency: "US Dollar", amount: "$4,200", masked: "$••••", bg: "linear-gradient(135deg, #10b981, #059669)" },
  { id: "jpy", currency: "Japanese Yen", amount: "¥186,000", masked: "¥••••••", bg: "linear-gradient(135deg, #f59e0b, #d97706)" },
];

const BARCODE_WIDTHS = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1, 2];

export function SpringMicroShowcase({
  autoDemo = false,
  className,
}: SpringMicroShowcaseProps) {
  // 1. Receipt ticket copy state
  const [copiedTicket, setCopiedTicket] = useState(false);

  // 2. Multi-currency leather wallet state
  const [hideBalance, setHideBalance] = useState(false);
  const [walletExpanded, setWalletExpanded] = useState(false);
  const [activeCard, setActiveCard] = useState<string>("usd");

  // 3. Hold-to-claim dark prize card state
  const [holdProgress, setHoldProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const holdRafRef = useRef(0);

  // 4. Real rAF damped harmonic pendulum tag state
  const tagArmRef = useRef<HTMLDivElement>(null);
  const physicsRef = useRef({ theta: 0.24, omega: 0, running: false });
  const pendulumRafRef = useRef(0);
  const [subscribedTag, setSubscribedTag] = useState(false);

  // Trigger damped pendulum simulation
  const kickPendulum = (impulse: number) => {
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const state = physicsRef.current;
    state.omega = Math.max(-4.2, Math.min(4.2, state.omega + impulse));
    if (state.running) return;
    state.running = true;

    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      // Damped pendulum ODE: theta'' = -(g/L) * sin(theta) - damping * omega
      const accel = -26 * Math.sin(state.theta) - 2.35 * state.omega;
      state.omega += accel * dt;
      state.theta += state.omega * dt;

      if (tagArmRef.current) {
        const deg = (state.theta * 180) / Math.PI;
        tagArmRef.current.style.transform = `rotate(${deg.toFixed(2)}deg)`;
      }

      if (Math.abs(state.theta) < 0.002 && Math.abs(state.omega) < 0.008) {
        state.theta = 0;
        state.omega = 0;
        state.running = false;
        if (tagArmRef.current) tagArmRef.current.style.transform = "rotate(0deg)";
        return;
      }
      pendulumRafRef.current = requestAnimationFrame(step);
    };
    pendulumRafRef.current = requestAnimationFrame(step);
  };

  // Gentle initial swing on mount + optional autoDemo loop
  useEffect(() => {
    kickPendulum(1.1);
    return () => {
      cancelAnimationFrame(pendulumRafRef.current);
      cancelAnimationFrame(holdRafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!autoDemo) return undefined;
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 1;
      setWalletExpanded(tick % 2 === 1);
      kickPendulum(tick % 2 === 0 ? 1.6 : -1.6);
    }, 2800);
    return () => window.clearInterval(id);
  }, [autoDemo]);

  // Long-press tension fill & spring release
  useEffect(() => {
    if (claimed) return undefined;
    cancelAnimationFrame(holdRafRef.current);
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setHoldProgress((prev) => {
        const next = holding ? Math.min(1, prev + dt * 1.25) : Math.max(0, prev - dt * 2.6);
        if (next >= 1) {
          setHolding(false);
          setClaimed(true);
          return 1;
        }
        if ((holding && next < 1) || (!holding && next > 0)) {
          holdRafRef.current = requestAnimationFrame(step);
        }
        return next;
      });
    };

    holdRafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(holdRafRef.current);
  }, [holding, claimed]);

  const handleCopyTicket = () => {
    navigator.clipboard?.writeText?.("0120034399434").catch(() => {});
    setCopiedTicket(true);
    window.setTimeout(() => setCopiedTicket(false), 1800);
  };

  return (
    <div className={["sms-board", className].filter(Boolean).join(" ")}>
      <style href="ui-spring-micro-showcase" precedence="default">
        {css}
      </style>

      {/* Card 1: Perforated Payment Receipt with inline spring Copied pill */}
      <section className="sms-card sms-receipt" aria-label="Payment receipt micro-interaction">
        <div className="sms-receipt__top">
          <span className="sms-checkBadge" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.3">
              <path d="M5 10.5l3.3 3.3L15 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h4>Payment Successful!</h4>
          <p>Your payment is confirmed and receipt is ready.</p>
        </div>

        <div className="sms-perforation" aria-hidden="true">
          <i className="sms-notch sms-notch--l" />
          <span className="sms-dashes" />
          <i className="sms-notch sms-notch--r" />
        </div>

        <div className="sms-receipt__body">
          <div className="sms-ticketRow">
            <div>
              <small>TICKET NO.</small>
              <button
                type="button"
                className="sms-ticketBtn"
                onClick={handleCopyTicket}
                title="Click to copy ticket number"
              >
                <span className="sms-mono">0120034399434</span>
                <span className="sms-copiedPill" data-show={copiedTicket ? "" : undefined}>
                  Copied ✓
                </span>
              </button>
            </div>
            <div className="sms-paidCol">
              <small>Paid</small>
              <strong>$35.00</strong>
            </div>
          </div>

          <div className="sms-barcode" aria-hidden="true">
            <div className="sms-barcode__bars">
              {BARCODE_WIDTHS.map((w, idx) => (
                <span key={idx} style={{ width: `${w * 2}px` }} />
              ))}
            </div>
            <span className="sms-barcode__num">6 937281 273912</span>
          </div>
        </div>
      </section>

      {/* Card 2: Multi-Currency Stitched Leather Wallet with staggered spring fan-out */}
      <section className="sms-card sms-wallet" aria-label="Currency card wallet">
        <div className="sms-wallet__head">
          <div>
            <small>Available balance</small>
            <strong className="sms-balance" data-hidden={hideBalance ? "" : undefined}>
              {hideBalance ? "$8,420.50" : "$8,420.50"}
            </strong>
          </div>
          <button
            type="button"
            className="sms-pillBtn"
            aria-pressed={hideBalance}
            onClick={() => setHideBalance((v) => !v)}
          >
            {hideBalance ? "Show amount" : "Hide amount"}
          </button>
        </div>

        <div
          className="sms-pocketStage"
          data-expanded={walletExpanded ? "" : undefined}
        >
          <div className="sms-bankCards">
            {WALLET_CARDS.map((card, index) => {
              const isSelected = activeCard === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  className="sms-bankCard"
                  data-selected={isSelected ? "" : undefined}
                  style={{
                    background: card.bg,
                    "--card-idx": index,
                    zIndex: index + 1,
                  } as React.CSSProperties}
                  onClick={() => {
                    setActiveCard(card.id);
                    setWalletExpanded(true);
                  }}
                >
                  <span>{card.currency}</span>
                  <strong data-hidden={hideBalance ? "" : undefined}>
                    {hideBalance ? card.masked : card.amount}
                  </strong>
                </button>
              );
            })}
          </div>

          {/* Stitched dark leather wallet pocket front */}
          <div
            className="sms-leatherPocket"
            onClick={() => setWalletExpanded((v) => !v)}
            role="button"
            tabIndex={0}
            aria-expanded={walletExpanded}
            aria-label="Toggle wallet cards fan-out"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setWalletExpanded((v) => !v);
              }
            }}
          >
            <span className="sms-leatherStitch" aria-hidden="true" />
          </div>
        </div>

        <button
          type="button"
          className="sms-viewAll"
          onClick={() => setWalletExpanded((v) => !v)}
        >
          {walletExpanded ? "Collapse wallet ↑" : "View all cards →"}
        </button>
      </section>

      {/* Card 3: High-contrast Dark Prize Card with spring Hold-to-Claim */}
      <section
        className="sms-card sms-prize"
        data-holding={holding ? "" : undefined}
        data-claimed={claimed ? "" : undefined}
        aria-label="Hold to claim reward card"
      >
        <div className="sms-sparkles" aria-hidden="true">
          <i style={{ top: "14%", left: "20%" }} />
          <i style={{ top: "24%", right: "18%" }} />
          <i style={{ top: "44%", left: "14%" }} />
          <i style={{ top: "38%", right: "24%" }} />
        </div>

        <div className="sms-prize__hero">
          <strong>$100</strong>
          <span className="sms-wonRibbon">YOU WON</span>
        </div>

        <h4>{claimed ? "Reward Claimed!" : "Claim your prize!"}</h4>
        <p>
          {claimed
            ? "$100 bonus has been credited to your USD balance."
            : "Press and hold the button below to confirm with tactile tension."}
        </p>

        {claimed ? (
          <div className="sms-claimedRow">
            <span className="sms-claimedBadge">✓ $100 Added</span>
            <button
              type="button"
              className="sms-replayLink"
              onClick={() => {
                setClaimed(false);
                setHoldProgress(0);
              }}
            >
              Reset
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="sms-holdBtn"
            onPointerDown={() => setHolding(true)}
            onPointerUp={() => setHolding(false)}
            onPointerLeave={() => setHolding(false)}
            onPointerCancel={() => setHolding(false)}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") setHolding(true);
            }}
            onKeyUp={(e) => {
              if (e.key === " " || e.key === "Enter") setHolding(false);
            }}
          >
            <span
              className="sms-holdBtn__fill"
              style={{ transform: `scaleX(${holdProgress})` }}
              aria-hidden="true"
            />
            <span className="sms-holdBtn__label">
              {holdProgress > 0.04 ? `Holding… ${Math.round(holdProgress * 100)}%` : "Hold to claim"}
            </span>
          </button>
        )}
      </section>

      {/* Card 4: Damped Harmonic Pendulum Price Tag */}
      <section
        className="sms-card sms-pendulumCard"
        aria-label="Physics pendulum hanging tag"
        onPointerMove={(e) => {
          if (Math.abs(e.movementX) > 2) {
            kickPendulum(e.movementX * 0.035);
          }
        }}
      >
        <div className="sms-pendulumHint">
          <span>Damped Pendulum</span>
          <button type="button" onClick={() => kickPendulum(2.1)}>
            Flick tag ↻
          </button>
        </div>

        <div className="sms-pendulumRig">
          <span className="sms-brassPin" aria-hidden="true" />
          <div ref={tagArmRef} className="sms-pendulumArm">
            <span className="sms-goldChain" aria-hidden="true" />
            <div
              className="sms-hangTag"
              onClick={() => kickPendulum(physicsRef.current.theta >= 0 ? -2.0 : 2.0)}
            >
              <span className="sms-hangTag__hole" aria-hidden="true" />
              <small>PRO CREATIVE STUDIO</small>
              <div className="sms-hangTag__price">
                <strong>$19</strong>
                <span>/ month</span>
              </div>
              <button
                type="button"
                className="sms-hangTag__cta"
                data-active={subscribedTag ? "" : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  setSubscribedTag((v) => !v);
                  kickPendulum(1.5);
                }}
              >
                {subscribedTag ? "Active Plan ✓" : "Re-subscribe"}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const css = /* css */ `
.sms-board {
  --sms-tray: #efede8;
  --sms-card: #ffffff;
  --sms-ink: #15161a;
  --sms-muted: #717580;
  --sms-pill: #f2f3f5;
  --sms-border: rgba(20, 21, 26, 0.06);
  width: 640px;
  max-width: 100%;
  border-radius: 26px;
  background: var(--sms-tray);
  padding: 16px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--sms-ink);
  -webkit-font-smoothing: antialiased;
  user-select: none;
}

:where(.dark, [data-theme="dark"]) .sms-board {
  --sms-tray: #15171d;
  --sms-card: #1f222b;
  --sms-ink: #f3f5f8;
  --sms-muted: #989fab;
  --sms-pill: #2a2e3a;
  --sms-border: rgba(255, 255, 255, 0.08);
}

.sms-board *,
.sms-board *::before,
.sms-board *::after {
  box-sizing: border-box;
}

.sms-card {
  position: relative;
  border-radius: 20px;
  background: var(--sms-card);
  box-shadow:
    0 8px 22px -10px rgba(15, 23, 42, 0.08),
    inset 0 0 0 1px var(--sms-border);
  padding: 16px;
  overflow: hidden;
}

/* 1. Receipt card */
.sms-receipt {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}
.sms-receipt__top {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 4px;
}
.sms-checkBadge {
  width: 32px;
  height: 32px;
  border-radius: 999px;
  background: rgba(34, 197, 94, 0.14);
  color: #16a34a;
  display: grid;
  place-items: center;
  margin-bottom: 2px;
}
.sms-receipt h4,
.sms-prize h4 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.015em;
}
.sms-receipt p {
  margin: 0;
  font-size: 11.5px;
  color: var(--sms-muted);
}

.sms-perforation {
  position: relative;
  display: flex;
  align-items: center;
  margin: 2px -16px;
}
.sms-notch {
  width: 14px;
  height: 14px;
  border-radius: 999px;
  background: var(--sms-tray);
  flex: none;
}
.sms-notch--l { margin-left: -7px; }
.sms-notch--r { margin-right: -7px; }
.sms-dashes {
  flex: 1;
  border-top: 1.5px dashed var(--sms-border);
}

.sms-ticketRow {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
}
.sms-ticketRow small {
  display: block;
  font-size: 9.5px;
  font-weight: 650;
  letter-spacing: 0.04em;
  color: var(--sms-muted);
  margin-bottom: 2px;
}
.sms-ticketBtn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  padding: 2px 0;
  background: transparent;
  color: var(--sms-ink);
  cursor: pointer;
}
.sms-mono {
  font-size: 11.5px;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
}
.sms-copiedPill {
  padding: 2px 7px;
  border-radius: 999px;
  background: #15161a;
  color: #ffffff;
  font-size: 10px;
  font-weight: 700;
  opacity: 0;
  transform: scale(0.6) translateY(3px);
  transition:
    opacity 180ms ease,
    transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
  pointer-events: none;
}
:where(.dark, [data-theme="dark"]) .sms-copiedPill {
  background: #22c55e;
  color: #052e16;
}
.sms-copiedPill[data-show] {
  opacity: 1;
  transform: scale(1) translateY(0);
}
.sms-paidCol {
  text-align: right;
}
.sms-paidCol strong {
  font-size: 13px;
  font-weight: 750;
  font-variant-numeric: tabular-nums;
}

.sms-barcode {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.sms-barcode__bars {
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: 2px;
  height: 24px;
}
.sms-barcode__bars span {
  background: currentColor;
  opacity: 0.82;
  border-radius: 1px;
}
.sms-barcode__num {
  font-size: 9.5px;
  letter-spacing: 0.16em;
  color: var(--sms-muted);
  font-variant-numeric: tabular-nums;
}

/* 2. Leather card wallet */
.sms-wallet {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 10px;
}
.sms-wallet__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}
.sms-wallet__head small {
  display: block;
  font-size: 11px;
  color: var(--sms-muted);
}
.sms-balance {
  display: inline-block;
  font-size: 21px;
  font-weight: 800;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  transition: filter 240ms ease, opacity 240ms ease;
}
.sms-balance[data-hidden] {
  filter: blur(6px);
  opacity: 0.55;
}
.sms-pillBtn {
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  border: 0;
  background: var(--sms-pill);
  color: var(--sms-ink);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.sms-pocketStage {
  position: relative;
  height: 136px;
  margin-top: 4px;
  transition: height 360ms cubic-bezier(0.22, 1, 0.36, 1);
}
.sms-pocketStage[data-expanded] {
  height: 154px;
}
.sms-bankCards {
  position: absolute;
  inset: 0 6px 12px;
}
.sms-bankCard {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 68px;
  padding: 8px 12px;
  border: 0;
  border-radius: 13px;
  color: #ffffff;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  box-shadow:
    0 -2px 8px rgba(0, 0, 0, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
  transform: translateY(calc(var(--card-idx) * 23px));
  transition: transform 420ms cubic-bezier(0.34, 1.48, 0.64, 1), box-shadow 200ms ease;
}
.sms-pocketStage[data-expanded] .sms-bankCard {
  transform: translateY(calc(var(--card-idx) * 31px));
}
.sms-pocketStage[data-expanded] .sms-bankCard[data-selected] {
  transform: translateY(calc(var(--card-idx) * 31px - 5px));
  box-shadow:
    0 -4px 12px rgba(0, 0, 0, 0.2),
    inset 0 0 0 1.5px rgba(255, 255, 255, 0.65);
}
.sms-bankCard strong {
  font-variant-numeric: tabular-nums;
  transition: filter 200ms ease;
}
.sms-bankCard strong[data-hidden] {
  filter: blur(4px);
}

.sms-leatherPocket {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 54px;
  z-index: 4;
  border-radius: 12px 12px 16px 16px;
  background:
    radial-gradient(circle at 50% -14px, transparent 22px, #191b20 23px);
  box-shadow: 0 8px 18px -6px rgba(0, 0, 0, 0.35);
  cursor: pointer;
  overflow: hidden;
}
.sms-leatherStitch {
  position: absolute;
  inset: 7px;
  border-radius: 9px 9px 12px 12px;
  border: 1px dashed rgba(255, 255, 255, 0.18);
  pointer-events: none;
}

.sms-viewAll {
  align-self: center;
  border: 0;
  background: transparent;
  color: var(--sms-muted);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}
.sms-viewAll:hover {
  color: var(--sms-ink);
}

/* 3. Dark Hold-to-Claim Prize Card */
.sms-prize {
  background: #16181f;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
  gap: 8px;
  transition: transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.sms-prize[data-holding] {
  transform: scale(0.982);
}
.sms-prize p {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.45;
  color: #94a3b8;
  max-width: 230px;
}
.sms-sparkles i {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: #fbbf24;
  opacity: 0.65;
}
.sms-prize__hero {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  margin-top: 2px;
}
.sms-prize__hero strong {
  font-size: 34px;
  font-weight: 850;
  letter-spacing: -0.04em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.sms-wonRibbon {
  margin-top: -4px;
  padding: 2px 9px;
  border-radius: 999px;
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
  color: #18181b;
  font-size: 9.5px;
  font-weight: 800;
  letter-spacing: 0.06em;
  transform: rotate(-4deg);
}

.sms-holdBtn {
  position: relative;
  width: 100%;
  height: 38px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
  font-size: 12.5px;
  font-weight: 650;
  overflow: hidden;
  cursor: pointer;
  touch-action: none;
}
.sms-holdBtn__fill {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #2563eb, #22c55e);
  transform-origin: left center;
}
.sms-holdBtn__label {
  position: relative;
  z-index: 1;
}

.sms-claimedRow {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 38px;
}
.sms-claimedBadge {
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(34, 197, 94, 0.18);
  color: #4ade80;
  font-size: 12.5px;
  font-weight: 700;
  animation: sms-pop 340ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
.sms-replayLink {
  border: 0;
  background: transparent;
  color: #94a3b8;
  font-size: 11.5px;
  text-decoration: underline;
  cursor: pointer;
}

@keyframes sms-pop {
  from { opacity: 0; transform: scale(0.75); }
  to { opacity: 1; transform: scale(1); }
}

/* 4. Damped Pendulum Hanging Price Tag */
.sms-pendulumCard {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  min-height: 204px;
}
.sms-pendulumHint {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--sms-muted);
}
.sms-pendulumHint button {
  border: 0;
  border-radius: 999px;
  padding: 3px 9px;
  background: var(--sms-pill);
  color: var(--sms-ink);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.sms-pendulumRig {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 2px;
}
.sms-brassPin {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: radial-gradient(circle at 35% 35%, #fde68a, #b45309);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  z-index: 2;
}
.sms-pendulumArm {
  display: flex;
  flex-direction: column;
  align-items: center;
  transform-origin: top center;
  will-change: transform;
}
.sms-goldChain {
  width: 1.5px;
  height: 22px;
  background: repeating-linear-gradient(
    180deg,
    #d97706 0px,
    #fbbf24 3px,
    transparent 3px,
    transparent 5px
  );
}
.sms-hangTag {
  width: 176px;
  padding: 12px 14px 13px;
  border-radius: 16px;
  background: #181920;
  color: #f8fafc;
  box-shadow:
    0 14px 28px -10px rgba(15, 23, 42, 0.42),
    inset 0 0 0 1px rgba(255, 255, 255, 0.1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  cursor: grab;
}
.sms-hangTag__hole {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #272a35;
  box-shadow: inset 0 0 0 1.5px #d97706;
  margin-bottom: 2px;
}
.sms-hangTag small {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #94a3b8;
}
.sms-hangTag__price {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
}
.sms-hangTag__price strong {
  font-size: 22px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.sms-hangTag__price span {
  font-size: 11px;
  color: #94a3b8;
}
.sms-hangTag__cta {
  margin-top: 3px;
  width: 100%;
  height: 28px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(90deg, #f59e0b, #fbbf24);
  color: #18181b;
  font-size: 11px;
  font-weight: 750;
  cursor: pointer;
}
.sms-hangTag__cta[data-active] {
  background: #22c55e;
  color: #052e16;
}

@media (max-width: 560px) {
  .sms-board {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sms-bankCard,
  .sms-copiedPill,
  .sms-prize {
    transition: none !important;
  }
}
`;
