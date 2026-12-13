/* GeoLekcja – app bootstrap */

import "leaflet/dist/leaflet.css";
import "./styles.css";
import "./core/sound.js";
import { getMap, setMapStyle, onMapClick } from "./core/map.js";
import { STYLES } from "./data.js";
import { state, saveState } from "./store.js";
import { $, showScreen, toast } from "./ui/dom.js";
import { renderHome, initHomeControls, importFromHash, importFromPaste } from "./ui/home.js";
import { onQuizClick, answerByNumber, replayQuiz, cancelQuiz, quiz } from "./ui/quiz.js";
import { openEditor, initEditor } from "./ui/editor.js";
import { setSound } from "./core/sound.js";

function goHome() {
  cancelQuiz();
  renderHome();
  showScreen("screen-home");
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  $("btn-theme").textContent = state.theme === "dark" ? "🌙" : "☀️";
}
function applySound() {
  setSound(state.sound);
  $("btn-sound").textContent = state.sound ? "🔊" : "🔇";
}

window.addEventListener("DOMContentLoaded", () => {
  if (!window.L && !document.querySelector(".leaflet-container")) {
    /* Leaflet is bundled, so this only fires on very old browsers */
  }

  /* header tools */
  applyTheme();
  applySound();
  $("btn-theme").onclick = () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState(); applyTheme();
  };
  $("btn-sound").onclick = () => {
    state.sound = !state.sound;
    saveState(); applySound();
    toast(state.sound ? "🔊 Dźwięki włączone" : "🔇 Dźwięki wyłączone");
  };
  $("brand").onclick = goHome;
  $("btn-home").onclick = goHome;
  $("btn-quit-quiz").onclick = goHome;
  $("btn-quit-editor").onclick = goHome;
  $("btn-menu").onclick = goHome;
  $("btn-again").onclick = replayQuiz;
  $("modal-close").onclick = () => document.getElementById("modal").classList.add("hidden");
  window.addEventListener("mapstyleerror", () =>
    toast("Nie udało się załadować mapy testowej. Użyto mapy standardowej.", true)
  );
  $("modal").addEventListener("click", e => {
    if (e.target.id === "modal") e.target.classList.add("hidden");
  });

  /* map style selects (quiz + editor share the home default) */
  for (const selId of ["quiz-style", "edit-style"]) {
    const sel = $(selId);
    for (const k in STYLES) {
      const o = document.createElement("option");
      o.value = k; o.textContent = STYLES[k].name;
      sel.appendChild(o);
    }
    sel.value = state.style;
    sel.onchange = () => {
      ["quiz-style", "edit-style"].forEach(id => $(id).value = sel.value);
      setMapStyle(selId === "quiz-style" ? "quiz-map" : "edit-map", sel.value);
    };
  }

  /* quiz map clicks + keyboard 1-4 */
  onMapClick("quiz-map", onQuizClick);
  document.addEventListener("keydown", e => {
    if (e.key >= "1" && e.key <= "4") answerByNumber(parseInt(e.key, 10));
    if (e.key === "Escape") {
      document.getElementById("modal").classList.add("hidden");
      if ($("screen-quiz").classList.contains("active") ||
          $("screen-editor").classList.contains("active")) goHome();
    }
  });

  initHomeControls();
  initEditor();

  /* home tools */
  $("btn-export").onclick = () => {
    const blob = new Blob([JSON.stringify({app: "geo-lekcja", quizzes: state.quizzes}, null, 2)], {type: "application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "geo-lekcja-quizy.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $("btn-import").onclick = () => $("import-file").click();
  $("import-file").onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        const qs = Array.isArray(data) ? data : data.quizzes;
        if (!Array.isArray(qs)) throw new Error("bad format");
        let n = 0;
        for (const q of qs) {
          if (!q || !Array.isArray(q.features)) continue;
          q.id = undefined; /* re-assign below */
          q.id = "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + n;
          q.builtin = false;
          state.quizzes.push(q); n++;
        }
        saveState(); renderHome();
        toast("⬆ Zaimportowano " + n + " quiz(y).");
      } catch (err) {
        toast("Nieprawidłowy plik importu.", true);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };
  $("btn-paste").onclick = importFromPaste;

  /* PWA service worker (production only) */
  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  renderHome();
  showScreen("screen-home");
  importFromHash();
});

/* expose quiz state for debugging */
window.geoLekcja = {get quiz() { return quiz; }};
