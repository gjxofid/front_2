// Web demo (#demo): home / calendar / holdings tabs.
// Talks to storage only through the adapter passed in (see storage.js).

import { won, esc } from "./utils.js";
import { GOAL } from "./data.js";
import { COUNTRIES, taxOf, pct } from "./tax.js";
import { MAX_HOLD, MAX_AMT, freqText, netOf, monthly, sampleHoldings } from "./holdings.js";

const PALETTE = ["#2FD47A", "#F5C451", "#6EA8FE", "#C792EA", "#FF8A65", "#4DD0E1", "#F48FB1", "#AED581"];
const PRESETS = [
  { name: "미국 배당주 E", country: "US", freq: "q3", amount: 52000 },
  { name: "월배당 ETF F", country: "KR", freq: "m", amount: 23000 },
  { name: "중국 배당주 G", country: "CN", freq: "y", month: 7, amount: 88000 },
  { name: "일본 배당주 H", country: "JP", freq: "h", amount: 40000 },
];

export function initDemo({ store }) {
  const $ = (id) => document.getElementById(id);
  let state = [];
  let selMonth = new Date().getMonth() + 1;
  let toastTimer;

  function toast(msg) {
    const el = $("toastMsg");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  /* ---------- rendering ---------- */
  function renderHome() {
    const p = $("panel-home");
    if (!state.length) {
      p.innerHTML = '<div class="empty">아직 추가한 종목이 없어요.<br><button class="btn btn-primary btn-sm" data-go="hold">종목 추가하러 가기</button></div>';
      return;
    }
    const mo = monthly(state);
    const yearNet = mo.reduce((a, x) => a + x.net, 0);
    const yearGross = mo.reduce((a, x) => a + x.total, 0);
    const now = new Date().getMonth() + 1;
    const cur = mo[now - 1];
    const goalP = Math.min((yearNet / 12 / GOAL) * 100, 100).toFixed(1);

    const upcoming = [];
    for (let k = 0; k < 12 && upcoming.length < 3; k++) {
      const mm = ((now - 1 + k) % 12) + 1;
      mo[mm - 1].items.forEach((h) => { if (upcoming.length < 3) upcoming.push({ m: mm, h }); });
    }

    p.innerHTML =
      `<div class="kpi"><small>${now}월 예상 실수령 (세후)</small><div class="big num">₩${won(cur.net)}</div>` +
      `<small class="num">세전 ₩${won(cur.total)} · 세금 ₩${won(cur.total - cur.net)}</small></div>` +
      '<div class="kpi-row">' +
        `<div><small>연간 실수령</small><b class="num">₩${won(yearNet)}</b></div>` +
        `<div><small>연간 세금 (국가별)</small><b class="num" style="color:var(--danger)">₩${won(yearGross - yearNet)}</b></div>` +
      "</div>" +
      `<small style="font-size:12px;color:var(--muted)">월 배당 목표 ₩1,000,000 (세후 월평균 기준) · ${goalP}%</small>` +
      `<div class="goalbar" style="margin-top:8px" role="progressbar" aria-label="월 배당 목표 달성률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${goalP}"><span style="width:${goalP}%"></span></div>` +
      '<h4>다가오는 배당 (세후)</h4><div class="next-list">' +
      upcoming.map((u) =>
        `<div class="next-item"><div>${esc(u.h.name)}<small>${u.m}월 지급${u.m === now ? " · 이번 달" : ""} · ${COUNTRIES[u.h.country].label} ${pct(taxOf(u.h.country).total)}</small></div><b class="num">₩${won(netOf(u.h))}</b></div>`
      ).join("") +
      "</div>";
  }

  function taxLine(h) {
    const t = taxOf(h.country);
    if (h.country === "KR") return "국내 " + pct(t.total);
    return `${COUNTRIES[h.country].label} 현지 ${pct(t.local)}` + (t.domestic ? ` + 국내 ${pct(t.domestic)}` : " · 국내 추가 없음");
  }

  function renderCal() {
    const p = $("panel-cal");
    if (!state.length) { p.innerHTML = '<div class="empty">종목을 추가하면 캘린더가 채워져요.</div>'; return; }
    const mo = monthly(state);
    const nonzero = mo.filter((x) => x.net > 0).map((x) => x.net);
    const minT = nonzero.length ? Math.min(...nonzero) : 0;
    const maxT = Math.max(...mo.map((x) => x.net));

    let html = '<div class="dmonths">' + mo.map((x) => {
      const cls = "dmonth" + (x.m === selMonth ? " sel" : "") +
        (x.net === 0 ? " zero" : x.net === minT && minT < maxT ? " low" : "");
      return `<button class="${cls}" data-m="${x.m}" aria-pressed="${x.m === selMonth}"><span class="m">${x.m}월</span><span class="v num">${x.net ? "₩" + won(x.net) : "없음"}</span></button>`;
    }).join("") + "</div>";

    const cur = mo[selMonth - 1];
    const small = 'style="display:block;color:var(--muted);font-size:11px"';
    html += `<div class="month-detail" aria-live="polite"><b>${selMonth}월 상세 (세후)</b>` +
      (cur.items.length
        ? cur.items.map((h) =>
            `<div class="row"><span>${esc(h.name)}<small ${small}>${taxLine(h)}</small></span>` +
            `<span class="num" style="text-align:right">₩${won(netOf(h))}<small ${small}>세전 ₩${won(h.amount)}</small></span></div>`
          ).join("") + `<div class="row"><b>합계</b><b class="num">₩${won(cur.net)}</b></div>`
        : '<div class="row"><span style="color:var(--muted)">이 달에는 배당이 없어요</span></div>') +
      "</div>";
    if (minT && minT < maxT) html += '<p class="note" style="margin-top:10px">금액은 세후 기준 · 빨간 테두리: 배당이 가장 적은 달</p>';
    p.innerHTML = html;
  }

  function renderHold() {
    $("holdList").innerHTML = state.length
      ? state.map((h, i) =>
          `<div class="hold"><span class="sw" style="background:${PALETTE[i % PALETTE.length]}"></span>` +
          `<div class="info"><b>${esc(h.name)}</b><small>${COUNTRIES[h.country].label} · ${freqText(h)} · 세율 ${pct(taxOf(h.country).total)}</small></div>` +
          `<span class="amt num" style="text-align:right">₩${won(netOf(h))}<small style="display:block;color:var(--muted);font-size:11px;font-weight:400">세전 ₩${won(h.amount)}</small></span>` +
          `<button class="icon-btn" data-del="${esc(h.id)}" aria-label="${esc(h.name)} 삭제">✕</button></div>`
        ).join("")
      : '<div class="empty" style="padding:24px">보유 종목이 없어요. 아래에서 추가해 보세요.</div>';
    $("presetChips").innerHTML = PRESETS
      .map((pr, i) => `<button class="chip" type="button" data-preset="${i}">+ ${pr.name}</button>`).join("");
  }

  function renderAll() { renderHome(); renderCal(); renderHold(); }

  /* ---------- tabs (roving tabindex, arrow keys) ---------- */
  const tabs = [...document.querySelectorAll(".app-tabs [role=tab]")];
  function selectTab(id, focus) {
    tabs.forEach((t) => {
      const on = t.id === "tab-" + id;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !on;
      if (on && focus) t.focus();
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t.id.slice(4)));
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      selectTab(next.id.slice(4), true);
      e.preventDefault();
    });
  });

  /* ---------- data actions ---------- */
  const refresh = () => store.list().then((list) => { state = list ?? []; renderAll(); });

  function addHolding(h) {
    if (state.length >= MAX_HOLD) {
      toast(`종목은 최대 ${MAX_HOLD}개까지 추가할 수 있어요`);
      return Promise.resolve(false);
    }
    return store.add(h).then(refresh).then(() => true)
      .catch(() => { toast("저장하지 못했어요. 다시 시도해 주세요"); return false; });
  }

  /* ---------- add form ---------- */
  const fName = $("fName"), fFreq = $("fFreq"), fMonth = $("fMonth"), fAmt = $("fAmt"), fCountry = $("fCountry");
  for (let m = 1; m <= 12; m++) fMonth.add(new Option(m + "월", m));
  fMonth.value = 4;
  fFreq.addEventListener("change", () => { $("fMonthWrap").hidden = fFreq.value !== "y"; });
  fAmt.addEventListener("input", () => {
    const digits = fAmt.value.replace(/[^0-9]/g, "").replace(/^0+/, "").slice(0, 9);
    fAmt.value = digits ? (+digits).toLocaleString("ko-KR") : "";
  });
  function setErr(input, errId, msg) {
    $(errId).textContent = msg;
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  $("addForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = fName.value.trim();
    const amt = parseInt(fAmt.value.replace(/[^0-9]/g, ""), 10);
    let ok = true;
    if (!name) { setErr(fName, "eName", "종목 이름을 입력해 주세요."); ok = false; }
    else if (state.some((h) => h.name === name)) { setErr(fName, "eName", "이미 추가된 이름이에요."); ok = false; }
    else setErr(fName, "eName", "");
    if (!amt) { setErr(fAmt, "eAmt", "1회 지급액을 입력해 주세요."); ok = false; }
    else if (amt > MAX_AMT) { setErr(fAmt, "eAmt", "1억 원 이하로 입력해 주세요."); ok = false; }
    else setErr(fAmt, "eAmt", "");
    if (!ok) { (document.querySelector('.add-form [aria-invalid="true"]') ?? fName).focus(); return; }

    const h = {
      name,
      country: fCountry.value,
      freq: fFreq.value,
      month: fFreq.value === "y" ? +fMonth.value : null,
      amount: amt,
    };
    addHolding(h).then((done) => {
      if (!done) return;
      fName.value = ""; fAmt.value = "";
      toast(name + " 추가됨 · 캘린더에 반영했어요");
      fName.focus();
    });
  });

  /* ---------- delegated clicks ---------- */
  $("demo-view").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.del) {
      const h = state.find((x) => x.id === t.dataset.del);
      if (h) store.remove(h.id).then(refresh).then(() => toast(h.name + " 삭제됨"));
    } else if (t.dataset.preset) {
      const pr = PRESETS[+t.dataset.preset];
      if (state.some((h) => h.name === pr.name)) { toast("이미 추가된 종목이에요"); return; }
      addHolding({ name: pr.name, country: pr.country, freq: pr.freq, month: pr.month ?? null, amount: pr.amount })
        .then((done) => { if (done) toast(pr.name + " 추가됨"); });
    } else if (t.dataset.m) {
      selMonth = +t.dataset.m;
      renderCal();
      document.querySelector(`.dmonth[data-m="${selMonth}"]`)?.focus();
    } else if (t.dataset.go) {
      selectTab(t.dataset.go, true);
    } else if (t.id === "resetSample") {
      store.replaceAll(sampleHoldings()).then(refresh).then(() => toast("예시 데이터로 초기화했어요"));
    } else if (t.id === "clearAll") {
      store.replaceAll([]).then(refresh).then(() => toast("모든 종목을 삭제했어요"));
    }
  });

  /* ---------- first load: seed the sample only on a first visit ---------- */
  store.list()
    .then((list) => (list === null ? store.replaceAll(sampleHoldings()) : list))
    .then((list) => {
      state = list;
      renderAll();
      if (!store.persistent) $("storeNote").textContent = "이 브라우저는 저장이 막혀 있어 탭을 닫으면 사라져요";
    });

  return { renderAll };
}
