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

test("从词典查看案例后返回保留目标、词袋和筛选，缩略图不拦截 Tab", async ({page, browserName}) => {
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
  await page.getByRole("link", {name:"组件与灵感", exact:true}).click();
  const card = page.locator('[data-recipe-id="travel-language-switcher"]');
  // macOS WebKit 默认跳过原生按钮，Option+Tab 才会遍历全部控件。
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await card.locator(".cl-card__stage").press(tab);
  await expect(card.locator(".cl-card__meta")).toBeFocused();
});

test("首页首屏展示实时换肤大舞台，外观和搜索共同筛选并恢复", async ({page}) => {
  await page.setViewportSize({width:1440, height:900});
  await page.goto("/#/systems");
  await expect(page.locator(".live-stage")).toBeInViewport({ratio:0.85});
  await page.getByRole("tablist", {name:"切换实时体验套系"}).getByRole("tab", {name:/果序/}).click();
  await expect(page.locator(".live-stage__viewport")).toHaveAttribute("data-ui-system", "orchard-ui");
  const modes = page.getByRole("group", {name:"按外观筛选"});
  await modes.getByRole("button", {name:/深色/}).click();
  await expect(page.locator(".catalog-card")).toHaveCount(2);
  await page.getByRole("textbox", {name:"搜索全部套系"}).fill("库存");
  await page.getByRole("button", {name:"重置筛选"}).click();
  const card = page.locator('[data-suite-id="clearline-console"]');
  await expect(card.getByRole("link",{name:"用于我的项目"})).toHaveAttribute("href","#/usage?suite=clearline-console");
  await card.getByRole("link", {name:"体验示例"}).click();
  await expect(page).toHaveURL(/#\/scenes\/projects$/);
  await page.goBack();
  await expect(card).toBeInViewport();
});

test("窄屏三个公共主入口与套系章节完整可达，宽表提示随视口更新", async ({page}) => {
  await page.goto("/#/systems");
  for (const width of [320,390,768]) {
    await page.setViewportSize({width,height:844});
    const menu = page.getByRole("navigation",{name:"首页导航"});
    await expect(menu.getByRole("link")).toHaveCount(3);
    expect(await menu.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole("button",{name:"进入 Clearline Console"}).click();
  const nav = page.getByRole("navigation", {name:"Clearline Console 文档"});
  await expect(nav.getByRole("button",{name:/接入指南/})).toBeInViewport();
  const hint = page.getByText("左右滑动表格，查看其余列").first();
  await expect(hint).toBeVisible();
  const table = page.locator("table").first();
  expect(await table.evaluate(el => {
    const scroller = el.parentElement;
    scroller.scrollLeft = scroller.scrollWidth;
    return scroller.scrollLeft > 0 && scroller.getBoundingClientRect().right <= innerWidth;
  })).toBeTruthy();
  await page.setViewportSize({width:1440,height:900});
  await expect(hint).not.toBeVisible();
});
