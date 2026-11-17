// Holding model for the web demo. Pure functions: no DOM.
//
// Holding = { id, name, country, freq, month, amount }
//   freq:   "m" monthly | "q1" Jan/Apr/Jul/Oct | "q2" Feb/May/Aug/Nov | "q3" Mar/Jun/Sep/Dec
//           "h" Jun/Dec | "y" once a year in `month`
//   amount: gross amount per payment in KRW (integer)

import { COUNTRIES, taxOf } from "./tax.js";
import { SAMPLE_HOLDINGS } from "./data.js";

export const FREQ = {
  m: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  q1: [1, 4, 7, 10],
  q2: [2, 5, 8, 11],
  q3: [3, 6, 9, 12],
  h: [6, 12],
};
const FREQ_LABEL = { m: "매월", q1: "1·4·7·10월", q2: "2·5·8·11월", q3: "3·6·9·12월", h: "6·12월" };

export const MAX_HOLD = 30;
export const MAX_AMT = 100_000_000;

export const monthsOf = (h) => (h.freq === "y" ? [h.month] : FREQ[h.freq]);
export const freqText = (h) => (h.freq === "y" ? h.month + "월 (연 1회)" : FREQ_LABEL[h.freq]);

/** Reject anything malformed or tampered with in storage. */
export function isValidHolding(h) {
  return !!h &&
    typeof h.name === "string" && h.name.trim() !== "" && h.name.length <= 20 &&
    Object.prototype.hasOwnProperty.call(COUNTRIES, h.country) &&
    (!!FREQ[h.freq] || (h.freq === "y" && h.month >= 1 && h.month <= 12)) &&
    Number.isInteger(h.amount) && h.amount > 0 && h.amount <= MAX_AMT;
}

/** Amount actually received after withholding tax, rounded to the won. */
export const netOf = (h) => Math.round(h.amount * (1 - taxOf(h.country).total / 100));

/** Per-month totals for a list of holdings (index 0 = January). */
export function monthly(list) {
  return Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    const items = list.filter((h) => monthsOf(h).includes(m));
    return {
      m,
      items,
      total: items.reduce((sum, h) => sum + h.amount, 0),
      net: items.reduce((sum, h) => sum + netOf(h), 0),
    };
  });
}

/** The landing page's sample portfolio, converted to demo holdings. */
export function sampleHoldings() {
  return SAMPLE_HOLDINGS.map((h, i) => {
    const freq = h.months.length === 12 ? "m" : h.months[0] === 1 ? "q1" : h.months[0] === 2 ? "q2" : "q3";
    return { id: "s" + i, name: h.name, country: h.country, freq, month: null, amount: h.amount };
  });
}
