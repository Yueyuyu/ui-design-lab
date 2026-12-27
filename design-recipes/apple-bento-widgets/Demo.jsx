import { useEffect, useRef, useState } from "react";
import { Check, Minus, Pause, Play, Plus, Star } from "@phosphor-icons/react";
import "./demo.css";

const DELIVERY_STAGES = [
  { label: "Preparing", eta: "14 min", segments: 1 },
  { label: "On the way", eta: "8 min", segments: 2 },
  { label: "Delivered", eta: "19:42", segments: 3 }
];

const KETTLE_COLORS = [
  { id: "yellow", name: "奶油黄", fill: "#f4d35e", shade: "#e0b83a" },
  { id: "blue", name: "矢车菊蓝", fill: "#6ea8fe", shade: "#4785e6" },
  { id: "sage", name: "鼠尾草绿", fill: "#7cc49b", shade: "#53a174" }
];

const GUEST_POOL = [
  { initials: "NO", bg: "#fde68a", fg: "#78350f" },
  { initials: "LI", bg: "#bfdbfe", fg: "#1e3a8a" },
  { initials: "KA", bg: "#bbf7d0", fg: "#14532d" },
  { initials: "MA", bg: "#fbcfe8", fg: "#831843" },
  { initials: "SO", bg: "#ddd6fe", fg: "#4c1d95" },
  { initials: "DA", bg: "#fed7aa", fg: "#7c2d12" }
];

const WAVE_BARS = [28, 52, 74, 42, 88, 66, 36, 94, 62, 48, 82, 54, 70, 38, 86, 58, 44, 76, 34, 60];

export default function AppleBentoWidgetsDemo({ autoPlay = false, onInteract } = {}) {
  const [temp, setTemp] = useState(23);
  const [stageIndex, setStageIndex] = useState(1);
  const [rating, setRating] = useState(0);
  const [kettleColorId, setKettleColorId] = useState("yellow");
  const [cartCount, setCartCount] = useState(0);
  const [diners, setDiners] = useState(4);
  const [otpFilled, setOtpFilled] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(22);
  const autoStepRef = useRef(0);

  useEffect(() => {
    if (!autoPlay) return undefined;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) return undefined;

    const timer = window.setInterval(() => {
      const step = autoStepRef.current % 6;
      autoStepRef.current += 1;
      if (step === 0) {
        setTemp(21);
        setStageIndex(2);
      } else if (step === 1) {
        setRating(5);
        setKettleColorId("blue");
      } else if (step === 2) {
        setDiners(3);
        setOtpFilled(true);
      } else if (step === 3) {
        setKettleColorId("sage");
        setPlaying(true);
      } else if (step === 4) {
        setTemp(24);
        setDiners(5);
      } else {
        setTemp(23);
        setStageIndex(1);
        setRating(0);
        setKettleColorId("yellow");
        setDiners(4);
        setOtpFilled(false);
        setPlaying(false);
      }
    }, 1850);

    return () => window.clearInterval(timer);
  }, [autoPlay]);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => (value <= 1 ? 22 : value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [playing]);

  const stage = DELIVERY_STAGES[stageIndex];
  const kettle = KETTLE_COLORS.find((item) => item.id === kettleColorId) ?? KETTLE_COLORS[0];
  const activeTicks = Math.round(((temp - 16) / 14) * 20);
  const perPerson = (84.6 / diners).toFixed(2);

  return (
    <div
      data-recipe-demo="apple-bento-widgets"
      className="abw-stage"
      onPointerDownCapture={() => onInteract?.()}
    >
      <div className="abw-grid">
        {/* 1. 径向刻度恒温器 */}
        <article className="abw-card abw-thermo" aria-label="客厅恒温器小组件">
          <span className="abw-label">Living room</span>
          <div className="abw-dial">
            <svg viewBox="0 0 120 120" aria-hidden="true">
              {Array.from({ length: 24 }).map((_, index) => {
                const angle = -135 + index * (270 / 23);
                const active = index < activeTicks;
                return (
                  <line
                    key={index}
                    x1="60"
                    y1="10"
                    x2="60"
                    y2="19"
                    stroke={active ? "#f97316" : "#e4e6eb"}
                    strokeWidth="3"
                    strokeLinecap="round"
                    transform={`rotate(${angle} 60 60)`}
                  />
                );
              })}
            </svg>
            <div className="abw-dial__readout">
              <strong className="abw-num">{temp}°</strong>
              <small>{temp >= 22 ? "Heating" : "Eco mode"}</small>
            </div>
          </div>
          <div className="abw-thermo__controls">
            <button
              type="button"
              aria-label="降低温度"
              onClick={() => setTemp((value) => Math.max(17, value - 1))}
            >
              <Minus size={14} weight="bold" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="升高温度"
              onClick={() => setTemp((value) => Math.min(28, value + 1))}
            >
              <Plus size={14} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </article>

        {/* 2. 外卖三段进度卡 */}
        <article className="abw-card abw-delivery abw-span-2" aria-label="外卖配送进度小组件">
          <div className="abw-delivery__top">
            <div>
              <h4>{stage.label}</h4>
              <p>Kogane Ramen · Courier Dario</p>
            </div>
            <strong className="abw-num">{stage.eta}</strong>
          </div>
          <div className="abw-segments" aria-hidden="true">
            {[1, 2, 3].map((step) => (
              <span key={step} className={step <= stage.segments ? "is-filled" : ""} />
            ))}
          </div>
          <div className="abw-delivery__foot">
            <span>{stageIndex === 2 ? "已送达门口" : "实时轨迹同步中"}</span>
            <button
              type="button"
              className="abw-chip-action"
              onClick={() => setStageIndex((value) => (value + 1) % DELIVERY_STAGES.length)}
            >
              切换配送阶段
            </button>
          </div>
        </article>

        {/* 3. 五星评价卡 */}
        <article className="abw-card abw-rating" aria-label="五星评价小组件">
          <span className="abw-label">{rating > 0 ? `Thanks, Noa (${rating}/5)` : "How was your stay?"}</span>
          <div className="abw-stars" role="group" aria-label="评分星级">
            {[1, 2, 3, 4, 5].map((value) => {
              const filled = value <= rating;
              return (
                <button
                  key={value}
                  type="button"
                  className={`abw-star ${filled ? "is-filled" : ""}`}
                  style={{ transitionDelay: `${(value - 1) * 35}ms` }}
                  aria-label={`评 ${value} 星`}
                  aria-pressed={filled}
                  onClick={() => setRating((current) => (current === value ? 0 : value))}
                >
                  <Star size={20} weight={filled ? "fill" : "regular"} aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <small className="abw-hint">{rating > 0 ? "再次点击当前星级可重置" : "点选任意星星看错峰点亮"}</small>
        </article>

        {/* 4. 搪瓷水壶色点切换 */}
        <article className="abw-card abw-product" aria-label="搪瓷水壶配色切换小组件">
          <svg className="abw-kettle" viewBox="0 0 120 84" aria-hidden="true">
            <path d="M 35 34 C 35 12, 85 12, 85 34" fill="none" stroke="#27272a" strokeWidth="5" strokeLinecap="round" />
            <path d="M 85 44 L 106 31 L 102 52 Z" fill={kettle.shade} />
            <ellipse cx="60" cy="56" rx="30" ry="22" fill={kettle.fill} />
            <ellipse cx="52" cy="48" rx="10" ry="6" fill="rgba(255,255,255,0.34)" />
            <ellipse cx="60" cy="34" rx="14" ry="5" fill={kettle.shade} />
            <circle cx="60" cy="29" r="4" fill="#27272a" />
          </svg>
          <div className="abw-product__info">
            <div>
              <strong>Enamel kettle</strong>
              <small className="abw-num">$64 · {kettle.name}</small>
            </div>
            <button
              type="button"
              className="abw-black-icon"
              aria-label="加入购物袋"
              onClick={() => setCartCount((value) => value + 1)}
            >
              {cartCount > 0 ? <span className="abw-num">{cartCount}</span> : <Plus size={14} weight="bold" aria-hidden="true" />}
            </button>
          </div>
          <div className="abw-swatches" role="group" aria-label="选择水壶颜色">
            {KETTLE_COLORS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`abw-swatch ${item.id === kettleColorId ? "is-active" : ""}`}
                style={{ backgroundColor: item.fill }}
                aria-label={item.name}
                aria-pressed={item.id === kettleColorId}
                onClick={() => setKettleColorId(item.id)}
              />
            ))}
          </div>
        </article>

        {/* 5. AA 聚餐分账重算 */}
        <article className="abw-card abw-split" aria-label="AA 聚餐分账小组件">
          <div className="abw-split__head">
            <strong className="abw-num">$84.60</strong>
            <small>Dinner at Nilo</small>
          </div>
          <div className="abw-avatars">
            {GUEST_POOL.slice(0, diners).map((guest) => (
              <span key={guest.initials} style={{ background: guest.bg, color: guest.fg }}>
                {guest.initials}
              </span>
            ))}
            <button
              type="button"
              className="abw-avatar-btn"
              aria-label="增加分账人数"
              onClick={() => setDiners((value) => (value >= 6 ? 2 : value + 1))}
            >
              <Plus size={12} weight="bold" aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            className="abw-black-pill abw-num"
            onClick={() => setDiners((value) => (value >= 6 ? 2 : value + 1))}
          >
            Request ${perPerson} each
          </button>
        </article>

        {/* 6. 验证码填充 + 语音波形播放器 */}
        <article className="abw-card abw-bottom abw-span-3" aria-label="验证码与语音波形小组件">
          <div className="abw-otp">
            <div className="abw-otp__head">
              <span className="abw-label">{otpFilled ? "You're in" : "Enter the code"}</span>
              <button type="button" className="abw-chip-action" onClick={() => setOtpFilled((value) => !value)}>
                {otpFilled ? "清空重置" : "填入 4816"}
              </button>
            </div>
            <div className={`abw-otp__boxes ${otpFilled ? "is-verified" : ""}`}>
              {["4", "8", "1", "6"].map((digit, idx) => (
                <span key={idx} className="abw-num" style={{ transitionDelay: `${idx * 45}ms` }}>
                  {otpFilled ? digit : ""}
                </span>
              ))}
              {otpFilled && <Check size={16} weight="bold" className="abw-otp__check" aria-hidden="true" />}
            </div>
          </div>

          <div className="abw-voice">
            <button
              type="button"
              className="abw-black-icon"
              aria-label={playing ? "暂停语音波形" : "播放语音波形"}
              aria-pressed={playing}
              onClick={() => setPlaying((value) => !value)}
            >
              {playing ? <Pause size={14} weight="fill" aria-hidden="true" /> : <Play size={14} weight="fill" aria-hidden="true" />}
            </button>
            <div className={`abw-wave ${playing ? "is-playing" : ""}`} aria-hidden="true">
              {WAVE_BARS.map((height, idx) => (
                <i key={idx} style={{ height: `${height}%`, animationDelay: `${idx * 65}ms` }} />
              ))}
            </div>
            <span className="abw-voice__time abw-num">0:{String(secondsLeft).padStart(2, "0")}</span>
          </div>
        </article>
      </div>
    </div>
  );
}
