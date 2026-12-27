import { useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, EyeSlash, Lightning, Sparkle } from "@phosphor-icons/react";
import "./demo.css";

const WALLET_CARDS = [
  { id: "eur", label: "Euro", amount: "€2,180", accent: "#2563eb", subtle: "#60a5fa" },
  { id: "usd", label: "US Dollar", amount: "$4,320", accent: "#16a34a", subtle: "#4ade80" },
  { id: "gbp", label: "Pound", amount: "£1,140", accent: "#ea580c", subtle: "#fb923c" },
  { id: "blk", label: "Reserve", amount: "•• 4812", accent: "#26272b", subtle: "#a1a1aa" }
];

const FITNESS_DATA = {
  today: { kcal: "318", unit: "kcal", bars: [34, 52, 68, 44, 86, 62, 48] },
  week: { kcal: "2,600", unit: "kcal", bars: [64, 82, 58, 92, 74, 88, 96] }
};

export default function SpringMicroInteractionsDemo({ autoPlay = false, onInteract } = {}) {
  const [balanceHidden, setBalanceHidden] = useState(false);
  const [cardsExpanded, setCardsExpanded] = useState(false);
  const [activeCardId, setActiveCardId] = useState("eur");

  const [copiedTicket, setCopiedTicket] = useState(false);

  const [holdProgress, setHoldProgress] = useState(0);
  const [claimed, setClaimed] = useState(false);
  const holdFrameRef = useRef(null);
  const holdStartRef = useRef(null);

  const [tagAngle, setTagAngle] = useState(0);
  const pendulumRef = useRef({ angle: 0, velocity: 0, raf: null, lastTime: 0 });

  const [period, setPeriod] = useState("today");
  const [smartSaver, setSmartSaver] = useState(false);
  const autoStepRef = useRef(0);

  useEffect(() => {
    if (!copiedTicket) return undefined;
    const timer = window.setTimeout(() => setCopiedTicket(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedTicket]);

  useEffect(() => {
    return () => {
      if (holdFrameRef.current) cancelAnimationFrame(holdFrameRef.current);
      if (pendulumRef.current.raf) cancelAnimationFrame(pendulumRef.current.raf);
    };
  }, []);

  const kickPendulum = (impulse) => {
    const state = pendulumRef.current;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) {
      setTagAngle(impulse > 0 ? 4 : -4);
      window.setTimeout(() => setTagAngle(0), 220);
      return;
    }
    state.velocity = Math.max(-240, Math.min(240, state.velocity + impulse));
    if (state.raf) return;
    state.lastTime = performance.now();

    const step = (now) => {
      const dt = Math.min(0.032, (now - state.lastTime) / 1000);
      state.lastTime = now;
      const stiffness = 36;
      const damping = 3.1;
      const acceleration = -stiffness * state.angle - damping * state.velocity;
      state.velocity += acceleration * dt;
      state.angle += state.velocity * dt;
      setTagAngle(Number(state.angle.toFixed(2)));

      if (Math.abs(state.angle) < 0.08 && Math.abs(state.velocity) < 0.35) {
        state.angle = 0;
        state.velocity = 0;
        state.raf = null;
        setTagAngle(0);
        return;
      }
      state.raf = requestAnimationFrame(step);
    };

    state.raf = requestAnimationFrame(step);
  };

  useEffect(() => {
    if (!autoPlay) return undefined;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return undefined;

    const timer = window.setInterval(() => {
      const step = autoStepRef.current % 6;
      autoStepRef.current += 1;
      if (step === 0) {
        setCardsExpanded(true);
        setActiveCardId("usd");
      } else if (step === 1) {
        setBalanceHidden(true);
        setCopiedTicket(true);
      } else if (step === 2) {
        setCardsExpanded(false);
        setBalanceHidden(false);
        setActiveCardId("eur");
        kickPendulum(145);
      } else if (step === 3) {
        setPeriod("week");
      } else if (step === 4) {
        setSmartSaver(true);
        kickPendulum(-130);
      } else {
        setPeriod("today");
        setSmartSaver(false);
      }
    }, 1900);

    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const startHold = () => {
    if (claimed) return;
    if (holdFrameRef.current) cancelAnimationFrame(holdFrameRef.current);
    holdStartRef.current = performance.now();

    const tick = (now) => {
      const ratio = Math.min(1, (now - holdStartRef.current) / 720);
      setHoldProgress(ratio);
      if (ratio >= 1) {
        setClaimed(true);
        holdFrameRef.current = null;
        kickPendulum(155);
        return;
      }
      holdFrameRef.current = requestAnimationFrame(tick);
    };

    holdFrameRef.current = requestAnimationFrame(tick);
  };

  const cancelHold = () => {
    if (holdFrameRef.current) {
      cancelAnimationFrame(holdFrameRef.current);
      holdFrameRef.current = null;
    }
    if (!claimed) {
      setHoldProgress(0);
    }
  };

  const fitness = FITNESS_DATA[period];

  return (
    <div
      data-recipe-demo="spring-micro-interactions"
      className="smi-stage"
      onPointerDownCapture={() => onInteract?.()}
    >
      <div className="smi-grid">
        {/* 1. 皮质卡包叠层 + 隐藏余额 */}
        <section className="smi-card smi-wallet" aria-label="多币种皮质卡包交互">
          <div className="smi-wallet__top">
            <div>
              <span className="smi-eyebrow">Available balance</span>
              <strong className={`smi-amount ${balanceHidden ? "is-hidden" : ""}`}>
                {balanceHidden ? "$ ••••••" : "$8,420.50"}
              </strong>
            </div>
            <button
              type="button"
              className="smi-pill-btn"
              onClick={() => setBalanceHidden((value) => !value)}
              aria-pressed={balanceHidden}
            >
              {balanceHidden ? <Eye size={14} aria-hidden="true" /> : <EyeSlash size={14} aria-hidden="true" />}
              <span>{balanceHidden ? "Show amount" : "Hide amount"}</span>
            </button>
          </div>

          <div className={`smi-pocket ${cardsExpanded ? "is-expanded" : ""}`}>
            <div className="smi-stack">
              {WALLET_CARDS.map((card, index) => (
                <button
                  key={card.id}
                  type="button"
                  className={`smi-pass ${activeCardId === card.id ? "is-selected" : ""}`}
                  style={{
                    "--card-index": index,
                    "--card-bg": card.accent,
                    "--card-subtle": card.subtle
                  }}
                  onClick={() => setActiveCardId(card.id)}
                  aria-label={`选择 ${card.label} 卡片 ${card.amount}`}
                >
                  <span>{card.label}</span>
                  <strong>{balanceHidden ? "••••" : card.amount}</strong>
                </button>
              ))}
            </div>
            <div className="smi-leather" aria-hidden="true">
              <span className="smi-leather__notch" />
            </div>
          </div>

          <button
            type="button"
            className="smi-ghost-toggle"
            onClick={() => setCardsExpanded((value) => !value)}
            aria-expanded={cardsExpanded}
          >
            {cardsExpanded ? "Collapse cards" : "Expand cards"}
          </button>
        </section>

        {/* 2. 付款小票即时复制反馈 */}
        <section className="smi-card smi-receipt" aria-label="付款小票复制交互">
          <div className="smi-receipt__badge" aria-hidden="true">
            <Check size={16} weight="bold" />
          </div>
          <h4>Payment Successful</h4>
          <p className="smi-receipt__sub">Your ticket is confirmed and ready.</p>

          <div className="smi-receipt__row">
            <span>Ticket No.</span>
            <button
              type="button"
              className={`smi-copy-chip ${copiedTicket ? "is-copied" : ""}`}
              onClick={() => setCopiedTicket(true)}
            >
              {copiedTicket ? (
                <>
                  <Check size={13} weight="bold" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  <span>0120-8943</span>
                </>
              )}
            </button>
          </div>

          <div className="smi-receipt__row">
            <span>Total Paid</span>
            <strong className="smi-num">$35.00</strong>
          </div>

          <svg className="smi-barcode" viewBox="0 0 200 32" aria-hidden="true">
            {[4, 10, 14, 22, 28, 33, 42, 48, 56, 61, 70, 76, 84, 92, 98, 106, 114, 120, 129, 136, 144, 152, 159, 168, 175, 184, 192].map(
              (x, idx) => (
                <rect key={x} x={x} y="2" width={idx % 3 === 0 ? 4 : 2} height="28" rx="1" fill="#1f2937" />
              )
            )}
          </svg>
        </section>

        {/* 3. 长按领奖 + 阻尼单摆悬吊价签 */}
        <section className="smi-card smi-physics" aria-label="长按领奖与阻尼单摆价签交互">
          <div className={`smi-reward ${claimed ? "is-claimed" : ""}`}>
            <div className="smi-reward__head">
              <span className="smi-reward__pill">
                <Sparkle size={12} weight="fill" aria-hidden="true" />
                {claimed ? "REWARD CLAIMED" : "YOU WON"}
              </span>
              <strong className="smi-num">$100</strong>
            </div>

            <div className="smi-reward__actions">
              <button
                type="button"
                className="smi-hold-btn"
                onPointerDown={startHold}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onKeyDown={(event) => {
                  if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                    event.preventDefault();
                    startHold();
                  }
                }}
                onKeyUp={cancelHold}
              >
                <span className="smi-hold-btn__fill" style={{ transform: `scaleX(${claimed ? 1 : holdProgress})` }} />
                <span className="smi-hold-btn__label">
                  {claimed ? "✓ Claimed" : holdProgress > 0 ? "Keep holding…" : "Hold to claim"}
                </span>
              </button>
              {claimed && (
                <button
                  type="button"
                  className="smi-reset-mini"
                  onClick={() => {
                    setClaimed(false);
                    setHoldProgress(0);
                  }}
                >
                  重置
                </button>
              )}
            </div>
          </div>

          <div className="smi-pendulum-stage">
            <div className="smi-pendulum-pin" aria-hidden="true" />
            <button
              type="button"
              className="smi-hanging-tag"
              style={{ transform: `rotate(${tagAngle}deg)` }}
              onMouseEnter={() => kickPendulum(95)}
              onClick={() => kickPendulum(tagAngle >= 0 ? -175 : 175)}
              aria-label="拨动 Pro Creative Studio 悬吊价签体验物理回弹"
            >
              <span className="smi-hanging-tag__cord" aria-hidden="true" />
              <span className="smi-hanging-tag__body">
                <span className="smi-hanging-tag__hole" aria-hidden="true" />
                <small>Pro Creative Studio</small>
                <strong className="smi-num">$19</strong>
                <em>点击或拂过拨动</em>
              </span>
            </button>
          </div>
        </section>

        {/* 4. 共享滑块图表 + 节能曲线切换 */}
        <section className="smi-card smi-activity" aria-label="共享滑块运动与能耗曲线交互">
          <div className="smi-activity__head">
            <div>
              <span className="smi-eyebrow">Good morning, Mira</span>
              <strong className="smi-activity__kpi smi-num">
                {fitness.kcal} <small>{fitness.unit}</small>
              </strong>
            </div>

            <div className="smi-segment" role="group" aria-label="切换统计周期" data-active={period}>
              <span className="smi-segment__thumb" aria-hidden="true" />
              <button type="button" aria-pressed={period === "today"} onClick={() => setPeriod("today")}>
                Today
              </button>
              <button type="button" aria-pressed={period === "week"} onClick={() => setPeriod("week")}>
                Week
              </button>
            </div>
          </div>

          <div className="smi-bars" aria-hidden="true">
            {fitness.bars.map((height, idx) => (
              <span key={idx} className="smi-bars__col">
                <i style={{ height: `${height}%`, transitionDelay: `${idx * 28}ms` }} />
              </span>
            ))}
          </div>

          <div className={`smi-energy ${smartSaver ? "is-saver" : ""}`}>
            <div className="smi-energy__meta">
              <span>
                <Lightning size={14} weight="fill" aria-hidden="true" />
                Main House
              </span>
              <strong className="smi-num">{smartSaver ? "0.7 kW" : "1.2 kW"}</strong>
            </div>
            <svg viewBox="0 0 180 40" className="smi-energy__spark" aria-hidden="true">
              <path
                d={
                  smartSaver
                    ? "M 4 28 C 36 30, 62 24, 92 27 C 122 30, 146 21, 176 23"
                    : "M 4 26 C 34 12, 64 22, 92 10 C 120 18, 148 8, 176 15"
                }
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
            <div className="smi-energy__foot">
              <button
                type="button"
                className="smi-saver-toggle"
                aria-pressed={smartSaver}
                onClick={() => setSmartSaver((value) => !value)}
              >
                <span className="smi-saver-toggle__dot" aria-hidden="true" />
                <span>Smart Saver</span>
              </button>
              <span className="smi-energy__badge">{smartSaver ? "Save ~£23/mo" : "Peak rate"}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
