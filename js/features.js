// Section 5: feature cards (bento). Each card animates once when it scrolls into view.

import { reduced, countUp, SVG_NS } from "./utils.js";
import { GOAL, sampleYearTotal } from "./data.js";

const SECTORS = [
  { name: "리츠", pct: 30, color: "#6EA8FE" },
  { name: "금융", pct: 25, color: "#2FD47A" },
  { name: "통신", pct: 20, color: "#F5C451" },
  { name: "에너지", pct: 15, color: "#C792EA" },
  { name: "기타", pct: 10, color: "#8A948F" },
];

export function initFeatures() {
  // donut: one circle per sector, offset by the sectors before it (pathLength = 100)
  const segG = document.getElementById("donutSegs");
  let acc = 0;
  const segs = SECTORS.map((sc, i) => {
    const c = document.createElementNS(SVG_NS, "circle");
    c.setAttribute("class", "seg");
    c.setAttribute("cx", 21); c.setAttribute("cy", 21); c.setAttribute("r", 15.9155);
    c.setAttribute("pathLength", 100); c.setAttribute("stroke", sc.color);
    c.style.strokeDashoffset = -acc;
    c.style.transitionDelay = 200 + i * 120 + "ms";
    segG.appendChild(c);
    acc += sc.pct;
    return { el: c, pct: sc.pct };
  });
  document.getElementById("donutLegend").innerHTML = SECTORS
    .map((sc) => `<span><i style="background:${sc.color}"></i>${sc.name} ${sc.pct}%</span>`).join("");

  // goal card: monthly average of the sample portfolio, so it matches the calendar section
  const avgMonthly = sampleYearTotal() / 12;
  const goalPct = (avgMonthly / GOAL) * 100;
  const goalBar = document.getElementById("goalBar");
  const goalNow = document.getElementById("goalNow");
  goalBar.setAttribute("aria-valuenow", goalPct.toFixed(1));

  function play(card) {
    if (card.classList.contains("c-donut")) {
      segs.forEach((s) => { s.el.style.strokeDasharray = `${s.pct - 0.6} ${100 - s.pct + 0.6}`; });
    }
    if (card.classList.contains("c-goal")) {
      goalBar.firstElementChild.style.width = goalPct.toFixed(1) + "%";
      countUp(goalNow, avgMonthly, 1200, "₩");
    }
  }

  const cards = document.querySelectorAll(".bento .card");
  if (reduced || !("IntersectionObserver" in window)) {
    cards.forEach(play);
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { play(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.3 });
  cards.forEach((c) => io.observe(c));
}
