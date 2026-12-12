/* Quiz engine: find-on-map, multiple choice, type-the-name + timer */

import { L, getMap, fitToFeatures } from "../core/map.js";
import { CAT_META } from "../data.js";
import { state, recordResult, getQuiz } from "../store.js";
import { distToFeatureKm, featureCenter, normalizeName } from "../core/geo.js";
import { $, esc, showScreen, shuffle, confetti } from "./dom.js";
import { sfx } from "../core/sound.js";

const quiz = {
  set: null, list: [], qi: 0, good: 0, bad: 0, streak: 0, best: 0,
  mistakes: [], cats: null, mode: "find", timer: 0, answering: false,
  layer: null, tHandle: null, tQStart: 0, tTotal: 0, tCount: 0
};

function setStats() {
  $("s-good").textContent = quiz.good;
  $("s-bad").textContent = quiz.bad;
  $("s-fire").textContent = quiz.streak;
  $("streakbox").classList.toggle("hot", quiz.streak >= 3);
}

function setFeedback(kind, html) {
  const fb = $("feedback");
  fb.className = kind || "";
  fb.innerHTML = html || "";
}

function setProgress() {
  $("p-now").textContent = "Pytanie " + Math.min(quiz.qi + 1, quiz.list.length);
  $("p-total").textContent = "z " + quiz.list.length;
  $("p-fill").style.width = (quiz.qi / quiz.list.length * 100) + "%";
}

export function openQuizSetup(quizId) {
  const set = getQuiz(quizId);
  if (!set || !set.features.length) {
    showScreen("screen-quiz");
    setFeedback("bad", "Ten quiz nie ma jeszcze żadnych miejsc.");
    return;
  }
  quiz.set = set;
  quiz.mode = state.mode || "find";
  quiz.timer = state.timer || 0;
  showScreen("screen-quiz");
  const map = getMap("quiz-map");
  if (!map) return;
  if (!quiz.layer) quiz.layer = L.layerGroup().addTo(map);
  quiz.layer.clearLayers();
  fitToFeatures(map, set.features, 0.25);

  $("quiz-tag").textContent = set.name;
  $("question").innerHTML = "Quiz: <span class='hl'>" + esc(set.name) + "</span>";
  $("answer-area").innerHTML = "";
  $("quiz-setup").style.display = "";
  $("setup-title").textContent = "Gotowy?";
  $("timerwrap").style.display = "none";
  $("p-total").textContent = "z " + set.features.length;
  $("p-fill").style.width = "0%";
  $("p-now").textContent = "Gotowy?";

  const cats = [...new Set(set.features.map(f => f.cat))];
  const row = $("quiz-cats");
  row.innerHTML = "";
  const selected = new Set(cats);
  quiz.cats = selected;
  if (cats.length > 1) {
    for (const c of cats) {
      const ch = document.createElement("span");
      ch.className = "chip on";
      ch.innerHTML = (CAT_META[c] ? CAT_META[c].icon : "📍") + " " + (CAT_META[c] ? CAT_META[c].label : c);
      ch.onclick = () => {
        if (selected.has(c)) { selected.delete(c); ch.classList.remove("on"); }
        else { selected.add(c); ch.classList.add("on"); }
      };
      row.appendChild(ch);
    }
  }
  const go = document.createElement("button");
  go.className = "btn small";
  go.textContent = "Start ▶";
  go.onclick = () => {
    if (!selected.size) { setFeedback("bad", "Wybierz przynajmniej jedną kategorię."); return; }
    startRun([...selected]);
  };
  row.appendChild(go);
  const meta = {find: "🔍 Klikaj miejsca na mapie",
                choice: "🧠 Wybierz właściwą nazwę oznaczonego miejsca",
                type: "⌨️ Wpisz nazwę oznaczonego miejsca"}[quiz.mode];
  setFeedback("info", meta + (quiz.timer ? " • limit: " + quiz.timer + " s" : ""));
  setStats();
}

function startRun(cats) {
  quiz.list = shuffle(quiz.set.features.filter(f => cats.includes(f.cat)));
  quiz.qi = 0; quiz.good = 0; quiz.bad = 0; quiz.streak = 0; quiz.best = 0;
  quiz.mistakes = []; quiz.tTotal = 0; quiz.tCount = 0;
  quiz.layer.clearLayers();
  $("quiz-setup").style.display = "none";
  nextQuestion();
}

/* ---------- timer ---------- */
function startTimer() {
  stopTimer();
  if (!quiz.timer) { $("timerwrap").style.display = "none"; return; }
  $("timerwrap").style.display = "";
  const deadline = performance.now() + quiz.timer * 1000;
  let lastWhole = quiz.timer;
  quiz.tHandle = setInterval(() => {
    const left = Math.max(0, deadline - performance.now());
    const whole = Math.ceil(left / 1000);
    $("timer-fill").style.width = (left / (quiz.timer * 1000) * 100) + "%";
    $("timer-left").textContent = whole + " s";
    if (whole !== lastWhole && whole <= 5 && whole > 0) sfx.tick();
    lastWhole = whole;
    if (left <= 0) { stopTimer(); timeUp(); }
  }, 100);
}
function stopTimer() {
  if (quiz.tHandle) { clearInterval(quiz.tHandle); quiz.tHandle = null; }
}
function timeUp() {
  if (!quiz.answering) return;
  quiz.answering = false;
  const f = quiz.list[quiz.qi];
  quiz.bad++; quiz.streak = 0; quiz.mistakes.push(f.name);
  sfx.bad();
  setFeedback("bad", "⏰ <b>Czas minął!</b> To: " + esc(f.name) + factFeedback(f));
  revealAnswer(f, true);
  setStats();
  advance(false);
}

/* ---------- question flow ---------- */
function nextQuestion() {
  if (quiz.qi >= quiz.list.length) return endQuiz();
  const f = quiz.list[quiz.qi];
  const [alat, alon] = featureCenter(f);
  const map = getMap("quiz-map");
  setProgress();
  quiz.answering = true;
  quiz.tQStart = performance.now();
  $("answer-area").innerHTML = "";

  if (quiz.mode === "find") {
    $("question").innerHTML = "Gdzie na mapie jest <span class='hl'>" + esc(f.name) + "</span>?";
    setFeedback("", "👆 Kliknij miejsce na mapie");
    startTimer();
  } else {
    map.flyTo([alat, alon], f.cat === "region" ? 7 : 9, {duration: 0.8});
    L.circleMarker([alat, alon], {radius: 12, color: "#f5b83d", weight: 4, fillOpacity: 0.25})
      .addTo(quiz.layer);
    if (quiz.mode === "choice") {
      $("question").innerHTML = "Jak nazywa się wyróżnione miejsce?";
      renderChoice(f);
    } else {
      $("question").innerHTML = "Jak nazywa się wyróżnione miejsce? Wpisz nazwę:";
      renderType(f);
    }
    setTimeout(startTimer, 850);
  }
}

/* ---------- mode: choice ---------- */
function renderChoice(f) {
  const others = shuffle(quiz.set.features.filter(x => x.name !== f.name)).slice(0, 3);
  const opts = shuffle([f, ...others]);
  const area = $("answer-area");
  area.innerHTML = "";
  opts.forEach((o, i) => {
    const b = document.createElement("button");
    b.className = "optbtn";
    b.innerHTML = "<b>" + (i + 1) + ".</b> " + esc(o.name);
    b.onclick = () => answerChoice(f, o, b);
    area.appendChild(b);
  });
  setFeedback("", "👆 Wybierz odpowiedź (albo klawisz 1–4)");
}

export function answerByNumber(n) {
  if (!quiz.answering || quiz.mode !== "choice") return;
  const btns = $("answer-area").querySelectorAll(".optbtn");
  if (btns[n - 1]) btns[n - 1].click();
}

function answerChoice(f, picked, btn) {
  if (!quiz.answering) return;
  quiz.answering = false;
  stopTimer();
  const ok = picked.name === f.name;
  if (btn) btn.classList.add(ok ? "opt-good" : "opt-bad");
  gradeAnswer(f, ok, ok ? null : "Prawidłowa odpowiedź: <b>" + esc(f.name) + "</b>");
}

/* ---------- mode: type ---------- */
function renderType(f) {
  const area = $("answer-area");
  area.innerHTML =
    '<div class="typerow">' +
    '<input type="text" id="type-input" maxlength="60" placeholder="wpisz nazwę…" autocomplete="off">' +
    '<button class="btn small" id="type-ok">OK</button>' +
    '<button class="btn ghost small" id="type-skip">Nie wiem</button></div>';
  const input = $("type-input");
  input.focus();
  const submit = () => answerType(f, input.value);
  $("type-ok").onclick = submit;
  $("type-skip").onclick = () => answerType(f, "");
  input.addEventListener("keydown", e => { if (e.key === "Enter") submit(); });
  setFeedback("", "⌨️ Wpisz nazwę i zatwierdź");
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({length: m + 1}, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1,
                         d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

function answerType(f, value) {
  if (!quiz.answering) return;
  quiz.answering = false;
  stopTimer();
  const given = normalizeName(value);
  const want = normalizeName(f.name);
  const ok = given.length > 0 &&
             (given === want ||
              (want.length >= 6 && given.length >= 4 && levenshtein(given, want) <= 2));
  gradeAnswer(f, ok, ok ? null : "Prawidłowa odpowiedź: <b>" + esc(f.name) + "</b>");
}

/* ---------- mode: find ---------- */
export function onQuizClick(e) {
  if (!quiz.answering || quiz.qi >= quiz.list.length || quiz.mode !== "find") return;
  quiz.answering = false;
  stopTimer();
  const f = quiz.list[quiz.qi];
  const d = distToFeatureKm(f, e.latlng.lat, e.latlng.lng);
  gradeAnswer(f, d <= f.tol,
    "✘ <b>Nie!</b> " + esc(f.name) + " jest " + d.toFixed(0) + " km stąd.",
    e.latlng);
}

/* ---------- grading ---------- */
function gradeAnswer(f, ok, badMsg, clickLatLng) {
  quiz.tTotal += performance.now() - quiz.tQStart;
  quiz.tCount++;
  if (ok) {
    quiz.good++; quiz.streak++; quiz.best = Math.max(quiz.best, quiz.streak);
    sfx.good();
    setFeedback("good", "✔ <b>Dobrze!</b> " + esc(f.name) + factFeedback(f));
  } else {
    quiz.bad++; quiz.streak = 0; quiz.mistakes.push(f.name);
    sfx.bad();
    setFeedback("bad", (badMsg || "✘ <b>Nie!</b>") + factFeedback(f));
    if (clickLatLng)
      L.circleMarker(clickLatLng, {radius: 7, color: "#e23b3b", weight: 3, fillOpacity: 0.9, className: "marker-pop"}).addTo(quiz.layer);
  }
  revealAnswer(f, !ok);
  setStats();
  advance(ok);
}

function factFeedback(f) {
  return f.fact ? "<br><small>" + esc(f.fact) + "</small>" : "";
}

function revealAnswer(f, withName) {
  const [alat, alon] = featureCenter(f);
  L.circleMarker([alat, alon], {radius: 9, color: "#1fa855", weight: 3, fillOpacity: 0.9, className: "marker-pop"})
    .addTo(quiz.layer)
    .bindTooltip(f.name, {permanent: !!withName || quiz.mode !== "find", direction: "top", offset: [0, -8]});
}

function advance(ok) {
  quiz.qi++;
  $("p-fill").style.width = (quiz.qi / quiz.list.length * 100) + "%";
  $("p-now").textContent = "Pytanie " + Math.min(quiz.qi + 1, quiz.list.length);
  setTimeout(quiz.qi < quiz.list.length ? nextQuestion : endQuiz, ok ? 1100 : 2600);
}

/* ---------- result ---------- */
function grade(pct) {
  if (pct === 100) return ["🏆", "Perfekcyjnie! Znasz tę mapę na pamięć!"];
  if (pct >= 80)  return ["🎉", "Świetny wynik! Jeszcze tylko drobne poprawki."];
  if (pct >= 60)  return ["👍", "Nieźle! Powtórz miejsca z listy poniżej."];
  if (pct >= 40)  return ["💪", "Trzeba jeszcze popracować – ale idzie!"];
  return ["📚", "Czas na powtórkę – i jeszcze jedna runda!"];
}

function endQuiz() {
  stopTimer();
  const pct = quiz.list.length ? Math.round(quiz.good / quiz.list.length * 100) : 0;
  const avgSec = quiz.tCount ? Math.round(quiz.tTotal / quiz.tCount / 100) / 10 : null;
  const record = recordResult(quiz.set.id, pct, avgSec);
  const [em, msg] = grade(pct);
  $("res-pct").textContent = pct + "%";
  $("res-title").textContent = em + " " + (pct === 100 ? "Wynik idealny!" : "Koniec quizu!");
  $("res-sub").textContent = msg;
  $("res-record").classList.toggle("hidden", !record);
  $("res-stats").innerHTML =
    '<span class="res-chip">✅ ' + quiz.good + ' trafień</span>' +
    '<span class="res-chip">❌ ' + quiz.bad + ' pomyłek</span>' +
    '<span class="res-chip">🔥 seria: ' + quiz.best + '</span>' +
    (avgSec != null ? '<span class="res-chip">⏱ śr. ' + avgSec.toFixed(1) + ' s/pyt.</span>' : "") +
    '<span class="res-chip">' + ({find: "🔍", choice: "🧠", type: "⌨️"})[quiz.mode] + " " +
      ({find: "znajdź", choice: "wybór", type: "wpisz"})[quiz.mode] + "</span>";
  const rm = $("res-mistakes");
  rm.className = quiz.mistakes.length ? "" : "ok";
  rm.innerHTML = quiz.mistakes.length
    ? "Do powtórki: <b>" + esc(quiz.mistakes.join(", ")) + "</b>"
    : "🏆 Bez ani jednego błędu!";
  showScreen("screen-result");
  const ring = $("ring");
  ring.style.strokeDashoffset = 389.6;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    ring.style.strokeDashoffset = 389.6 * (1 - pct / 100);
  }));
  sfx.end(pct);
  if (pct >= 80) confetti(document.querySelector("#screen-result .rescard"));
}

export { quiz };
