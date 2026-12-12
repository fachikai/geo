/* Home screen: quiz cards, stats, share modal with QR, import/export */

import { state, saveState, allQuizzes, uid, statsFor, dueReviewCount } from "../store.js";
import { STYLES, GAME_MODES, TIMER_OPTS } from "../data.js";
import { encodeQuizShare, decodeQuizShare, shareUrlFor, codeFromText } from "../core/share.js";
import { $, esc, toast, shuffle, showScreen } from "./dom.js";
import { openQuizSetup, openStudySetup } from "./quiz.js";
import { openEditor } from "./editor.js";

let repositoryMaps = [];
let repositoryLoadFailed = false;

export function renderHome() {
  const grid = $("quiz-grid");
  grid.innerHTML = "";
  for (const q of allQuizzes()) {
    const card = document.createElement("div");
    card.className = "quiz-card card" + (q.id === "builtin" ? " featured-quiz" : "");
    const catInfo = {};
    q.features.forEach(f => catInfo[f.cat] = (catInfo[f.cat] || 0) + 1);
    const catTxt = Object.keys(catInfo).map(k => (CAT_ICON[k] || "📍") + " " + catInfo[k]).join(" · ");
    const st = statsFor(q.id);
    const due = dueReviewCount(q.id, q.features);
    const topicCount = Object.keys(catInfo).length;
    card.innerHTML =
      (q.id === "builtin" ? '<span class="featured-caption">PLAN NA DZIŚ · KARTKÓWKA</span>' : "") +
      '<span class="badge">' + (q.builtin ? "wbudowany" : "własny") + "</span>" +
      '<div class="qhead"><span class="qicon">' + (q.icon || "🗺️") + "</span>" +
      '<div><div class="qname">' + esc(q.name) + "</div>" +
      '<div class="qmeta">' + q.features.length + " miejsc · " +
      (q.id === "builtin" ? topicCount + " tematów" : catTxt) + "</div></div></div>" +
      (q.id === "builtin"
        ? '<p class="featured-description">Wyspy, zatoki, krainy geograficzne, góry i rzeki — cały zakres z notatek w jednym miejscu.</p>'
        : "") +
      '<div class="qreview">📚 ' + due + " " +
      (due === 1 ? "fiszka do nauki" : due % 10 >= 2 && due % 10 <= 4 && (due % 100 < 12 || due % 100 > 14)
        ? "fiszki do nauki" : "fiszek do nauki") + "</div>" +
      (st ? '<div class="qstat">🏆 rekord: ' + st.best + "% · " + st.plays + " gier · ostatnio: " + st.last + "%</div>" : "") +
      '<div class="qactions">' +
      '<button class="btn ghost small" data-act="study">📚 Ucz się</button>' +
      '<button class="btn small" data-act="play">Graj ▶</button>' +
      (q.builtin ? "" :
        '<button class="btn ghost small" data-act="edit">✏️</button>' +
        '<button class="btn ghost small" data-act="share">🔗</button>' +
        '<button class="btn ghost small" data-act="publish" title="Eksportuj mapę do repozytorium">📦 Repo</button>' +
        '<button class="btn ghost small" data-act="dup">⧉</button>' +
        '<button class="btn danger small" data-act="del">🗑</button>') +
      "</div>";
    card.querySelector('[data-act="play"]').onclick = () => openQuizSetup(q.id);
    card.querySelector('[data-act="study"]').onclick = () => openStudySetup(q.id);
    if (!q.builtin) {
      card.querySelector('[data-act="edit"]').onclick = () => openEditor(q.id);
      card.querySelector('[data-act="share"]').onclick = () => shareQuiz(q);
      card.querySelector('[data-act="publish"]').onclick = () => downloadMapPackage(q);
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
  const builtin = allQuizzes().find(q => q.id === "builtin");
  if (builtin) {
    $("hero-place-count").textContent = builtin.features.length;
    $("hero-topic-count").textContent = new Set(builtin.features.map(f => f.cat)).size;
    $("hero-due-count").textContent = dueReviewCount(builtin.id, builtin.features);
  }
  $("btn-hero-study").onclick = () => openStudySetup("builtin");
  $("btn-hero-test").onclick = () => openQuizSetup("builtin");
  renderMapRepository();
}

const CAT_ICON = {
  miasto: "🏙️", wyspa: "🏝️", polwysep: "🧭", zatoka: "🌊", pojezierze: "🛶",
  nizina: "🌱", wyzyna: "⛰️", kotlina: "🗻", gora: "🏔️", rzeka: "💧",
  woda: "🏞️", region: "🌾", inne: "📍"
};

function renderMapRepository() {
  const grid = $("repository-grid");
  if (!grid) return;
  const query = $("repository-search").value.trim().toLocaleLowerCase("pl");
  const matches = repositoryMaps.filter(map =>
    [map.name, map.description, map.creator, ...(map.tags || [])]
      .some(value => String(value || "").toLocaleLowerCase("pl").includes(query))
  );
  grid.innerHTML = "";
  if (repositoryLoadFailed) {
    grid.innerHTML = '<p class="repository-empty">Nie udało się wczytać repozytorium. Odśwież stronę, aby spróbować ponownie.</p>';
    return;
  }
  if (!matches.length) {
    grid.innerHTML = '<p class="repository-empty">' +
      (repositoryMaps.length ? "Nie znaleziono pasujących map." : "Repozytorium jest puste — wyeksportuj własną mapę i zgłoś ją na GitHubie.") +
      "</p>";
    return;
  }
  for (const map of matches) {
    const card = document.createElement("article");
    card.className = "repository-card card";
    card.innerHTML =
      '<div class="repository-card-head"><span class="qicon">' + esc(map.icon || "🗺️") + "</span>" +
      '<div><h3>' + esc(map.name) + '</h3><span class="qmeta">' +
      map.features.length + " miejsc · " + esc(map.creator || "Społeczność") +
      "</span></div></div>" +
      '<p class="repository-description">' + esc(map.description || "Mapa społeczności GeoLekcji.") + "</p>" +
      '<button class="btn small" data-act="add-map">Dodaj do moich map</button>';
    card.querySelector('[data-act="add-map"]').onclick = () => {
      const copy = JSON.parse(JSON.stringify(map));
      copy.id = uid();
      copy.builtin = false;
      copy.repositoryId = map.repositoryId;
      state.quizzes.push(copy);
      saveState();
      renderHome();
      toast("Dodano mapę „" + esc(copy.name) + "” do Twoich quizów.");
    };
    grid.appendChild(card);
  }
}

async function loadMapRepository() {
  try {
    const response = await fetch("./maps/index.json");
    if (!response.ok) throw new Error("Map repository request failed: " + response.status);
    const index = await response.json();
    if (index.version !== 1 || !Array.isArray(index.maps)) throw new Error("Invalid map repository index");
    const maps = await Promise.all(index.maps.map(async entry => {
      if (!entry || !/^[a-z0-9-]+\.json$/.test(entry.file || "")) {
        throw new Error("Invalid map repository entry");
      }
      const mapResponse = await fetch("./maps/" + entry.file);
      if (!mapResponse.ok) throw new Error("Map download failed: " + entry.file);
      const map = await mapResponse.json();
      if (!map || !Array.isArray(map.features) || !map.features.length ||
          typeof map.name !== "string" || typeof map.description !== "string") {
        throw new Error("Invalid map package: " + entry.file);
      }
      return {...map, repositoryId: entry.id, builtin: true};
    }));
    repositoryMaps = maps;
    const mapLabel = maps.length === 1 ? "mapa opublikowana" :
      maps.length % 10 >= 2 && maps.length % 10 <= 4 && (maps.length % 100 < 12 || maps.length % 100 > 14)
        ? "mapy opublikowane" : "map opublikowanych";
    $("repository-status").textContent = maps.length + " " + mapLabel;
  } catch (error) {
    console.error("Map repository could not be loaded.", error);
    repositoryLoadFailed = true;
    $("repository-status").textContent = "Repozytorium map jest chwilowo niedostępne.";
  }
  renderMapRepository();
}

function downloadMapPackage(q) {
  const map = {
    name: q.name,
    icon: q.icon || "🗺️",
    description: "Mapa społeczności GeoLekcji.",
    creator: "Społeczność GeoLekcji",
    features: q.features
  };
  const blob = new Blob([JSON.stringify(map, null, 2)], {type: "application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = (q.name || "mapa").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".json";
  a.click();
  URL.revokeObjectURL(url);
  toast("Pobrano paczkę mapy. Dodaj plik do public/maps i zgłoś pull request.");
}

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
  $("repository-search").addEventListener("input", renderMapRepository);
  loadMapRepository();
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
  const timerLabel = document.createElement("label");
  timerLabel.className = "lbl";
  timerLabel.textContent = "Limit czasu:";
  styleSel.parentNode.insertBefore(timerLabel, document.getElementById("btn-export"));
  styleSel.parentNode.insertBefore(timerWrap, document.getElementById("btn-export"));
}
