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

test("两列动图墙展示全部 5 条方案、原始出处、自动演示接管与右侧拆解抽屉", async ({ page }) => {
  await page.goto("/#/recipes");
  await expect(page.getByRole("heading", { name: "交互与视觉方案库", exact: true })).toBeVisible();
  await expect(page.locator("[data-recipe-id]")).toHaveCount(5);

  // 先验证全墙自动演示开关
  const autoPlayBtn = page.getByRole("button", { name: "暂停全墙演示", exact: true });
  await expect(autoPlayBtn).toHaveAttribute("aria-pressed", "true");
  await autoPlayBtn.click();
  await expect(page.getByRole("button", { name: "恢复自动演示", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "恢复自动演示", exact: true }).click();

  // 1. 弹簧微交互 Demo：点击即接管试玩
  const springCard = page.locator('[data-recipe-id="spring-micro-interactions"]');
  await expect(springCard.getByRole("link", { name: "查看原帖" })).toHaveAttribute(
    "href",
    "https://x.com/UxDamini_/status/2135281498672832800"
  );
  await springCard.getByRole("button", { name: "Hide amount" }).click();
  await expect(springCard.locator(".recipe-frame__pill")).toContainText("手动试玩中");
  await expect(springCard.locator(".smi-amount")).toContainText("••••••");
  await springCard.getByRole("button", { name: "Expand cards" }).click();
  await expect(springCard.locator(".smi-pocket")).toHaveClass(/is-expanded/);
  await springCard.getByRole("button", { name: "0120-8943" }).click();
  await expect(springCard.getByRole("button", { name: "Copied" })).toBeVisible();
  await springCard.getByRole("button", { name: "Week", exact: true }).click();
  await expect(springCard.locator(".smi-activity__kpi")).toContainText("2,600");
  await springCard.getByRole("button", { name: "Smart Saver" }).click();
  await expect(springCard.locator(".smi-energy")).toContainText("0.7 kW");

  // 2. 北欧/Apple 小组件 Demo：调温、外卖阶段、五星评价、验证码填充
  const bentoCard = page.locator('[data-recipe-id="apple-bento-widgets"]');
  await expect(bentoCard.getByRole("link", { name: "查看原帖" })).toHaveAttribute(
    "href",
    "https://x.com/oiharshit/status/2135232713632395650"
  );
  await bentoCard.getByRole("button", { name: "升高温度" }).click();
  await expect(bentoCard.locator(".recipe-frame__pill")).toContainText("手动试玩中");
  await expect(bentoCard.locator(".abw-dial__readout strong")).toHaveText("24°");
  await bentoCard.getByRole("button", { name: "切换配送阶段" }).click();
  await expect(bentoCard.locator(".abw-delivery__top h4")).toHaveText("Delivered");
  await bentoCard.getByRole("button", { name: "评 5 星" }).click();
  await expect(bentoCard.locator(".abw-rating")).toContainText("Thanks, Noa (5/5)");
  await bentoCard.getByRole("button", { name: "填入 4816" }).click();
  await expect(bentoCard.locator(".abw-otp")).toContainText("You're in");

  // 3. 螺旋线圈台历 Demo：切月重算与排序
  const calendarCard = page.locator('[data-recipe-id="spiral-subscription-calendar"]');
  await expect(calendarCard.getByRole("link", { name: "查看原帖" })).toHaveAttribute(
    "href",
    "https://x.com/marten_maxxx/status/2135395547121176906"
  );
  await calendarCard.getByRole("button", { name: "下一月" }).click();
  await expect(calendarCard.locator(".ssc-hero strong")).toHaveText("$61.97");
  await calendarCard.getByRole("button", { name: "By date ⌄" }).click();
  await expect(calendarCard.getByRole("button", { name: "By price ⌄" })).toBeVisible();

  // 4. 旅行感语言切换 Demo：语言模糊切换与深色主题切换
  const travelCard = page.locator('[data-recipe-id="travel-language-switcher"]');
  await expect(travelCard.getByRole("link", { name: "查看原帖" })).toHaveAttribute(
    "href",
    "https://x.com/ozkanhancioglu/status/2135008599252582621"
  );
  await travelCard.getByRole("button", { name: "日本語", exact: true }).click();
  await expect(travelCard.locator(".tls-nav__login")).toHaveText("ログイン");
  await travelCard.getByRole("button", { name: "深色主题" }).click();
  await expect(travelCard.locator('[data-recipe-demo="travel-language-switcher"]')).toHaveAttribute("data-theme", "dark");

  // 5. 右侧抽屉展开四要素拆解、复制指令与 Escape 关闭
  await travelCard.getByRole("button", { name: "拆解", exact: true }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(drawer).toContainText("载体形态");
  await expect(drawer).toContainText(".local-cache/recipe-media/");
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);

  // 6. 底栏一键复制与筛选恢复
  await travelCard.getByRole("button", { name: /复制 .* 的 AI 指令/ }).click();
  const copiedPrompt = await page.evaluate(() => navigator.clipboard.readText());
  expect(copiedPrompt).toContain("travel-language-switcher");
  expect(copiedPrompt).toContain("https://x.com/ozkanhancioglu/status/2135008599252582621");

  await page.getByRole("textbox", { name: "搜索交互方案" }).fill("线圈");
  await expect(page.locator("[data-recipe-id]")).toHaveCount(1);
  await page.getByRole("button", { name: "清除方案搜索" }).click();
  await expect(page.locator("[data-recipe-id]")).toHaveCount(5);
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

  // 词条直跳方案深链自动弹出右侧抽屉，再从抽屉跳回词典高亮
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
    for (const width of [1440, 900, 390]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        `${route} at ${width}px overflowed`
      ).toBe(true);
    }
  }
});
