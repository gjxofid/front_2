// Section 1: hero phone mockup (bar chart + count-up).

import { countUp, reduced } from "./utils.js";
import { sampleMonthTotals } from "./data.js";

const BAR_HEIGHTS = [38, 52, 44, 61, 48, 70, 55, 66, 58, 80, 72, 100];

export function initHero() {
  const bars = document.getElementById("heroBars");
  BAR_HEIGHTS.forEach((h, i) => {
    const s = document.createElement("span");
    s.style.height = h + "%";
    s.style.transitionDelay = 300 + i * 45 + "ms";
    bars.appendChild(s);
  });

  // The phone shows March of the sample portfolio, so it matches the calendar section.
  const marchTotal = sampleMonthTotals()[2].total;
  const count = document.getElementById("heroCount");
  window.addEventListener("load", () => {
    document.body.classList.add("loaded");
    setTimeout(() => countUp(count, marchTotal, 1600), reduced ? 0 : 350);
  });
}
