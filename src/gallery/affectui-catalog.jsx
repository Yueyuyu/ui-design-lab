import { useEffect, useState } from "react";
import { ThinkingLoader } from "../../libraries/affectui/components/thinking-loader.tsx";
import { ToolCallCard, ToolCallGroup } from "../../libraries/affectui/components/tool-call-card.tsx";
import { DecisionInbox } from "../../libraries/affectui/components/decision-inbox.tsx";
import { SmartRecommendation } from "../../libraries/affectui/components/smart-recommendation.tsx";
import { ProgressTracker } from "../../libraries/affectui/components/progress-tracker.tsx";
import { ChangeSummary } from "../../libraries/affectui/components/change-summary.tsx";
import { NotificationStack } from "../../libraries/affectui/components/notification-stack.tsx";
import { SegmentedControl } from "../../libraries/affectui/components/segmented-control.tsx";
import { Button } from "../../libraries/affectui/components/button.tsx";
import { OtpInput } from "../../libraries/affectui/components/otp-input.tsx";
import { Rating } from "../../libraries/affectui/components/rating.tsx";
import { ReactionBar } from "../../libraries/affectui/components/reaction-bar.tsx";
import { DatePicker } from "../../libraries/affectui/components/date-picker.tsx";
import { ColorPicker, ColorPickerPanel } from "../../libraries/affectui/components/color-picker.tsx";
import { TagInput } from "../../libraries/affectui/components/tag-input.tsx";
import { Switch } from "../../libraries/affectui/components/switch.tsx";
import { CodeBlock } from "../../libraries/affectui/components/code-block.tsx";

import { ModelOrbit } from "../../libraries/affectui/illustrations/model-orbit.tsx";
import { CoverFlow } from "../../libraries/affectui/illustrations/cover-flow.tsx";
import { LayerStack } from "../../libraries/affectui/illustrations/layer-stack.tsx";
import { IntegrationBeam } from "../../libraries/affectui/illustrations/integration-beam.tsx";
import { ModelWheel } from "../../libraries/affectui/illustrations/model-wheel.tsx";
import { EnrichmentOrbit } from "../../libraries/affectui/illustrations/enrichment-orbit.tsx";
import { GhostedChat } from "../../libraries/affectui/illustrations/ghosted-chat.tsx";

import { NumberTicker } from "../../libraries/affectui/motion/number-ticker.tsx";
import { TextReveal } from "../../libraries/affectui/motion/text-reveal.tsx";
import { ShimmerText, Skeleton } from "../../libraries/affectui/motion/shimmer-loader.tsx";
import { GridBackground } from "../../libraries/affectui/motion/grid-background.tsx";

const rawSourceLoaders = import.meta.glob("../../libraries/affectui/**/*.tsx", {
  query: "?raw",
  import: "default"
});

const cleanModuleLoaders = import.meta.glob("../../libraries/affectui/components/*-clean.tsx");

const cleanModuleCache = new Map();
const rawSourceCache = new Map();

export const AFFECT_CATEGORY_LABELS = {
  agent: "AI Agent",
  illustrations: "动态插画",
  motion: "动效原语",
  controls: "交互控件"
};

export const affectComponents = [
  // ===== AI Agent =====
  {
    id: "affect-thinking-loader",
    title: "Thinking Loader",
    zhTitle: "思考状态胶囊",
    category: "agent",
    summary: "8 射线旋转 + 阶段文案模糊翻滚 + 胶囊宽度丝滑自适应",
    classicPath: "components/thinking-loader.tsx",
    cleanPath: "components/thinking-loader-clean.tsx",
    hasClean: true,
    naturalWidth: 230,
    stagePad: "compact",
    waterfallWeight: 0.36,
    tags: ["AI Agent", "加载状态", "微动效", "单文件"]
  },
  {
    id: "affect-tool-call-card",
    title: "Tool Call Card",
    zhTitle: "工具调用折行卡",
    category: "agent",
    summary: "实时计时、折叠分组、高亮 JSON 参数结果与失败重试",
    classicPath: "components/tool-call-card.tsx",
    cleanPath: "components/tool-call-card-clean.tsx",
    hasClean: true,
    naturalWidth: 440,
    waterfallWeight: 0.62,
    tags: ["AI Agent", "Tool Call", "JSON 高亮", "折叠分组"]
  },
  {
    id: "affect-decision-inbox",
    title: "Decision Inbox",
    zhTitle: "人工决策收件箱",
    category: "agent",
    summary: "双动作审批流，确认后优雅折叠并展开下一条待决策项",
    classicPath: "components/decision-inbox.tsx",
    cleanPath: "components/decision-inbox-clean.tsx",
    hasClean: true,
    naturalWidth: 410,
    waterfallWeight: 0.68,
    tags: ["AI Agent", "审批流", "折叠列表", "状态反馈"]
  },
  {
    id: "affect-smart-recommendation",
    title: "Smart Recommendation",
    zhTitle: "智能置信推荐卡",
    category: "agent",
    summary: "带 3 档信号强度、备选方案切换、一键采纳与撤销",
    classicPath: "components/smart-recommendation.tsx",
    cleanPath: "components/smart-recommendation-clean.tsx",
    hasClean: true,
    naturalWidth: 410,
    waterfallWeight: 0.74,
    tags: ["AI Agent", "推荐决策", "置信度", "撤销"]
  },
  {
    id: "affect-progress-tracker",
    title: "Progress Tracker",
    zhTitle: "自动进度清单",
    category: "agent",
    summary: "带丝滑进度条与步骤勾选的任务清单，支持自动演进",
    classicPath: "components/progress-tracker.tsx",
    cleanPath: "components/progress-tracker-clean.tsx",
    hasClean: true,
    naturalWidth: 390,
    waterfallWeight: 0.64,
    tags: ["进度清单", "Onboarding", "步骤反馈"]
  },
  {
    id: "affect-change-summary",
    title: "Change Summary",
    zhTitle: "指标变化汇总卡",
    category: "agent",
    summary: "奶油灰托盘 + 白卡结构，清晰列出关键指标涨跌与周期",
    classicPath: "components/change-summary.tsx",
    cleanPath: "components/change-summary-clean.tsx",
    hasClean: true,
    naturalWidth: 390,
    flush: true,
    waterfallWeight: 0.56,
    tags: ["指标汇总", "语义箭头", "数据概览"]
  },
  {
    id: "affect-notification-stack",
    title: "Notification Stack",
    zhTitle: "叠层通知卡片栈",
    category: "agent",
    summary: "底部微露层次的叠层通知，支持逐张平滑关闭",
    classicPath: "components/notification-stack.tsx",
    cleanPath: "components/notification-stack-clean.tsx",
    hasClean: true,
    naturalWidth: 380,
    waterfallWeight: 0.58,
    tags: ["通知栈", "叠层卡片", "纹理装饰"]
  },

  // ===== Interactive Illustrations =====
  {
    id: "affect-model-orbit",
    title: "Model Orbit",
    zhTitle: "可拖拽模型轨道",
    category: "illustrations",
    summary: "透视斜轨 + 脉冲光束，支持按住左右拖拽旋转与惯性减速",
    classicPath: "illustrations/model-orbit.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 500,
    waterfallWeight: 0.70,
    tags: ["动态插画", "拖拽惯性", "AI 模型", "SVG"]
  },
  {
    id: "affect-cover-flow",
    title: "Cover Flow",
    zhTitle: "3D 封面流",
    category: "illustrations",
    summary: "GPU 加速 3D 翻页与倒影，支持拖拽、触控板与键盘切换",
    classicPath: "illustrations/cover-flow.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 540,
    waterfallWeight: 0.68,
    tags: ["3D 动效", "封面流", "倒影", "弹簧物理"]
  },
  {
    id: "affect-layer-stack",
    title: "Layer Stack",
    zhTitle: "3D 等距架构层叠",
    category: "illustrations",
    summary: "等距投影五层架构动画，支持自动巡演与点击高亮指定层",
    classicPath: "illustrations/layer-stack.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 460,
    waterfallWeight: 0.76,
    tags: ["动态插画", "等距 3D", "架构展示"]
  },
  {
    id: "affect-integration-beam",
    title: "Integration Beam",
    zhTitle: "脉冲集成连线",
    category: "illustrations",
    summary: "左右应用向中心枢纽持续发射脉冲光束的动态连接图",
    classicPath: "illustrations/integration-beam.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 480,
    waterfallWeight: 0.60,
    tags: ["动态插画", "数据流", "集成架构"]
  },
  {
    id: "affect-model-wheel",
    title: "Model Wheel",
    zhTitle: "3D 模型滚筒轮盘",
    category: "illustrations",
    summary: "纵向 3D 滚筒式模型轮播，停靠居中自动高亮",
    classicPath: "illustrations/model-wheel.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 360,
    waterfallWeight: 0.76,
    tags: ["3D 滚筒", "动态插画", "模型列表"]
  },
  {
    id: "affect-enrichment-orbit",
    title: "Enrichment Orbit",
    zhTitle: "双环彗星轨道",
    category: "illustrations",
    summary: "双环反向流光彗星与恒定正向公转数据节点",
    classicPath: "illustrations/enrichment-orbit.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 260,
    waterfallWeight: 0.78,
    tags: ["动态插画", "轨道动效", "SVG"]
  },
  {
    id: "affect-ghosted-chat",
    title: "Ghosted Chat",
    zhTitle: "已读未回微插画",
    category: "illustrations",
    summary: "逐条入场的对话气泡 + 悬停弹出的微交互反馈",
    classicPath: "illustrations/ghosted-chat.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 300,
    waterfallWeight: 0.66,
    tags: ["动态插画", "聊天气泡", "悬停微交互"]
  },

  // ===== Motion Primitives =====
  {
    id: "affect-number-ticker",
    title: "Number Ticker",
    zhTitle: "滚动数字计数器",
    category: "motion",
    summary: "丝滑惯性跳变的数字计数器，支持货币与千分位格式",
    classicPath: "motion/number-ticker.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 210,
    stagePad: "compact",
    waterfallWeight: 0.36,
    tags: ["动效原语", "等宽数字", "计数器"]
  },
  {
    id: "affect-text-reveal",
    title: "Text Reveal",
    zhTitle: "逐词模糊入场",
    category: "motion",
    summary: "按词错峰模糊显现的高质感标题入场动画",
    classicPath: "motion/text-reveal.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 280,
    stagePad: "compact",
    waterfallWeight: 0.38,
    tags: ["动效原语", "文字动效", "错峰入场"]
  },
  {
    id: "affect-shimmer-loader",
    title: "Shimmer Loader",
    zhTitle: "流光文字与骨架",
    category: "motion",
    summary: "AI 生成中常用的扫光文字与柔和骨架屏占位组合",
    classicPath: "motion/shimmer-loader.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 270,
    stagePad: "compact",
    waterfallWeight: 0.44,
    tags: ["动效原语", "流光", "骨架屏"]
  },
  {
    id: "affect-grid-background",
    title: "Grid Background",
    zhTitle: "流动细腻网格底纹",
    category: "motion",
    summary: "纯 CSS 实现的慢速斜向流动网格背景，零 Canvas 负担",
    classicPath: "motion/grid-background.tsx",
    cleanPath: null,
    hasClean: false,
    naturalWidth: 360,
    stagePad: "bleed",
    waterfallWeight: 0.50,
    tags: ["动效原语", "背景材质", "纯 CSS"]
  },

  // ===== Core Controls =====
  {
    id: "affect-segmented-control",
    title: "Segmented Control",
    zhTitle: "可拖拽弹性分段器",
    category: "controls",
    summary: "滑块自带前导拉伸回弹，支持按住白胶囊横向拖动选择",
    classicPath: "components/segmented-control.tsx",
    cleanPath: "components/segmented-control-clean.tsx",
    hasClean: true,
    naturalWidth: 300,
    stagePad: "compact",
    waterfallWeight: 0.36,
    tags: ["分段控制器", "物理拉伸", "拖拽交互"]
  },
  {
    id: "affect-button",
    title: "Button",
    zhTitle: "立体高光按钮",
    category: "controls",
    summary: "四种语义变体、细腻按压压缩感与内置流光 Loading 态",
    classicPath: "components/button.tsx",
    cleanPath: "components/button-clean.tsx",
    hasClean: true,
    naturalWidth: 240,
    stagePad: "compact",
    waterfallWeight: 0.36,
    tags: ["基础控件", "按钮", "Loading 流光"]
  },
  {
    id: "affect-otp-input",
    title: "OTP Input",
    zhTitle: "验证码输入框",
    category: "controls",
    summary: "自动跳格、支持整段粘贴、带校验中/抖动报错/通过态",
    classicPath: "components/otp-input.tsx",
    cleanPath: "components/otp-input-clean.tsx",
    hasClean: true,
    naturalWidth: 350,
    stagePad: "compact",
    waterfallWeight: 0.42,
    tags: ["表单控件", "验证码", "状态反馈"]
  },
  {
    id: "affect-rating",
    title: "Rating",
    zhTitle: "五星与赞踩评分",
    category: "controls",
    summary: "支持五星弹跳评分与 AI 回复赞踩反馈两种变体",
    classicPath: "components/rating.tsx",
    cleanPath: "components/rating-clean.tsx",
    hasClean: true,
    naturalWidth: 210,
    stagePad: "compact",
    waterfallWeight: 0.36,
    tags: ["评分", "反馈控件", "微交互"]
  },
  {
    id: "affect-reaction-bar",
    title: "Reaction Bar",
    zhTitle: "社交互动计数条",
    category: "controls",
    summary: "点赞、评论、转发与分享按钮，点击自带数字滚动动画",
    classicPath: "components/reaction-bar.tsx",
    cleanPath: "components/reaction-bar-clean.tsx",
    hasClean: true,
    naturalWidth: 296,
    stagePad: "compact",
    waterfallWeight: 0.36,
    tags: ["互动条", "计数翻滚", "微交互"]
  },
  {
    id: "affect-date-picker",
    title: "Date Picker",
    zhTitle: "精致日期选择器",
    category: "controls",
    summary: "零依赖弹层月历，支持键盘导航、范围限制与本地化",
    classicPath: "components/date-picker.tsx",
    cleanPath: "components/date-picker-clean.tsx",
    hasClean: true,
    naturalWidth: 256,
    stagePad: "compact",
    waterfallWeight: 0.38,
    tags: ["表单控件", "日期选择", "键盘可用"]
  },
  {
    id: "affect-color-picker",
    title: "Color Picker",
    zhTitle: "HSV 取色器",
    category: "controls",
    summary: "内置色相/透明度滑块、预设色板与精准色值输入",
    classicPath: "components/color-picker.tsx",
    cleanPath: "components/color-picker-clean.tsx",
    hasClean: true,
    naturalWidth: 256,
    waterfallWeight: 0.94,
    tags: ["表单控件", "取色器", "配色"]
  },
  {
    id: "affect-tag-input",
    title: "Tag Input",
    zhTitle: "标签芯片输入框",
    category: "controls",
    summary: "回车成标签、退格回删、支持去重与数量上限约束",
    classicPath: "components/tag-input.tsx",
    cleanPath: "components/tag-input-clean.tsx",
    hasClean: true,
    naturalWidth: 330,
    stagePad: "compact",
    waterfallWeight: 0.44,
    tags: ["表单控件", "标签输入", "芯片"]
  },
  {
    id: "affect-switch",
    title: "Switch",
    zhTitle: "细腻开关控件",
    category: "controls",
    summary: "带标题说明与丝滑按压阻尼的原生语义开关",
    classicPath: "components/switch.tsx",
    cleanPath: "components/switch-clean.tsx",
    hasClean: true,
    naturalWidth: 260,
    stagePad: "compact",
    waterfallWeight: 0.36,
    tags: ["基础控件", "开关", "无障碍"]
  },
  {
    id: "affect-code-block",
    title: "Code Block",
    zhTitle: "零依赖代码高亮块",
    category: "controls",
    summary: "自带多语言词法高亮、行号、高亮指定行与一键复制",
    classicPath: "components/code-block.tsx",
    cleanPath: "components/code-block-clean.tsx",
    hasClean: true,
    naturalWidth: 440,
    flush: true,
    waterfallWeight: 0.46,
    tags: ["代码展示", "语法高亮", "一键复制"]
  }
];

export function getAffectComponentById(id) {
  return affectComponents.find((item) => item.id === id) ?? null;
}

export async function loadAffectSource(item, variant = "classic") {
  const rel = variant === "clean" && item.cleanPath ? item.cleanPath : item.classicPath;
  const key = `../../libraries/affectui/${rel}`;
  if (rawSourceCache.has(key)) {
    return rawSourceCache.get(key);
  }
  const loader = rawSourceLoaders[key];
  if (!loader) return "// 源码文件未找到";
  const content = await loader();
  rawSourceCache.set(key, content);
  return content;
}

export function buildAffectReusePrompt(item, variant = "classic") {
  const rel = variant === "clean" && item.cleanPath ? item.cleanPath : item.classicPath;
  return [
    `请直接复用 UI Design Lab 收录的开源单文件组件「${item.title} (${item.zhTitle})」：`,
    `- 单文件源码路径：libraries/affectui/${rel}`,
    `- 风格变体：${variant === "clean" && item.hasClean ? "Clean（清爽扁平）" : "Classic（细腻立体）"}`,
    "- 特性：纯 React 单 .tsx 文件，样式与动效已内置，不依赖 Tailwind 或额外动画库，且自动支持 .dark / data-theme=\"dark\"。",
    "- 请先读取该单文件源码并拷贝到我的项目组件目录，再按我的业务字段与回调要求进行接入（不要手写简陋替代版）。",
    "- 上游来源与许可：affectUI (https://github.com/flohoeller/affectui · MIT License)"
  ].join("\n");
}

function useCleanModule(item, variant) {
  const rel = variant === "clean" && item.cleanPath ? item.cleanPath : null;
  const key = rel ? `../../libraries/affectui/${rel}` : null;
  const [mod, setMod] = useState(() => (key ? cleanModuleCache.get(key) ?? null : null));

  useEffect(() => {
    if (!key) {
      setMod(null);
      return undefined;
    }
    if (cleanModuleCache.has(key)) {
      setMod(cleanModuleCache.get(key));
      return undefined;
    }
    let active = true;
    cleanModuleLoaders[key]?.().then((loaded) => {
      cleanModuleCache.set(key, loaded);
      if (active) setMod(loaded);
    });
    return () => {
      active = false;
    };
  }, [key]);

  return mod;
}

const COVER_FLOW_ITEMS = [
  {
    id: 1,
    title: "Agent Orchestrator",
    subtitle: "Multi-step tree",
    cover: (
      <div className="cl-cover-tile" style={{ background: "linear-gradient(135deg, #1d4ed8, #38bdf8)" }}>
        <span>01</span>
        <strong>Agent Tree</strong>
      </div>
    )
  },
  {
    id: 2,
    title: "Tool Execution",
    subtitle: "JSON trace cards",
    cover: (
      <div className="cl-cover-tile" style={{ background: "linear-gradient(135deg, #059669, #34d399)" }}>
        <span>02</span>
        <strong>Tool Calls</strong>
      </div>
    )
  },
  {
    id: 3,
    title: "Decision Inbox",
    subtitle: "Human approvals",
    cover: (
      <div className="cl-cover-tile" style={{ background: "linear-gradient(135deg, #18181b, #52525b)" }}>
        <span>03</span>
        <strong>Approvals</strong>
      </div>
    )
  },
  {
    id: 4,
    title: "Motion Primitives",
    subtitle: "Zero dependencies",
    cover: (
      <div className="cl-cover-tile" style={{ background: "linear-gradient(135deg, #7c3aed, #c084fc)" }}>
        <span>04</span>
        <strong>Physics</strong>
      </div>
    )
  },
  {
    id: 5,
    title: "Model Routing",
    subtitle: "Provider orbit",
    cover: (
      <div className="cl-cover-tile" style={{ background: "linear-gradient(135deg, #ea580c, #fb923c)" }}>
        <span>05</span>
        <strong>Model Orbit</strong>
      </div>
    )
  }
];

const SAMPLE_CODE = `export function greeting(name: string) {\n  return \`Hello, \${name} — zero external CSS!\`;\n}`;

export function AffectComponentPreview({ item, variant = "classic", compact = false }) {
  const cleanMod = useCleanModule(item, variant);
  const [thinkingDone, setThinkingDone] = useState(false);
  const [seg, setSeg] = useState("preview");
  const [otpStatus, setOtpStatus] = useState("idle");
  const [ticker, setTicker] = useState(12840);
  const [loadingBtn, setLoadingBtn] = useState(false);
  const [reactions, setReactions] = useState({
    like: { count: 128, active: true },
    comment: { count: 24, active: false },
    repost: { count: 19, active: false },
    share: { count: 7, active: false }
  });

  const pick = (name, Fallback) => (variant === "clean" && cleanMod?.[name] ? cleanMod[name] : Fallback);

  switch (item.id) {
    case "affect-thinking-loader": {
      const Comp = pick("ThinkingLoader", ThinkingLoader);
      return (
        <div className="cl-demo-stack">
          <Comp loop done={thinkingDone} phases={["Thinking", "Reading sources", "Writing response"]} />
          {!compact && (
            <Button size="sm" variant="secondary" onClick={() => setThinkingDone((v) => !v)}>
              {thinkingDone ? "继续思考" : "切换已完成态"}
            </Button>
          )}
        </div>
      );
    }

    case "affect-tool-call-card": {
      const Card = pick("ToolCallCard", ToolCallCard);
      const Group = pick("ToolCallGroup", ToolCallGroup);
      return (
        <div style={{ width: "100%", maxWidth: 460 }}>
          <Group defaultOpen>
            <Card
              name="search_design_tokens"
              summary="Queried palette & spacing tokens"
              status="success"
              duration={420}
              args={{ suite: "quiet-workspace", mode: "light" }}
              result={{ tokens: 108, contrastPass: true }}
            />
            <Card
              name="render_preview"
              summary="Building responsive 16:10 canvas"
              status="running"
              startedAt={Date.now() - 1600}
            />
            {!compact && (
              <Card
                name="fetch_external_font"
                summary="Request timed out"
                status="error"
                error="ETIMEDOUT: fallback to system font stack"
                onRetry={() => {}}
              />
            )}
          </Group>
        </div>
      );
    }

    case "affect-decision-inbox": {
      const Comp = pick("DecisionInbox", DecisionInbox);
      return (
        <div style={{ width: "100%", maxWidth: 430 }}>
          <Comp
            decisions={[
              {
                id: "d1",
                title: "是否将组件以单文件形式直接引入项目？",
                detail: "零外部依赖，拷贝单个 .tsx 即可独立运行。",
                primary: "确认引入",
                secondary: "稍后"
              },
              {
                id: "d2",
                title: "同时保留 Classic 与 Clean 双风格？",
                detail: "支持一键在立体拟物与清爽扁平之间切换。",
                primary: "保留双风格",
                secondary: "仅保留一种",
                collapsed: true
              }
            ]}
          />
        </div>
      );
    }

    case "affect-smart-recommendation": {
      const Comp = pick("SmartRecommendation", SmartRecommendation);
      return (
        <div style={{ width: "100%", maxWidth: 430 }}>
          <Comp
            options={[
              {
                id: "s1",
                label: "Single-file React component",
                reason: "Zero Tailwind or CSS setup; drops straight into Vite or Next.js.",
                signal: 3
              },
              {
                id: "s2",
                label: "Versioned npm package",
                reason: "Best when sharing across 5+ apps with strict semver.",
                signal: 2
              }
            ]}
          />
        </div>
      );
    }

    case "affect-progress-tracker": {
      const Comp = pick("ProgressTracker", ProgressTracker);
      return (
        <div style={{ width: "100%", maxWidth: 410, display: "flex", justifyContent: "center" }}>
          <Comp
            title="组件上线检查"
            autoPlay={!compact}
            steps={[
              { id: "p1", label: "复制单文件 .tsx 源码", done: true },
              { id: "p2", label: "核对明暗主题对比度", done: true },
              { id: "p3", label: "接入业务真实回调" }
            ]}
          />
        </div>
      );
    }

    case "affect-change-summary": {
      const Comp = pick("ChangeSummary", ChangeSummary);
      return (
        <div style={{ width: "100%", maxWidth: 400 }}>
          <Comp
            title="本周界面指标"
            period="近 7 天"
            changes={[
              { label: "首屏 LCP", change: "下降 28% 至 1.1s", tone: "good", direction: "down" },
              { label: "组件复用率", change: "上升 19% 至 84%", tone: "good", direction: "up" },
              { label: "样式冲突", change: "归零", tone: "neutral" }
            ]}
          />
        </div>
      );
    }

    case "affect-notification-stack": {
      const Comp = pick("NotificationStack", NotificationStack);
      return (
        <div style={{ width: "100%", maxWidth: 400 }}>
          <Comp
            notices={[
              {
                id: "n1",
                badge: "MIT",
                title: "单文件组件已就绪",
                text: "无需配置 Tailwind，直接复制 .tsx 文件即可运行。",
                pattern: "orbit"
              },
              {
                id: "n2",
                badge: "Dark",
                title: "原生内置深色模式",
                text: "自动跟随 data-theme=\"dark\" 或 .dark 切换。",
                pattern: "grid"
              }
            ]}
          />
        </div>
      );
    }

    case "affect-model-orbit":
      return (
        <div style={{ width: "100%", maxWidth: compact ? 520 : 780 }}>
          <ModelOrbit />
        </div>
      );

    case "affect-cover-flow":
      return (
        <div style={{ width: "100%", maxWidth: compact ? 580 : 780 }}>
          <CoverFlow items={COVER_FLOW_ITEMS} />
        </div>
      );

    case "affect-layer-stack":
      return (
        <div style={{ width: "100%", maxWidth: compact ? 460 : 560 }}>
          <LayerStack />
        </div>
      );

    case "affect-integration-beam":
      return (
        <div style={{ width: "100%", maxWidth: compact ? 460 : 560 }}>
          <IntegrationBeam />
        </div>
      );

    case "affect-model-wheel":
      return (
        <div style={{ width: "100%", maxWidth: compact ? 380 : 440 }}>
          <ModelWheel />
        </div>
      );

    case "affect-enrichment-orbit":
      return (
        <div style={{ width: compact ? 260 : 340 }}>
          <EnrichmentOrbit />
        </div>
      );

    case "affect-ghosted-chat":
      return (
        <div style={{ width: compact ? 300 : 360 }}>
          <GhostedChat />
        </div>
      );

    case "affect-number-ticker":
      return (
        <div className="cl-demo-stack">
          <div className="cl-ticker-readout">
            $<NumberTicker value={ticker} />
          </div>
          {!compact && (
            <div className="cl-demo-row">
              <Button size="sm" variant="secondary" onClick={() => setTicker((v) => v + 1350)}>
                +1,350
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setTicker(Math.floor(Math.random() * 88000) + 1200)}>
                随机跳动
              </Button>
            </div>
          )}
        </div>
      );

    case "affect-text-reveal":
      return (
        <TextReveal
          text={compact ? "Motion built right in." : "Single-file React components with motion built right in."}
          style={{ fontSize: compact ? 20 : 26, fontWeight: 700, textAlign: "center", margin: 0 }}
        />
      );

    case "affect-shimmer-loader":
      return (
        <div className="cl-demo-stack" style={{ width: "100%", maxWidth: 280 }}>
          <ShimmerText>Synthesizing interface layout…</ShimmerText>
          <Skeleton height={12} width="72%" />
          <Skeleton height={12} width="100%" />
        </div>
      );

    case "affect-grid-background":
      return (
        <div style={{ width: "100%", maxWidth: compact ? "none" : 560 }}>
          <GridBackground
            direction="diagonal"
            size={compact ? 28 : 36}
            fade={88}
            reveal={false}
            className="cl-gridbg-frame"
          >
            <div className="cl-gridbg-inner" style={{ height: compact ? 184 : 260 }}>
              <strong className="cl-gridbg-label">Animated Grid Surface</strong>
            </div>
          </GridBackground>
        </div>
      );

    case "affect-segmented-control": {
      const Comp = pick("SegmentedControl", SegmentedControl);
      return (
        <div className="cl-demo-stack">
          <Comp
            value={seg}
            onChange={setSeg}
            options={[
              { value: "preview", label: "Preview" },
              { value: "code", label: "Code", count: 28 },
              { value: "motion", label: "Motion" }
            ]}
          />
          {!compact && (
            <Comp
              variant="underline"
              value={seg}
              onChange={setSeg}
              options={[
                { value: "preview", label: "Preview" },
                { value: "code", label: "Code" },
                { value: "motion", label: "Motion" }
              ]}
            />
          )}
        </div>
      );
    }

    case "affect-button": {
      const Comp = pick("Button", Button);
      return (
        <div className="cl-demo-row">
          <Comp
            variant="primary"
            loading={loadingBtn}
            onClick={() => {
              if (compact) return;
              setLoadingBtn(true);
              window.setTimeout(() => setLoadingBtn(false), 1400);
            }}
          >
            Primary
          </Comp>
          <Comp variant="secondary">Secondary</Comp>
          {!compact && <Comp variant="ghost">Ghost</Comp>}
          {!compact && <Comp variant="destructive">Delete</Comp>}
        </div>
      );
    }

    case "affect-otp-input": {
      const Comp = pick("OtpInput", OtpInput);
      return (
        <div className="cl-demo-stack" style={{ width: "100%", maxWidth: 380 }}>
          <Comp
            length={6}
            separator
            align="center"
            defaultValue={compact ? "4816" : ""}
            status={otpStatus}
            errorMessage="输入 123456 验证通过态"
            onComplete={(code) => {
              if (compact) return;
              setOtpStatus("verifying");
              window.setTimeout(() => setOtpStatus(code === "123456" ? "success" : "error"), 450);
            }}
          />
          {!compact && (
            <Button size="sm" variant="ghost" onClick={() => setOtpStatus("idle")}>
              重置（输入 123456 通过）
            </Button>
          )}
        </div>
      );
    }

    case "affect-rating": {
      const Comp = pick("Rating", Rating);
      return (
        <div className="cl-demo-stack">
          <Comp defaultValue={4} size="lg" />
          {!compact && <Comp variant="thumbs" defaultValue="up" />}
        </div>
      );
    }

    case "affect-reaction-bar": {
      const Comp = pick("ReactionBar", ReactionBar);
      return (
        <Comp
          reactions={reactions}
          onReact={(key) => {
            if (compact) return;
            setReactions((prev) => ({
              ...prev,
              [key]: {
                active: !prev[key].active,
                count: prev[key].count + (prev[key].active ? -1 : 1)
              }
            }));
          }}
        />
      );
    }

    case "affect-date-picker": {
      const Comp = pick("DatePicker", DatePicker);
      return <Comp label={compact ? undefined : "上线日期"} defaultValue={new Date(2026, 11, 28)} />;
    }

    case "affect-color-picker": {
      const Comp = pick("ColorPicker", ColorPicker);
      const PanelComp = pick("ColorPickerPanel", ColorPickerPanel);
      const presets = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#18181b"];
      if (compact) {
        return <PanelComp defaultValue="#2563eb" alpha presets={presets} />;
      }
      return (
        <div className="cl-demo-stack">
          <Comp defaultValue="#2563eb" alpha presets={presets} />
          <PanelComp defaultValue="#2563eb" alpha presets={presets} />
        </div>
      );
    }

    case "affect-tag-input": {
      const Comp = pick("TagInput", TagInput);
      return (
        <div style={{ width: "100%", maxWidth: 340, display: "flex", justifyContent: "center" }}>
          <Comp defaultValue={["React 19", "Single-File", "MIT"]} placeholder="回车添加标签…" />
        </div>
      );
    }

    case "affect-switch": {
      const Comp = pick("Switch", Switch);
      return <Comp label="自动跟随深色模式" description={compact ? undefined : "内置暗色变量，无需额外 CSS"} defaultChecked />;
    }

    case "affect-code-block": {
      const Comp = pick("CodeBlock", CodeBlock);
      return (
        <div style={{ width: "100%", maxWidth: 460 }}>
          <Comp code={SAMPLE_CODE} language="tsx" filename="hello.tsx" showLineNumbers />
        </div>
      );
    }

    default:
      return null;
  }
}

export { CodeBlock as AffectCodeBlock };
