// Small shared helpers: formatting, motion preference, count-up animation.

export const SVG_NS = "http://www.w3.org/2000/svg";

export const reduced =
  typeof window !== "undefined" &&
  !!window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/** 1234567.8 -> "1,234,568" */
export const won = (n) => Math.round(n).toLocaleString("ko-KR");

/** 183387313 -> "1억 8,339만원", 611291 -> "61만원" */
export function korMoney(n) {
  n = Math.round(n);
  let eok = Math.floor(n / 1e8);
  let man = Math.round((n % 1e8) / 1e4);
  if (man === 10000) { eok += 1; man = 0; }
  if (eok > 0) return eok + "억 " + (man ? man.toLocaleString("ko-KR") + "만원" : "원");
  if (man > 0) return man.toLocaleString("ko-KR") + "만원";
  return won(n) + "원";
}

/** Escape user text before it goes into innerHTML. */
export function esc(text) {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}

/** Animate a number from 0 to target with ease-out; jumps straight to the end when motion is reduced. */
export function countUp(el, target, duration, prefix = "") {
  if (reduced) { el.textContent = prefix + won(target); return; }
  let start = null;
  const tick = (t) => {
    if (start === null) start = t;
    const p = clamp((t - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = prefix + won(target * eased);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
