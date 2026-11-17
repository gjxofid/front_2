// Entry point: wires every section together and handles the #demo view.

import { reduced } from "./utils.js";
import { initHero } from "./hero.js";
import { initReveal, initScrollScenes } from "./scroll.js";
import { initFeatures } from "./features.js";
import { initCalculator } from "./calculator.js";
import { initFaq } from "./faq.js";
import { initDemo } from "./demo.js";
import { createLocalAdapter } from "./storage.js";
import { isValidHolding, MAX_HOLD } from "./holdings.js";

if (reduced) document.documentElement.classList.add("reduced");

initReveal();
initHero();
const scenes = initScrollScenes();
initFeatures();
initCalculator();
initFaq();

// Swap this adapter for an API-backed one to move the demo to a real backend.
const store = createLocalAdapter("rootfolio-demo-v2", { validate: isValidHolding, max: MAX_HOLD });
const demo = initDemo({ store });

/* ---------- Routing: #demo shows the web demo, any other hash shows the landing page ---------- */
const mainEl = document.getElementById("top");
const demoEl = document.getElementById("demo-view");

function route() {
  const isDemo = location.hash === "#demo";
  mainEl.hidden = isDemo;
  demoEl.hidden = !isDemo;
  document.title = isDemo ? "Rootfolio 웹 체험판" : "Rootfolio — 매달 들어오는 두 번째 월급";
  if (isDemo) { window.scrollTo(0, 0); demo.renderAll(); return; }

  scenes.refresh(); // the chart measured 0px while hidden
  const target = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
  // instant jump: the section was hidden a moment ago, so smooth scrolling would start from the wrong place
  if (target && target !== mainEl) target.scrollIntoView({ behavior: "instant" });
  else if (location.hash === "#top") window.scrollTo({ top: 0, behavior: "instant" });
}

window.addEventListener("hashchange", route);
if (location.hash === "#demo") route();
