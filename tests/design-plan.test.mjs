import test from "node:test";
import assert from "node:assert/strict";
import { buildPlanInstruction, describeEffect, normalizePlan, emptyPlan } from "../src/gallery/design-plan.js";

const suite = {id: "orchard-ui", displayName: "Orchard UI", localizedName: "果序", status: "experimental"};
const registry = { suites: [suite, {id: "pulse-desktop", status: "draft"}],
  kits: [{id: "preferences", preferred: suite.id}], terms: [{id: "spring-physics"}], languages: [] };

test("草稿恢复过滤失效条目、跨套示例与未注册字段", () => {
  assert.deepEqual(normalizePlan(null, registry), emptyPlan);
  assert.deepEqual(normalizePlan({suiteId: "pulse-desktop", kitId: "preferences",
    termIds: ["spring-physics","spring-physics","bad"], goal: 5, effects: [
      {id: "cards", path: "/fake"}, {id: "cards", variant: "clean"}, null, {id: "../bad"}]
  }, registry), {...emptyPlan, termIds:["spring-physics"], effects:[{id:"cards",variant:"clean"}]});
  assert.equal(normalizePlan({suiteId: suite.id, kitId: "preferences"}, registry).kitId, "preferences");
});

test("组合指令仅引用已选变体并区分纯参考，失效条目阻止导出", () => {
  const item = {id:"abc", variant:"clean"};
  const component = {zhTitle:"控件", classicPath:"old.tsx", cleanPath:"clean.tsx",summary:"说明"};
  const effect = describeEffect(item, {component});
  assert.equal(effect.path, "libraries/affectui/clean.tsx");
  const reference = describeEffect({id:"logo"}, {recipe:{title:"字标", summary:"参考"}});
  const options = {suite, goal:"记账", terms:[], effects:[effect,reference]};
  const text = buildPlanInstruction(options);
  assert.match(text,/orchard-ui/);
  assert.match(text,/无组件源码/);
  assert.doesNotMatch(text,/old.tsx|undefined/);
  assert.equal(buildPlanInstruction({...options, suite:null}), "");
  assert.equal(buildPlanInstruction({...options, effects:[describeEffect(item,{})]}), "");
});
