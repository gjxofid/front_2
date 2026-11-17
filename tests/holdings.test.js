import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidHolding, netOf, monthly, monthsOf, sampleHoldings, MAX_AMT } from "../js/holdings.js";
import { sampleMonthTotals } from "../js/data.js";

const base = { id: "a", name: "배당주", country: "KR", freq: "q3", month: null, amount: 10000 };

test("valid holding passes", () => {
  assert.equal(isValidHolding(base), true);
  assert.equal(isValidHolding({ ...base, freq: "y", month: 4 }), true);
});

test("tampered or malformed holdings are rejected", () => {
  const bad = [
    null,
    { ...base, name: "" },
    { ...base, name: "   " },
    { ...base, name: "x".repeat(21) },
    { ...base, country: "ZZ" },
    { ...base, country: "toString" }, // inherited property must not count
    { ...base, freq: "weekly" },
    { ...base, freq: "y", month: 13 },
    { ...base, amount: -3 },
    { ...base, amount: 1.5 },
    { ...base, amount: MAX_AMT + 1 },
    { ...base, amount: "1000" },
  ];
  bad.forEach((h) => assert.equal(isValidHolding(h), false, JSON.stringify(h)));
});

test("net amount applies the country's withholding", () => {
  assert.equal(netOf({ ...base, amount: 186000, country: "KR" }), 157356); // x 0.846
  assert.equal(netOf({ ...base, amount: 58000, country: "US" }), 49300);   // x 0.85
  assert.equal(netOf({ ...base, amount: 88000, country: "CN" }), 75328);   // x 0.856
});

test("annual holdings pay only in their month", () => {
  assert.deepEqual(monthsOf({ ...base, freq: "y", month: 7 }), [7]);
});

test("demo sample reproduces the landing page's monthly totals", () => {
  const demo = monthly(sampleHoldings()).map((x) => x.total);
  const page = sampleMonthTotals().map((x) => x.total);
  assert.deepEqual(demo, page);
});

test("monthly net totals add up to gross minus tax", () => {
  const mo = monthly(sampleHoldings());
  const gross = mo.reduce((a, x) => a + x.total, 0);
  const net = mo.reduce((a, x) => a + x.net, 0);
  assert.equal(gross, 1_995_200);
  assert.equal(net, 1_688_868);
});
