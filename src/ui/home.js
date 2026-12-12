/* Home screen: quiz cards, stats, share modal with QR, import/export */

import { state, saveState, allQuizzes, uid, statsFor } from "../store.js";
import { STYLES, GAME_MODES, TIMER_OPTS } from "../data.js";
import { encodeQuizShare, decodeQuizShare, shareUrlFor, codeFromText } from "../core/share.js";
import { $, esc, toast, shuffle, showScreen } from "./dom.js";
import { openQuizSetup } from "./quiz.js";
import { openEditor } from "./editor.js";

export function renderHome() {
  const grid = $("quiz-grid");
  grid.innerHTML = "";
  for (const q of allQuizzes()) {
    const card = document.createElement("div");
    card.className = "quiz-card card";
    const catInfo = {};
    q.features.forEach(f => catInfo[f.cat] = (catInfo[f.cat] || 0) + 1);
    const catTxt = Object.keys(catInfo).map(k => (CAT_ICON[k] || "📍") + " " + catInfo[k]).join(" · ");
    const st = statsFor(q.id);
    card.innerHTML =
      '<span class="badge">' + (q.builtin ? "wbudowany" : "własny") + "</span>" +
      '<div class="qhead"><span class="qicon">' + (q.icon || "🗺️") + "</span>" +
      '<div><div class="qname">' + esc(q.name) + "</div>" +
      '<div class="qmeta">' + q.features.length + " miejsc · " + catTxt + "</div></div></div>" +
      (st ? '<div class="qstat">🏆 rekord: ' + st.best + "% · " + st.plays + " gier · ostatnio: " + st.last + "%</div>" : "") +
      '<div class="qactions">' +
      '<button class="btn small" data-act="play">Graj ▶</button>' +
      (q.builtin ? "" :
        '<button class="btn ghost small" data-act="edit">✏️</button>' +
        '<button class="btn ghost small" data-act="share">🔗</button>' +
        '<button class="btn ghost small" data-act="dup">⧉</button>' +
        '<button class="btn danger small" data-act="del">🗑</button>') +
      "</div>";
    card.querySelector('[data-act="play"]').onclick = () => openQuizSetup(q.id);
    if (!q.builtin) {
      card.querySelector('[data-act="edit"]').onclick = () => openEditor(q.id);
      card.querySelector('[data-act="share"]').onclick = () => shareQuiz(q);
      card.querySelector('[data-act="dup"]').onclick = () => {
        const copy = JSON.parse(JSON.stringify(q));
        copy.id = uid(); copy.name = q.name + " (kopia)"; copy.builtin = false;
        state.quizzes.push(copy); saveState(); renderHome();
        toast("Skopiowano quiz – możesz go edytować.");
      };
      card.querySelector('[data-act="del"]').onclick = () => {
        if (!confirm("Usunąć quiz „" + q.name + "”?")) return;
        state.quizzes = state.quizzes.filter(x => x.id !== q.id);
        saveState(); renderHome();
      };
    }
    grid.appendChild(card);
  }
  const add = document.createElement("div");
  add.className = "newquiz card";
  add.innerHTML = '<span class="plus">＋</span><b>Nowy quiz</b>' +
    '<span style="color:var(--ink-dim);font-size:0.83rem">klikaj mapę, szukaj w OSM,<br>generuj zestawy miejsc</span>';
  add.onclick = () => openEditor(null);
  grid.appendChild(add);
}

const CAT_ICON = {miasto: "🏙️", gora: "🏔️", rzeka: "💧", woda: "🏞️", region: "🌾", inne: "📍"};

/* ---------- sharing ---------- */
async function shareQuiz(q) {
  try {
    const code = await encodeQuizShare(q);
    const url = shareUrlFor(code);
    const canQr = url.length <= 2500;
    let qrHTML = "";
    if (canQr) {
      const QR = await import("qrcode");
      const dataUrl = await QR.toDataURL(url, {width: 220, margin: 1});
      qrHTML = '<img src="' + dataUrl + '" alt="Kod QR" class="qrimg">';
    } else {
      qrHTML = '<div class="qmeta">Kod QR niedostępny – quiz jest zbyt duży. Użyj linku.</div>';
    }
    const { openModal } = await import("./dom.js");
    openModal("🔗 Udostępnij quiz: " + q.name,
      "<p style='margin-bottom:10px;font-size:0.9rem'>Odbiorca otwiera link – quiz doda się mu automatycznie.</p>" +
      '<textarea class="sharelink" id="share-link" readonly>' + esc(url) + "</textarea>" +
      '<div style="display:flex;gap:8px;justify-content:center;margin:10px 0">' +
      '<button class="btn small" id="share-copy">📋 Kopiuj link</button></div>' + qrHTML);
    document.getElementById("share-copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        toast("🔗 Link skopiowany do schowka!");
      } catch (e) {
        document.getElementById("share-link").select();
        toast("Zaznaczono link – skopiuj go ręcznie (Ctrl+C).");
      }
    };
  } catch (e) {
    toast("Nie udało się wygenerować linku.", true);
  }
}

export async function importShared(code, quiet) {
  try {
    const q = await decodeQuizShare(code);
    q.id = uid();
    state.quizzes.push(q);
    saveState();
    renderHome();
    toast("📨 Dodano udostępniony quiz: <b>" + esc(q.name) + "</b> (" + q.features.length + " miejsc)");
  } catch (e) {
    if (!quiet) toast("Nie udało się odczytać kodu quizu.", true);
  }
}

export async function importFromHash() {
  const m = location.hash.match(/^#q=([A-Za-z0-9\-_]+)$/);
  if (!m) return;
  history.replaceState(null, "", location.pathname);
  await importShared(m[1]);
}

export function importFromPaste() {
  const code = prompt("Wklej link lub kod quizu (część po #q=):");
  if (!code) return;
  importShared(codeFromText(code));
}

/* ---------- selects on home ---------- */
export function initHomeControls() {
  const styleSel = $("home-style");
  for (const k in STYLES) {
    const o = document.createElement("option");
    o.value = k; o.textContent = STYLES[k].name;
    styleSel.appendChild(o);
  }
  styleSel.value = state.style;
  styleSel.onchange = () => { state.style = styleSel.value; saveState(); };

  const modeSel = $("home-mode");
  for (const k in GAME_MODES) {
    const o = document.createElement("option");
    o.value = k; o.textContent = GAME_MODES[k].label;
    modeSel.appendChild(o);
  }
  modeSel.value = state.mode;
  modeSel.onchange = () => { state.mode = modeSel.value; saveState(); };

  const timerWrap = document.createElement("select");
  timerWrap.id = "home-timer";
  for (const t of TIMER_OPTS) {
    const o = document.createElement("option");
    o.value = t.v; o.textContent = "⏱ " + t.label;
    timerWrap.appendChild(o);
  }
  timerWrap.value = state.timer;
  timerWrap.onchange = () => { state.timer = parseInt(timerWrap.value, 10); saveState(); };
  timerWrap.insertAdjacentHTML("beforebegin", '<label class="lbl">Limit czasu:</label>');
  timerWrap.after(document.querySelector("#home-tools .lbl") ? timerWrap : timerWrap);
  styleSel.parentNode.insertBefore(timerWrap, document.getElementById("btn-export"));
}
