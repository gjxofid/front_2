// Fictional sample data shared by the landing page and the web demo.
// Every number on the page that describes "the sample portfolio" is derived from here,
// so the hero, the calendar section and the feature cards always agree.

export const SAMPLE_HOLDINGS = [
  { name: "배당주 A",      color: "#2FD47A", months: [3, 6, 9, 12],  amount: 186000, country: "KR" },
  { name: "월배당 ETF B",  color: "#F5C451", months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], amount: 41500, country: "KR" },
  { name: "리츠 C",        color: "#6EA8FE", months: [1, 4, 7, 10],  amount: 130300, country: "KR" },
  { name: "해외 배당주 D", color: "#C792EA", months: [2, 5, 8, 11],  amount: 58000, country: "US" },
];

/** Monthly dividend goal used by the feature card, the calculator and the demo (KRW). */
export const GOAL = 1_000_000;

/** Assumptions shared by the growth chart and the calculator's default values. */
export const GROWTH = { monthly: 500_000, yieldPct: 4, years: 20 };

/** Gross dividend of the sample portfolio for each month (index 0 = January). */
export function sampleMonthTotals() {
  return Array.from({ length: 12 }, (_, i) => {
    const m = i + 1;
    const paying = SAMPLE_HOLDINGS.filter((h) => h.months.includes(m));
    return {
      m,
      total: paying.reduce((sum, h) => sum + h.amount, 0),
      dots: paying.map((h) => h.color),
    };
  });
}

export const sampleYearTotal = () =>
  sampleMonthTotals().reduce((sum, x) => sum + x.total, 0);
