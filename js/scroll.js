// Scroll-driven effects: reveal on enter, the sticky dividend calendar (section 3)
// and the scroll-scrubbed growth chart (section 4).

import { reduced, clamp, won, korMoney, SVG_NS } from "./utils.js";
import { SAMPLE_HOLDINGS, GROWTH, sampleMonthTotals } from "./data.js";
import { growthSeries } from "./finance.js";

/* ---------- Reveal ---------- */
export function initReveal() {
  const els = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
  els.forEach((el) => io.observe(el));
}

/** 0 when the section's top reaches the viewport top, 1 when its bottom reaches the viewport bottom. */
function progressOf(el) {
  const r = el.getBoundingClientRect();
  const total = r.height - window.innerHeight;
  if (total <= 0) return 1;
  return clamp(-r.top / total, 0, 1);
}

/* ---------- Section 3: sticky calendar ---------- */
function createCalendar() {
  const section = document.getElementById("calendar");
  const steps = section.querySelectorAll(".step");
  const totalEl = document.getElementById("calTotal");
  const months = sampleMonthTotals();
  const minTotal = Math.min(...months.map((x) => x.total));

  const grid = document.getElementById("months");
  const cells = months.map((mt) => {
    const d = document.createElement("div");
    d.className = "month" + (mt.total === minTotal ? " low-cand" : "");
    d.innerHTML =
      `<span class="m">${mt.m}월</span>` +
      `<div class="dots">${mt.dots.map((c) => `<span class="dot" style="background:${c}"></span>`).join("")}</div>` +
      `<span class="v num">₩${won(mt.total)}</span>`;
    grid.appendChild(d);
    return d;
  });
  document.getElementById("legend").innerHTML = SAMPLE_HOLDINGS
    .map((h) => `<span><i style="background:${h.color}"></i>${h.name}</span>`).join("");

  // 0–0.12: step 1 · 0.12–0.72: months fill in · 0.78+: weakest months highlighted
  function render(p) {
    const shown = Math.round(clamp((p - 0.12) / 0.6, 0, 1) * 12);
    let sum = 0;
    cells.forEach((el, i) => {
      const on = i < shown;
      el.classList.toggle("on", on);
      if (on) sum += months[i].total;
    });
    const lowOn = p >= 0.78;
    cells.forEach((el) => el.classList.toggle("low", lowOn && el.classList.contains("low-cand")));
    totalEl.textContent = "₩" + won(sum);
    const stepIdx = p < 0.12 ? 0 : p < 0.78 ? 1 : 2;
    steps.forEach((s, i) => s.classList.toggle("active", i === stepIdx));
  }
  return { section, render };
}

/* ---------- Section 4: growth chart ---------- */
function createGrowthChart() {
  const section = document.getElementById("growth");
  const { years: YEARS, yieldPct } = GROWTH;
  const series = growthSeries(GROWTH);
  const YMAX = 200_000_000;
  const PR = 16, PT = 20, PB = 40;
  let W, H, PL, lenA = 0, lenB = 0, layout = "";

  const xOf = (yr) => PL + (W - PL - PR) * (yr / YEARS);
  const yOf = (v) => PT + (H - PT - PB) * (1 - v / YMAX);
  const pathOf = (arr) => arr.map((v, i) => (i ? "L" : "M") + xOf(i).toFixed(1) + " " + yOf(v).toFixed(1)).join(" ");

  const $ = (id) => document.getElementById(id);
  const svg = $("chart"), gridY = $("gridY"), axisY = $("axisY"), axisX = $("axisX");
  const lineA = $("lineA"), lineB = $("lineB"), areaA = $("areaA"), headA = $("headA"), clipRect = $("clipRect");
  const yearNow = $("yearNow"), valA = $("valA"), valB = $("valB"), valC = $("valC");

  /** (Re)draw axes and paths for the current width; also keeps text ~13px on screen at any scale. */
  function build() {
    const narrow = svg.clientWidth < 600;
    const key = narrow ? "n" : "w";
    if (key !== layout) {
      layout = key;
      W = narrow ? 600 : 900; H = narrow ? 460 : 380; PL = narrow ? 96 : 70;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      clipRect.setAttribute("height", H);
      gridY.innerHTML = ""; axisY.innerHTML = ""; axisX.innerHTML = "";
      [0, 50_000_000, 100_000_000, 150_000_000, 200_000_000].forEach((v) => {
        const ln = document.createElementNS(SVG_NS, "line");
        ln.setAttribute("x1", PL); ln.setAttribute("x2", W - PR);
        ln.setAttribute("y1", yOf(v)); ln.setAttribute("y2", yOf(v));
        gridY.appendChild(ln);
        const tx = document.createElementNS(SVG_NS, "text");
        tx.setAttribute("x", PL - 12); tx.setAttribute("y", yOf(v) + 4); tx.setAttribute("text-anchor", "end");
        tx.textContent = v === 0 ? "0" : v / 1e8 + "억";
        axisY.appendChild(tx);
      });
      [0, 5, 10, 15, 20].forEach((yr) => {
        const tx = document.createElementNS(SVG_NS, "text");
        tx.setAttribute("x", xOf(yr)); tx.setAttribute("y", H - 12);
        tx.setAttribute("text-anchor", yr === 0 ? "start" : yr === YEARS ? "end" : "middle");
        tx.textContent = yr + "년";
        axisX.appendChild(tx);
      });
      lineA.setAttribute("d", pathOf(series.reinvest));
      lineB.setAttribute("d", pathOf(series.principal));
      areaA.setAttribute("d", `${pathOf(series.reinvest)} L${xOf(YEARS)} ${yOf(0)} L${xOf(0)} ${yOf(0)} Z`);
      lenA = lineA.getTotalLength(); lenB = lineB.getTotalLength();
      lineA.style.strokeDasharray = lenA; lineB.style.strokeDasharray = lenB;
    }
    // the side that limits the drawing (preserveAspectRatio "meet") decides the scale
    const scale = Math.max(W / Math.max(svg.clientWidth, 1), H / Math.max(svg.clientHeight, 1));
    [axisX, axisY].forEach((g) => { g.style.fontSize = Math.min(13 * scale, 30) + "px"; });
    lineA.style.strokeWidth = Math.min(3.5 * scale, 8);
    lineB.style.strokeWidth = Math.min(2.5 * scale, 6);
    headA.setAttribute("r", Math.min(6 * scale, 12));
    headA.setAttribute("stroke-width", Math.min(3 * scale, 6));
  }

  // path length at a given x (binary search; the paths are monotonic in x)
  function lengthAtX(path, total, x) {
    let lo = 0, hi = total;
    for (let k = 0; k < 24; k++) {
      const mid = (lo + hi) / 2;
      if (path.getPointAtLength(mid).x < x) lo = mid; else hi = mid;
    }
    return hi;
  }

  function render(p) {
    const g = clamp((p - 0.08) / 0.8, 0, 1); // hold a little at start and end
    const t = g * YEARS;
    const x = xOf(t);
    const la = lengthAtX(lineA, lenA, x), lb = lengthAtX(lineB, lenB, x);
    lineA.style.strokeDashoffset = lenA - la;
    lineB.style.strokeDashoffset = lenB - lb;
    clipRect.setAttribute("width", x);
    const pt = lineA.getPointAtLength(la);
    headA.setAttribute("cx", pt.x); headA.setAttribute("cy", pt.y);
    headA.style.opacity = g > 0 ? 1 : 0;
    // numbers snap to whole years so the "N년차" label always matches them
    const yr = Math.floor(t + 1e-9);
    const a = series.reinvest[yr];
    yearNow.textContent = yr;
    valA.textContent = korMoney(a);
    valB.textContent = korMoney(series.principal[yr]);
    valC.textContent = korMoney((a * yieldPct) / 100 / 12);
  }
  return { section, build, render };
}

/** Wire both scenes to scroll/resize. Returns refresh() for when the page becomes visible again. */
export function initScrollScenes() {
  const calendar = createCalendar();
  const growth = createGrowthChart();
  let ticking = false;

  function update() {
    ticking = false;
    if (reduced) { calendar.render(1); growth.render(1); return; }
    calendar.render(progressOf(calendar.section));
    growth.render(progressOf(growth.section));
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { growth.build(); onScroll(); });
  growth.build();
  update();

  return { refresh() { growth.build(); update(); } };
}
