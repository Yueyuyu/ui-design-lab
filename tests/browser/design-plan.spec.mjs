import { test, expect } from "@playwright/test";
import { readFile, access } from "node:fs/promises";

const openPlan = async page => {
  await page.getByRole("button", {name: /^我的设计方案，/}).click();
  const panel = page.getByRole("dialog", {name: "我的设计方案"});
  await expect(panel).toBeVisible();
  return panel;
};

test.beforeEach(async ({page}) => {
  page.__errors = [];
  page.on("pageerror", error => page.__errors.push(error.message));
  page.on("console", msg => { if (msg.type() === "error") page.__errors.push(msg.text()); });
});
test.afterEach(async ({page}) => expect(page.__errors).toEqual([]));

test("设计系统、交互方案和词袋生成同一份可复制、可下载的需求", async ({page}) => {
  await page.goto("/#/systems");
  await expect(page.locator('[data-suite-id="pulse-desktop"] .plan-add')).toHaveCount(0);
  await page.getByRole("button", {name: /^将果序/}).click();
  await expect(page.locator(".recipe-dock")).toContainText("基底: 果序");
  await page.getByRole("link", {name:"组件与灵感", exact:true}).click();
  await page.getByRole("button", {name:/物理弹簧微交互多卡片墙 · 加入方案/}).click();
  await page.getByRole("link", {name:"表达词典", exact:true}).click();
  const goal = "个人记账应用，每月预算与扣款提醒";
  await page.getByRole("textbox", {name:/一句话/}).fill(goal);
  for (const id of ["spring-physics","density-whitespace"]) {
    await page.locator("#term-" + id + " .term-card__pick").click();
  }
  await page.reload();
  const panel = await openPlan(page);
  await expect(panel.getByLabel("项目需求")).toHaveValue(goal);
  await expect(panel).toContainText("已选 4 项");
  await panel.getByText("预览指令").click();
  const prompt = await panel.getByLabel("完整设计指令").inputValue();
  const source = "libraries/recipes/spring-micro-showcase.tsx";
  await access(source);
  for (const part of [goal, "orchard-ui", "物理弹簧动效", "信息密度与留白", source, "consume-suite/SKILL.md"]) {
    expect(prompt).toContain(part);
  }
  await panel.getByText("复制完整指令").click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toEqual(prompt);
  const download = page.waitForEvent("download");
  await panel.getByLabel("下载设计指令").click();
  expect(await readFile(await (await download).path(), "utf8")).toEqual(prompt);
  await panel.getByLabel("移除信息密度与留白").click();
  await page.keyboard.press("Escape");
  await expect(panel).not.toBeVisible();
  await expect(page.locator("#term-density-whitespace .term-card__pick")).toHaveAttribute("aria-pressed","false");
  await expect(page.locator(".plan-trigger")).toBeFocused();
});

test("单项接入保留示例，换套保留交互并清除旧示例，变体和清空可核对", async ({page}) => {
  await page.goto("/#/usage?suite=clearline-console&kit=projects");
  await page.getByRole("button",{name:"将澄明后台加入方案"}).click();
  await page.goto("/#/recipes/affect-tool-call-card");
  await page.locator(".cl-detail-tools .plan-add").click();
  await page.getByRole("button",{name:"Clean",exact:true}).click();
  await page.getByRole("button",{name:/更新为 Clean/}).click();
  const panel = await openPlan(page);
  await expect(panel).toContainText("项目运营工作台");
  await expect(panel).toContainText("交互方案 · 1");
  await panel.getByText("更换套系").click();
  page.once("dialog", d => d.accept());
  await page.getByRole("button",{name:/^将果序/}).click();
  await openPlan(page);
  await panel.getByText("预览指令").click();
  const text = await panel.getByLabel("完整设计指令").inputValue();
  expect(text).toContain("orchard-ui");
  expect(text).not.toContain("项目运营工作台");
  expect(text).toContain("tool-call-card-clean.tsx");
  await panel.getByRole("link",{name:"工具调用折行卡"}).click();
  await expect(page.locator(".cl-detail-source-line code")).toContainText("tool-call-card-clean.tsx");
  await openPlan(page);
  page.once("dialog", d => d.dismiss());
  await panel.getByText("清空整个方案").click();
  await expect(panel.getByText("复制完整指令")).toBeEnabled();
  page.once("dialog", d => d.accept());
  await panel.getByText("清空整个方案").click();
  await expect(panel.getByText("复制完整指令")).toBeDisabled();
  await page.reload();
  await expect(page.locator(".plan-trigger")).toHaveAccessibleName(/已选 0 项/);
});

test("存储和剪贴板受限时仍能手动交接，窄屏面板可操作", async ({page}) => {
  await page.setViewportSize({width:320, height:650});
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw Error("unavailable"); };
    Object.defineProperty(navigator,"clipboard",{value:null});
    document.execCommand = () => false;
  });
  await page.goto("/#/systems");
  await page.getByRole("button", {name:/^将果序/}).click();
  const panel = await openPlan(page);
  await expect(panel).toContainText("本机存储不可用");
  await panel.getByText("复制完整指令").click();
  await expect(panel).toContainText("请手动复制");
  await expect(panel.getByLabel("完整设计指令")).toBeVisible();
  await expect.poll(() => panel.getByLabel("完整设计指令").evaluate(el => el.selectionEnd)).toBeGreaterThan(10);
  expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
});
