// Section 6: dividend calculator.

import { won, korMoney } from "./utils.js";
import { GROWTH } from "./data.js";
import { simulate } from "./finance.js";
import { COUNTRIES, taxOf, pct } from "./tax.js";

export function initCalculator() {
  const $ = (id) => document.getElementById(id);
  const inM = $("inMonthly"), inY = $("inYield"), inN = $("inYears"), inR = $("inReinvest"), inT = $("inTax");

  // defaults come from the same assumptions as the growth chart
  inM.value = GROWTH.monthly;
  inY.value = GROWTH.yieldPct;
  inN.value = GROWTH.years;

  const setFill = (el) => el.style.setProperty("--fill", ((el.value - el.min) / (el.max - el.min)) * 100 + "%");

  function calc() {
    const m = +inM.value, y = +inY.value, n = +inN.value;
    [inM, inY, inN].forEach(setFill);
    $("oMonthly").textContent = korMoney(m);
    $("oYield").textContent = y.toFixed(1) + "%";
    $("oYears").textContent = n + "년";

    const taxed = inT.value !== "none";
    const rate = taxed ? taxOf(inT.value).total : 0;
    const res = simulate(m, y, n, inR.checked, rate);

    $("oPeriodLabel").textContent = `${n}년 후 예상 월 배당` +
      (taxed ? ` (세후 · ${COUNTRIES[inT.value].label} ${pct(rate)})` : " (세전)");
    $("oMonthlyDiv").textContent = korMoney(res.monthlyDiv);
    $("oSub").textContent = taxed
      ? `세전 ${won(res.monthlyDivGross)}원 − 세금 ${won(res.monthlyDivGross - res.monthlyDiv)}원`
      : `연간 약 ${korMoney(res.monthlyDiv * 12)}`;
    $("oPrincipal").textContent = korMoney(res.principal);
    $("oAsset").textContent = korMoney(res.asset);
    $("oCumDiv").textContent = korMoney(res.cumDiv);
    $("oGoal").textContent = res.goalYear ? `${res.goalYear}년차 달성` : `${n}년 내 미달성`;
  }

  [inM, inY, inN, inR, inT].forEach((el) => {
    el.addEventListener("input", calc);
    el.addEventListener("change", calc);
  });
  calc();
}
