import { test } from "node:test";
import assert from "node:assert/strict";
import { simulate, growthSeries } from "../js/finance.js";
import { GROWTH } from "../js/data.js";

const close = (a, b, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

test("reinvesting matches the future value of an annuity", () => {
  const { monthly, yieldPct, years } = GROWTH; // 500,000/month, 4%, 20 years
  const r = yieldPct / 100 / 12, n = years * 12;
  const closedForm = (monthly * (Math.pow(1 + r, n) - 1)) / r;
  const res = simulate(monthly, yieldPct, years, true);
  close(res.asset, closedForm);
  assert.equal(Math.round(res.asset / 1e4), 18339); // shown as "1억 8,339만원"
});

test("without reinvesting, assets equal contributions", () => {
  const res = simulate(500_000, 4, 20, false);
  assert.equal(res.asset, 120_000_000);
  assert.equal(res.principal, 120_000_000);
  assert.ok(res.cumDiv > 0);
});

test("tax lowers both the reinvested asset and the monthly dividend", () => {
  const pre = simulate(500_000, 4, 20, true, 0);
  const post = simulate(500_000, 4, 20, true, 15.4);
  assert.ok(post.asset < pre.asset);
  close(post.monthlyDiv, post.monthlyDivGross * (1 - 0.154));
});

test("zero years means nothing yet", () => {
  const res = simulate(500_000, 4, 0, true);
  assert.equal(res.asset, 0);
  assert.equal(res.goalYear, null);
});

test("goal year is the first year the monthly dividend reaches 1,000,000", () => {
  const res = simulate(3_000_000, 8, 30, true);
  assert.ok(res.goalYear !== null);
  const before = simulate(3_000_000, 8, res.goalYear - 1, true);
  assert.ok(before.monthlyDiv < 1_000_000);
});

test("growth chart series come from the same simulate() as the calculator", () => {
  const s = growthSeries(GROWTH);
  assert.equal(s.reinvest.length, GROWTH.years + 1);
  assert.equal(s.reinvest[0], 0);
  assert.equal(s.reinvest[GROWTH.years], simulate(GROWTH.monthly, GROWTH.yieldPct, GROWTH.years, true).asset);
  assert.equal(s.principal[10], 60_000_000);
});
