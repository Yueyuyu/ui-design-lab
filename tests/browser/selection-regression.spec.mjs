import { test, expect } from "@playwright/test";

test("目录同义词、返回和单一结果接入都保留用户选择", async ({page}) => {
  await page.goto("/#/systems");
  const search = page.getByRole("textbox", {name: "搜索全部套系"});
  for (const word of ["深色", "暗色"]) {
    await search.fill(word);
    await expect(page.locator(".catalog-card")).toHaveCount(2);
  }
  for (const word of ["聊天", "苹果", "数据看板", "库存"]) {
    await search.fill(word);
    await expect(page.locator(".catalog-card")).toHaveCount(1);
  }
  await page.getByRole("button", {name: "进入 Clearline Console"}).click();
  await expect(page.getByRole("heading", {name: "组件目录", exact: true})).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue("库存");
  await page.locator(".catalog-footer a").click();
  await page.getByRole("button", {name: "查看指令内容"}).click();
  await expect(page.locator("#agent-instruction")).toContainText("clearline-console");
});

test("按场景约束可选套系，草稿深链无法生成其他套系指令", async ({page}) => {
  await page.goto("/#/compare");
  const select = page.getByLabel("Suite A", {exact:true});
  await expect(select.locator("option:enabled")).toHaveCount(4);
  await expect(select.locator('[value="pulse-desktop"]')).toHaveJSProperty("disabled", true);
  await page.getByRole("button", {name:"记录整理", exact:true}).click();
  await expect(select.locator("option:enabled")).toHaveCount(2);
  await expect(select.locator('[value="folio-workspace"]')).toHaveJSProperty("disabled", false);
  await page.goto("/#/usage?suite=pulse-desktop");
  await expect(page.getByRole("heading", {name:/脉点桌面仍在开发中/})).toBeVisible();
  await expect(page.getByRole("button", {name:"复制接入指令"})).toHaveCount(0);
});

test("从词典查看案例后返回保留目标、词袋和筛选，缩略图不拦截 Tab", async ({page}) => {
  await page.goto("/#/glossary");
  const goal = page.getByRole("textbox", {name:/一句话/});
  await goal.fill("个人记账应用");
  await page.getByRole("textbox", {name:/搜索 UI/}).fill("弹簧");
  await page.getByRole("button", {name:"加入词袋"}).first().click();
  await page.getByRole("link", {name:/看案例：物理弹簧/}).first().click();
  await expect(page.getByRole("tab", {name:"源码"})).toBeVisible();
  await page.goBack();
  await expect(goal).toHaveValue("个人记账应用");
  await expect(page.getByRole("textbox", {name:/搜索 UI/})).toHaveValue("弹簧");
  await expect(page.getByRole("button", {name:"已加入", exact:true})).toBeVisible();
  await page.getByRole("link", {name:"交互方案", exact:true}).click();
  const card = page.locator('[data-recipe-id="travel-language-switcher"]');
  await card.locator(".cl-card__stage").press("Tab");
  await expect(card.locator(".cl-card__meta")).toBeFocused();
});
