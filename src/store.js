/* Persistent state: quizzes, settings, score history */

const LS_KEY = "geo-lekcja-v2";
const LS_OLD = "geo-lekcja-v1";

function migrateOld() {
  try {
    const old = JSON.parse(localStorage.getItem(LS_OLD));
    if (old && Array.isArray(old.quizzes)) return old.quizzes;
  } catch (e) { /* ignore */ }
  return [];
}

function load() {
  const base = {quizzes: [], style: "standard", theme: "dark", sound: true,
                timer: 0, mode: "find", stats: {}};
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY));
    if (s && Array.isArray(s.quizzes)) return {...base, ...s};
  } catch (e) { /* ignore */ }
  const migrated = migrateOld();
  if (migrated.length) base.quizzes = migrated;
  return base;
}

export const state = load();

export function saveState() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

export function allQuizzes() { return [BUILTIN_REF, ...state.quizzes]; }

import { BUILTIN } from "./data.js";
const BUILTIN_REF = BUILTIN;

export function getQuiz(id) { return allQuizzes().find(q => q.id === id); }

export function uid() {
  return "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* score history per quiz */
export function recordResult(quizId, pct, avgSec) {
  const s = state.stats[quizId] || {plays: 0, best: 0, last: 0, bestAvg: null};
  const record = pct > s.best;
  s.plays += 1;
  s.last = pct;
  s.best = Math.max(s.best, pct);
  if (avgSec != null) s.bestAvg = s.bestAvg == null ? avgSec : Math.min(s.bestAvg, avgSec);
  state.stats[quizId] = s;
  saveState();
  return record;
}
export function statsFor(quizId) {
  return state.stats[quizId] || null;
}
