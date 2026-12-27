import { test, expect } from "@playwright/test";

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

test("方案库以统一 16:10 动图/参考画框展示全部 5 条方案、官方资源入口与右侧拆解抽屉，且零溢出", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto("/#/recipes");
  await expect(page.getByRole("heading", { name: "交互与视觉方案库", exact: true })).toBeVisible();
  await expect(page.locator("[data-recipe-id]")).toHaveCount(5);

  // 严格校验所有画框零子元素溢界、桌面两列等高齐整
  const layoutAudit = await page.evaluate(() => {
    const frames = [...document.querySelectorAll(".recipe-frame")];
    const heights = frames.map((node) => Math.round(node.getBoundingClientRect().height));
    const overflows = [];
    for (const frame of frames) {
      const fr = frame.getBoundingClientRect();
      for (const el of frame.querySelectorAll("*")) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > fr.right + 2 || r.left < fr.left - 2 || r.bottom > fr.bottom + 2 || r.top < fr.top - 2) {
          overflows.push({ cls: el.className, text: el.textContent?.slice(0, 20) });
        }
      }
    }
    return { heights, maxDiff: Math.max(...heights) - Math.min(...heights), overflows };
  });
  expect(layoutAudit.overflows).toEqual([]);
  expect(layoutAudit.maxDiff).toBeLessThanOrEqual(2);

  // 校验官方直达与原帖链接
  const travelCard = page.locator('[data-recipe-id="travel-language-switcher"]');
  await expect(travelCard.getByRole("link", { name: "打开官方在线体验" })).toHaveAttribute(
    "href",
    "https://uilibrary.dev/lab/countries"
  );
  await expect(travelCard.getByRole("link", { name: "查看原帖" })).toHaveAttribute(
    "href",
    "https://x.com/ozkanhancioglu/status/2135008599252582621"
  );

  const springCard = page.locator('[data-recipe-id="spring-micro-interactions"]');
  await expect(springCard.getByRole("link", { name: "获取免费动效 Skill" })).toHaveAttribute(
    "href",
    "https://uxdamini-skills.pages.dev/"
  );

  // 打开右侧抽屉检查官方资源与源码状态、四要素与本机动图提示
  await travelCard.locator(".recipe-tile__actions").getByRole("button", { name: "拆解", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("官方资源与源码状态");
  await expect(drawer).toContainText("免费源码");
  await expect(drawer).toContainText("载体形态");
  await expect(drawer).toContainText(".local-cache/recipe-media/");
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);

  // 底栏一键复制与筛选恢复
  await travelCard.getByRole("button", { name: /复制 .* 的 AI 指令/ }).click();
  const copiedPrompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedPrompt).toContain("travel-language-switcher");
  expect(copiedPrompt).toContain("https://x.com/ozkanhancioglu/status/2135008599252582621");

  await page.getByRole("textbox", { name: "搜索交互方案" }).fill("线圈");
  await expect(page.locator("[data-recipe-id]")).toHaveCount(1);
  await page.getByRole("button", { name: "清除方案搜索" }).click();
  await expect(page.locator("[data-recipe-id]")).toHaveCount(5);

  // 验证站内导入本机动图、全屏灯箱放大并清理还原现场
  const png1x1 = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==",
    "base64"
  );
  await travelCard.locator('input[type="file"]').setInputFiles({
    name: "preview.png",
    mimeType: "image/png",
    buffer: png1x1
  });
  await expect(travelCard.locator(".recipe-frame")).toHaveAttribute("data-kind", "media");
  await travelCard.getByRole("button", { name: /放大查看/ }).click();
  await expect(page.getByRole("dialog", { name: /大图预览/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: /大图预览/ })).toHaveCount(0);
  await page.evaluate(() => fetch("/__recipe-media__/travel-language-switcher", { method: "DELETE" }));
});

test("表达词典支持大白话反查、词袋拼装复制与方案抽屉双向跳转", async ({ page }) => {
  await page.goto("/#/glossary");
  await expect(page.getByRole("heading", { name: "UI 表达词典与设计语言速查", exact: true })).toBeVisible();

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
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await drawer.getByRole("link", { name: "高斯模糊交叉淡入", exact: true }).click();
  await expect(page).toHaveURL(/#\/glossary\/blur-crossfade$/);
  await expect(page.locator('[data-term-id="blur-crossfade"]')).toHaveClass(/is-highlighted/);
});

test("方案库与表达词典在桌面、平板和手机视口下均无横向溢出", async ({ page }) => {
  for (const route of ["recipes", "glossary"]) {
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
