import { test, expect } from "@playwright/test";

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.__errors = errors;
});

test.afterEach(async ({ page }) => {
  expect(page.__errors).toEqual([]);
});

test("方案库以无外框自适应高度纯瀑布流展示 28 个开源组件与 5 条灵感方案，支持筛选、双风格/明暗切换、⌘K 快搜与快捷复制", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto("/#/recipes");
  await expect(page.getByRole("heading", { name: "交互与视觉方案库", exact: true })).toBeVisible();
  await expect(page.locator("[data-component-id]")).toHaveCount(28);
  await expect(page.locator("[data-recipe-id]")).toHaveCount(5);

  // 校验三列纯瀑布流：零外层框/零舞台嵌套框、各列首卡底边自然错落不对齐、多种真实组件高度、零横向溢出
  const layoutAudit = await page.evaluate(() => {
    const gridRect = document.querySelector(".cl-waterfall").getBoundingClientRect();
    const cols = [...document.querySelectorAll(".cl-waterfall__col")];
    const cards = [...document.querySelectorAll(".cl-card")];
    const stages = [...document.querySelectorAll(".cl-card__stage")];
    const firstChildClasses = cards.map((card) => card.firstElementChild?.className ?? "");
    const allBorderless =
      cards.every((el) => getComputedStyle(el).borderTopWidth === "0px") &&
      stages.every((el) => getComputedStyle(el).borderTopWidth === "0px");
    const firstRowBottoms = cols
      .map((col) => col.querySelector(".cl-card")?.getBoundingClientRect().bottom ?? 0)
      .filter(Boolean);
    const topSpread = Math.max(...firstRowBottoms) - Math.min(...firstRowBottoms);
    const heightBuckets = new Set(stages.map((el) => Math.round(el.getBoundingClientRect().height / 35)));
    const overflowCount = cards.filter((card) => card.getBoundingClientRect().right > gridRect.right + 2).length;
    return {
      colCount: cols.length,
      cardCount: cards.length,
      allStageFirst: firstChildClasses.every((cls) => cls.includes("cl-card__stage")),
      allBorderless,
      topSpread,
      distinctHeightBuckets: heightBuckets.size,
      overflowCount
    };
  });
  expect(layoutAudit.colCount).toBe(3);
  expect(layoutAudit.cardCount).toBe(33);
  expect(layoutAudit.allStageFirst).toBe(true);
  expect(layoutAudit.allBorderless).toBe(true);
  expect(layoutAudit.topSpread).toBeGreaterThan(120);
  expect(layoutAudit.distinctHeightBuckets).toBeGreaterThanOrEqual(5);
  expect(layoutAudit.overflowCount).toBe(0);

  // 验证全局 ⌘K 搜索面板可跨层检索并一键复制源码
  await page.locator(".cmdk-trigger").click();
  const cmdk = page.getByRole("dialog", { name: "全局快速检索" });
  await expect(cmdk).toBeVisible();
  await cmdk.getByRole("textbox", { name: "全局搜索输入框" }).fill("OTP");
  await expect(cmdk).toContainText("OTP Input");
  await page.keyboard.press("Escape");
  await expect(cmdk).toHaveCount(0);

  // 切换全局 Clean 风格与深色画布预览
  await page.getByRole("group", { name: "切换默认组件风格" }).getByRole("button", { name: "Clean", exact: true }).click();
  await page.getByRole("button", { name: "深色预览", exact: true }).click();
  await expect(page.locator('[data-component-id="affect-tool-call-card"] .cl-card__stage')).toHaveAttribute(
    "data-theme",
    "dark"
  );

  // 分类筛选与搜索
  const filterGroup = page.getByRole("group", { name: "按分类筛选组件与方案" });
  await filterGroup.getByRole("button", { name: /AI Agent/ }).click();
  await expect(page.locator("[data-component-id]")).toHaveCount(7);
  await expect(page.locator("[data-recipe-id]")).toHaveCount(0);

  await filterGroup.getByRole("button", { name: /灵感与录屏/ }).click();
  await expect(page.locator("[data-component-id]")).toHaveCount(0);
  await expect(page.locator("[data-recipe-id]")).toHaveCount(5);

  await filterGroup.getByRole("button", { name: /全部/ }).click();
  await expect(page.locator("[data-component-id]")).toHaveCount(28);
  await expect(page.locator("[data-recipe-id]")).toHaveCount(5);

  await page.getByRole("textbox", { name: "搜索组件或交互方案" }).fill("线圈");
  await expect(page.locator("[data-recipe-id]")).toHaveCount(1);
  await expect(page.locator("[data-component-id]")).toHaveCount(0);
  await page.getByRole("button", { name: "清除方案搜索" }).click();
  await expect(page.locator("[data-component-id]")).toHaveCount(28);

  // 卡片底栏圆形快捷复制（单文件源码与灵感 AI 指令）
  const toolCopyBtn = page
    .locator('[data-component-id="affect-tool-call-card"]')
    .getByRole("button", { name: /复制 Tool Call Card 单文件源码/ });
  await toolCopyBtn.click();
  await expect(toolCopyBtn).toHaveClass(/is-copied/);
  const copiedTsx = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedTsx).toContain("ToolCallCard");

  const refCompCopyBtn = page
    .locator('[data-recipe-id="travel-language-switcher"]')
    .getByRole("button", { name: /复制 .* 单文件源码/ });
  await refCompCopyBtn.click();
  await expect(refCompCopyBtn).toHaveClass(/is-copied/);
  const copiedRecipeTsx = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedRecipeTsx).toContain("export function TravelLanguageMenu");

  const refPromptBtn = page
    .locator('[data-recipe-id="rounded-brush-wordmark"]')
    .getByRole("button", { name: /复制 .* 的 AI 指令/ });
  await refPromptBtn.click();
  await expect(refPromptBtn).toHaveClass(/is-copied/);
  const copiedPrompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedPrompt).toContain("rounded-brush-wordmark");
});

test("点开开源组件卡片进入 1:1 详情页，可切换预览/源码、Classic/Clean、明暗画布并复制源码与 AI 指令", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto("/#/recipes");

  await page.locator('[data-component-id="affect-tool-call-card"] .cl-card__stage').click();
  await expect(page).toHaveURL(/#\/recipes\/affect-tool-call-card$/);
  await expect(page.getByRole("heading", { name: /Tool Call Card/ })).toBeVisible();
  await expect(page.locator(".cl-detail-source-line code")).toHaveText("libraries/affectui/components/tool-call-card.tsx");

  // 切换 Clean 风格与深色画布
  await page.getByRole("group", { name: "切换组件风格" }).getByRole("button", { name: "Clean", exact: true }).click();
  await expect(page.locator(".cl-detail-source-line code")).toHaveText(
    "libraries/affectui/components/tool-call-card-clean.tsx"
  );
  await page.getByRole("button", { name: "深色画布", exact: true }).click();
  await expect(page.locator(".cl-detail-canvas")).toHaveAttribute("data-theme", "dark");

  // 切换源码视图并校验代码块渲染
  await page.getByRole("tab", { name: "源码", exact: true }).click();
  await expect(page.locator(".cl-detail-code")).toContainText("ToolCallCard");

  // 复制 AI 复用指令与完整单文件源码
  const aiPromptBtn = page.getByRole("button", { name: "复制 AI 复用指令" });
  await aiPromptBtn.click();
  await expect(aiPromptBtn).toHaveClass(/is-copied/);
  const copiedAiPrompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedAiPrompt).toContain("libraries/affectui/components/tool-call-card-clean.tsx");
  expect(copiedAiPrompt).toContain("MIT License");

  const sourceCopyBtn = page.getByRole("button", { name: "复制源码" });
  await sourceCopyBtn.click();
  await expect(sourceCopyBtn).toHaveClass(/is-copied/);
  const copiedSource = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedSource).toContain("export function ToolCallCard");

  // 返回方案库
  await page.getByRole("link", { name: "交互与视觉方案库" }).click();
  await expect(page).toHaveURL(/#\/recipes$/);
  await expect(page.locator("[data-component-id]")).toHaveCount(28);
});

test("方案库、组件详情与表达词典在桌面、平板和手机视口下均无横向溢出", async ({ page }) => {
  for (const route of [
    "recipes",
    "recipes/affect-tool-call-card",
    "recipes/travel-language-switcher",
    "recipes/spring-micro-interactions",
    "recipes/apple-bento-widgets",
    "recipes/spiral-subscription-calendar",
    "glossary"
  ]) {
    await page.goto(`/#/${route}`);
    await expect(page.locator(".public-page")).toBeVisible();
    for (const width of [1440, 1280, 900, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        `${route} at ${width}px overflowed`
      ).toBe(true);
    }
  }
});

test("灵感参考详情页提供 1:1 单文件还原组件交互与源码复制，同时保留官方资源、本机动图对照与词典双向跳转", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto("/#/recipes/travel-language-switcher");

  await expect(page.getByRole("heading", { name: /语言切换浮层菜单/ })).toBeVisible();
  await expect(page.locator(".cl-detail-source-line code")).toHaveText("libraries/recipes/travel-language-menu.tsx");

  // 1:1 实时组件切换语言与源码页复制
  const liveCanvas = page.locator(".cl-detail-canvas");
  await expect(liveCanvas).toBeVisible();
  await liveCanvas.getByRole("button", { name: "Türkçe", exact: true }).click();
  await expect(liveCanvas).toContainText("Fiyatlar");

  await page.getByRole("tab", { name: "源码", exact: true }).click();
  await expect(page.locator(".cl-detail-code")).toContainText("TravelLanguageMenu");

  const copyCodeBtn = page.getByRole("button", { name: "复制源码" });
  await copyCodeBtn.click();
  await expect(copyCodeBtn).toHaveClass(/is-copied/);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("export function TravelLanguageMenu");

  await expect(page.locator(".recipe-resources")).toContainText("免费源码");
  await expect(page.locator('.recipe-resources a[href="https://uilibrary.dev/lab/countries"]').first()).toBeVisible();
  await expect(page.locator(".recipe-anatomy")).toContainText("载体形态");

  // 站内导入本机动图、放大查看并清理还原
  const png1x1 = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
    "base64"
  );
  try {
    await page.locator('input[type="file"]').setInputFiles({
      name: "preview.png",
      mimeType: "image/png",
      buffer: png1x1
    });
    await expect(page.locator(".cl-ref-stage")).toHaveAttribute("data-kind", "media");
    await page.getByRole("button", { name: /放大查看/ }).click();
    await expect(page.getByRole("dialog", { name: /大图预览/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: /大图预览/ })).toHaveCount(0);
  } finally {
    await page.evaluate(() => fetch("/__recipe-media__/travel-language-switcher", { method: "DELETE" }));
  }

  // 从方案详情跳到表达词典再跳回方案详情，校验 24 张可视化微动效词卡与底部配方 Dock
  await page.locator(".recipe-terms").getByRole("link", { name: "高斯模糊交叉淡入", exact: true }).click();
  await expect(page).toHaveURL(/#\/glossary\/blur-crossfade$/);
  await expect(page.locator('[data-term-id="blur-crossfade"]')).toHaveClass(/is-highlighted/);
  await expect(page.locator(".gvd-stage")).toHaveCount(24);

  await page.getByRole("textbox", { name: "搜索 UI 高频词或大白话" }).fill("晃动");
  await expect(page.locator('[data-term-id="tabular-nums"]')).toBeVisible();
  await page.locator('[data-term-id="tabular-nums"]').getByRole("button", { name: "加入词袋" }).click();
  await page.getByRole("button", { name: "清除词典搜索" }).click();

  await page.locator('[data-term-id="blur-crossfade"]').getByRole("button", { name: "加入词袋" }).click();
  await page.locator('[data-language-id="apple-hig-clean"]').getByRole("button", { name: "选为锚点" }).click();
  await page.getByRole("textbox", { name: /一句话写下你想做什么界面/ }).fill("个人效率仪表盘");

  await page.getByRole("button", { name: "复制拼装好的 AI 描述" }).click();
  const composed = await page.evaluate(() => navigator.clipboard.readText());
  expect(composed).toContain("个人效率仪表盘");
  expect(composed).toContain("等宽数字");
  expect(composed).toContain("高斯模糊交叉淡入");
  expect(composed).toContain("Apple HIG");

  await page.locator('[data-term-id="blur-crossfade"]').getByRole("link", { name: /看案例：.*语言切换/ }).click();
  await expect(page).toHaveURL(/#\/recipes\/travel-language-switcher$/);
});
