// Dividend accumulation model. Pure functions: no DOM, safe to unit-test.
// Assumptions: constant yield paid monthly, no price change, no fees or FX.

import { GOAL } from "./data.js";

/**
 * Simulate monthly contributions with dividends paid every month.
 * @param {number} monthly   contribution per month (KRW)
 * @param {number} yieldPct  annual dividend yield in percent
 * @param {number} years
 * @param {boolean} reinvest reinvest dividends (after tax) or take them as cash
 * @param {number} taxPct    total withholding rate in percent (0 = pre-tax)
 */
export function simulate(monthly, yieldPct, years, reinvest, taxPct = 0) {
  const r = yieldPct / 100 / 12;
  const keep = 1 - taxPct / 100;
  let asset = 0, principal = 0, cumDiv = 0, goalYear = null;
  for (let i = 1; i <= years * 12; i++) {
    const div = asset * r * keep; // dividend paid this month
    cumDiv += div;
    asset += (reinvest ? div : 0) + monthly;
    principal += monthly;
    if (goalYear === null && asset * r * keep >= GOAL) goalYear = Math.ceil(i / 12);
  }
  return {
    asset,
    principal,
    cumDiv,
    monthlyDiv: asset * r * keep,
    monthlyDivGross: asset * r,
    goalYear,
  };
}

/**
 * Year-by-year asset values for the growth chart, built from the same simulate()
 * the calculator uses, so the chart and the calculator can never disagree.
 */
export function growthSeries({ monthly, yieldPct, years }) {
  const reinvest = [], principal = [];
  for (let y = 0; y <= years; y++) {
    reinvest.push(simulate(monthly, yieldPct, y, true).asset);
    principal.push(simulate(monthly, yieldPct, y, false).asset);
  }
  return { reinvest, principal };
}
