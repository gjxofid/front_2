import { test } from "node:test";
import assert from "node:assert/strict";
import { taxOf, pct } from "../js/tax.js";

test("domestic stocks: 14% income tax + 1.4% local tax", () => {
  assert.deepEqual(taxOf("KR"), { local: 0, domestic: 15.4, total: 15.4 });
});

test("US: 15% treaty rate is above 14%, so nothing is added in Korea", () => {
  assert.deepEqual(taxOf("US"), { local: 15, domestic: 0, total: 15 });
});

test("Japan: 15.315% is above 14%, so nothing is added in Korea", () => {
  assert.deepEqual(taxOf("JP"), { local: 15.315, domestic: 0, total: 15.315 });
});

test("China: 10% abroad + (14 - 10) x 1.1 = 4.4% in Korea", () => {
  assert.deepEqual(taxOf("CN"), { local: 10, domestic: 4.4, total: 14.4 });
});

test("no local withholding: full 15.4% in Korea", () => {
  assert.deepEqual(taxOf("SG"), { local: 0, domestic: 15.4, total: 15.4 });
});

test("unknown country falls back to domestic rates", () => {
  assert.equal(taxOf("XX").total, 15.4);
});

test("pct formats without float noise", () => {
  assert.equal(pct(4.4000000000000004), "4.4%");
  assert.equal(pct(15.315), "15.315%");
  assert.equal(pct(15), "15%");
});
