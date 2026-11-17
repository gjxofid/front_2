// Dividend withholding tax for a Korean resident (general brokerage account).
//
// Rule used by Korean brokers: tax is first withheld abroad at the local rate.
// If that is below Korea's 14% income tax, the difference is withheld again in Korea,
// plus local income tax of 10% of that difference. At 14% or more, nothing is added.
//
//   domestic extra = max(0, 14 - local) x 1.1
//
// Rates follow the issuer's country of incorporation, not the exchange it lists on.
// Not modelled: comprehensive taxation above KRW 20M/yr of financial income,
// foreign tax credit at filing, ISA/pension accounts,
// the 2026 high-dividend separate-taxation regime.
//
// Sources: Hanwha Investment & Securities and Samsung Securities overseas-stock tax guides.

const KR_INCOME_TAX = 14;
const KR_LOCAL_SURTAX = 0.1;

export const COUNTRIES = {
  KR: { label: "한국", local: 0 },
  US: { label: "미국", local: 15 },       // Korea-US treaty rate
  JP: { label: "일본", local: 15.315 },   // listed shares: 15% + reconstruction surtax (verify on a statement)
  CN: { label: "중국", local: 10 },
  SG: { label: "싱가포르", local: 0 },    // no local dividend withholding
};

const round3 = (n) => Math.round(n * 1000) / 1000;

/** @returns {{local:number, domestic:number, total:number}} rates in percent */
export function taxOf(code) {
  const c = COUNTRIES[code] ?? COUNTRIES.KR;
  const domestic = round3(Math.max(0, KR_INCOME_TAX - c.local) * (1 + KR_LOCAL_SURTAX));
  return { local: c.local, domestic, total: round3(c.local + domestic) };
}

/** 15.315 -> "15.315%", 4.4 -> "4.4%" */
export const pct = (n) => round3(n) + "%";
