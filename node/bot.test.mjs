import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPlan, FRACTION_EACH, PLAN_SYMBOLS } from "./bot.mjs";

test("plan has exactly 12 orders", () => {
  const plan = buildPlan(100000, "abcd1234");
  assert.equal(plan.length, 12);
  assert.equal(PLAN_SYMBOLS.length, 12);
});

test("symbols are BTC x5, ETH x4, SOL x3 perps only", () => {
  const plan = buildPlan(100000, "abcd1234");
  const count = (s) => plan.filter((o) => o.symbol === s).length;
  assert.equal(count("BTC-PERP.HYPERLIQUID"), 5);
  assert.equal(count("ETH-PERP.HYPERLIQUID"), 4);
  assert.equal(count("SOL-PERP.HYPERLIQUID"), 3);
  for (const o of plan) {
    assert.equal(o.asset_class, "crypto");
    assert.equal(o.time_in_force, "gtc");
    assert.equal(o.side, "buy");
    assert.equal(o.type, "market");
  }
});

test("total fraction is 0.15 of equity", () => {
  const equity = 100000;
  const plan = buildPlan(equity, "abcd1234");
  const total = plan.reduce((sum, o) => sum + Number(o.notional), 0);
  assert.ok(Math.abs(FRACTION_EACH * plan.length - 0.15) < 1e-12);
  assert.ok(Math.abs(total / equity - 0.15) < 1e-9);
  for (const o of plan) assert.equal(Number(o.notional), equity * 0.0125);
});

test("tags follow mf1.<commit8>.<n> for n=1..12", () => {
  const plan = buildPlan(50000, "deadbeef");
  plan.forEach((o, i) => {
    assert.match(o.client_order_id, /^mf1\.[0-9a-f]{8}\.\d+$/);
    assert.equal(o.client_order_id, `mf1.deadbeef.${i + 1}`);
  });
});
