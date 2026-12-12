/* Quiz editor: custom features, OSM search, Overpass generator */

import { L, getMap, setMapStyle, fitToFeatures } from "../core/map.js";
import { CAT_META, OSM_PRESETS } from "../data.js";
import { state, saveState, uid } from "../store.js";
import { featureCenter } from "../core/geo.js";
import { $, esc, toast, showScreen } from "./dom.js";

const editor = {quiz: null, pick: null, editIdx: -1, layers: null, tempMarker: null, mapBound: false};

export function openEditor(quizId) {
  if (quizId) {
    const q = state.quizzes.find(x => x.id === quizId);
    if (!q) return;
    editor.quiz = q;
  } else {
    editor.quiz = {id: uid(), name: "Nowy quiz", icon: "🗺️", features: []};
    state.quizzes.push(editor.quiz);
    saveState();
  }
  showScreen("screen-editor");
  const map = getMap("edit-map");
  if (!map) return;
  if (!editor.mapBound) {
    map.on("click", onEditorMapClick);
    editor.mapBound = true;
  }
  if (!editor.layers) editor.layers = L.layerGroup().addTo(map);
  $("ed-name").value = editor.quiz.name;
  $("ed-icon").value = editor.quiz.icon || "🗺️";
  fillSelects();
  renderEditorList();
  if (editor.quiz.features.length) fitToFeatures(map, editor.quiz.features, 0.3);
  else map.setView([52, 19.5], 5);
  resetPick();
  $("ed-osmres").innerHTML = "";
}

function fillSelects() {
  const sel = $("ed-cat");
  if (!sel.options.length) {
    for (const k in CAT_META) {
      const o = document.createElement("option");
      o.value = k;
      o.textContent = CAT_META[k].icon + " " + CAT_META[k].label;
      sel.appendChild(o);
    }
  }
  const ps = $("ed-preset");
  if (!ps.options.length) {
    for (const k in OSM_PRESETS) {
      const o = document.createElement("option");
      o.value = k;
      o.textContent = OSM_PRESETS[k].label;
      ps.appendChild(o);
    }
  }
}

function onEditorMapClick(e) {
  editor.editIdx = -1;
  editor.pick = [e.latlng.lat, e.latlng.lng];
  $("ed-coords").value = editor.pick[0].toFixed(4) + ", " + editor.pick[1].toFixed(4);
  $("ed-add").textContent = "Dodaj do quizu";
  $("ed-add").disabled = false;
  drawTemp();
}

function drawTemp() {
  if (editor.tempMarker) editor.layers.removeLayer(editor.tempMarker);
  if (!editor.pick) return;
  editor.tempMarker = L.circleMarker(editor.pick, {radius: 8, color: "#f5b83d", weight: 3, fillOpacity: 0.85})
    .addTo(editor.layers).bindTooltip(editor.editIdx >= 0 ? "Edytowane miejsce" : "Nowe miejsce", {direction: "top"});
}

function resetPick() {
  editor.pick = null;
  editor.editIdx = -1;
  $("ed-coords").value = "";
  $("ed-featname").value = "";
  $("ed-add").disabled = true;
  $("ed-add").textContent = "Dodaj do quizu";
  if (editor.tempMarker) { editor.layers.removeLayer(editor.tempMarker); editor.tempMarker = null; }
}

function addOrUpdateFeature() {
  if (!editor.pick) return;
  const name = $("ed-featname").value.trim() || "Miejsce " + (editor.quiz.features.length + 1);
  const f = {
    name, cat: $("ed-cat").value, type: "point",
    lat: editor.pick[0], lon: editor.pick[1],
    tol: parseInt($("ed-tol").value, 10)
  };
  if (editor.editIdx >= 0) {
    const old = editor.quiz.features[editor.editIdx];
    editor.quiz.features[editor.editIdx] = {...old, ...f};
    toast("Zapisano zmiany: <b>" + esc(name) + "</b>");
  } else {
    editor.quiz.features.push(f);
    toast("Dodano: <b>" + esc(name) + "</b>");
  }
  saveState();
  renderEditorList();
  resetPick();
}

function drawEditorFeature(f) {
  const [alat, alon] = featureCenter(f);
  const icon = CAT_META[f.cat] ? CAT_META[f.cat].icon : "📍";
  if (f.type === "path") {
    L.polyline(f.path.map(p => [p[0], p[1]]), {color: "#4da3e8", weight: 3, opacity: 0.85})
      .addTo(editor.layers).bindTooltip(icon + " " + f.name);
  }
  L.circleMarker([alat, alon], {radius: 6, color: "#4da3e8", weight: 2, fillOpacity: 0.8})
    .addTo(editor.layers)
    .bindTooltip(icon + " " + f.name, {direction: "top"})
    .on("click", () => getMap("edit-map").flyTo([alat, alon], 9));
}

function renderEditorList() {
  const list = $("ed-list");
  list.innerHTML = "";
  $("ed-count").textContent = editor.quiz.features.length;
  editor.quiz.features.forEach((f, i) => {
    const item = document.createElement("div");
    item.className = "fitem";
    item.innerHTML = '<span class="fc">' + (CAT_META[f.cat] ? CAT_META[f.cat].icon : "📍") + "</span>" +
      "<span>" + esc(f.name) + "</span>" +
      '<span style="color:var(--ink-dim);font-size:0.72rem">±' + f.tol + " km</span>" +
      '<button class="fx edit" title="Edytuj">✎</button>' +
      '<button class="fx" title="Usuń">✕</button>';
    item.onclick = (ev) => {
      const map = getMap("edit-map");
      if (ev.target.classList.contains("fx") && !ev.target.classList.contains("edit")) {
        editor.quiz.features.splice(i, 1);
        saveState();
        editor.layers.clearLayers();
        editor.quiz.features.forEach(drawEditorFeature);
        renderEditorList();
        return;
      }
      if (ev.target.classList.contains("edit")) {
        editor.editIdx = i;
        editor.pick = [f.lat, f.lon];
        $("ed-coords").value = f.lat.toFixed(4) + ", " + f.lon.toFixed(4);
        $("ed-featname").value = f.name;
        $("ed-cat").value = f.cat;
        $("ed-tol").value = f.tol;
        $("ed-tol-v").textContent = f.tol;
        $("ed-add").disabled = false;
        $("ed-add").textContent = "💾 Zapisz zmiany";
        drawTemp();
        map.flyTo([f.lat, f.lon], Math.max(map.getZoom(), 8));
        return;
      }
      const [alat, alon] = featureCenter(f);
      map.flyTo([alat, alon], Math.max(map.getZoom(), 8));
    };
    list.appendChild(item);
  });
}

/* ---------- Nominatim search ---------- */
async function osmSearch() {
  const q = $("ed-osmq").value.trim();
  if (!q) return;
  const resBox = $("ed-osmres");
  resBox.innerHTML = '<div style="color:var(--ink-dim);font-size:0.82rem">Szukam…</div>';
  try {
    const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=pl&q=" + encodeURIComponent(q));
    const data = await r.json();
    resBox.innerHTML = "";
    if (!data.length) { resBox.innerHTML = '<div style="color:var(--ink-dim);font-size:0.82rem">Brak wyników.</div>'; return; }
    data.forEach(d => {
      const el = document.createElement("div");
      el.className = "sres";
      const shortName = d.display_name.split(",")[0];
      el.innerHTML = "<b>" + esc(shortName) + "</b><small>" +
        esc(d.display_name.split(",").slice(1, 4).join(",").trim()) + "</small>";
      el.onclick = () => {
        const cat = guessCat(d.class, d.type);
        editor.quiz.features.push({
          name: shortName, cat, type: "point",
          lat: parseFloat(d.lat), lon: parseFloat(d.lon),
          tol: CAT_META[cat].tol
        });
        saveState();
        renderEditorList();
        drawEditorFeature(editor.quiz.features[editor.quiz.features.length - 1]);
        toast("Dodano z OSM: <b>" + esc(shortName) + "</b>");
        getMap("edit-map").flyTo([d.lat, d.lon], 10);
      };
      resBox.appendChild(el);
    });
  } catch (err) {
    resBox.innerHTML = "";
    toast("Nie udało się połączyć z Nominatim (OSM).", true);
  }
}

function guessCat(cls, type) {
  if (cls === "natural" && (type === "peak" || type === "volcano")) return "gora";
  if (cls === "waterway" || type === "river") return "rzeka";
  if (cls === "water" || type === "lake" || type === "bay") return "woda";
  if (cls === "place" && (type === "city" || type === "town" || type === "village")) return "miasto";
  return "inne";
}

/* ---------- Overpass generator ---------- */
async function osmFetchPreset() {
  const key = $("ed-preset").value;
  const p = OSM_PRESETS[key];
  const map = getMap("edit-map");
  const b = map.getBounds();
  const bbox = b.getSouth() + "," + b.getWest() + "," + b.getNorth() + "," + b.getEast();
  const query = "[out:json][timeout:40];(" + p.q + "(" + bbox + "););out geom " + p.max + ";";
  toast("⏳ Pobieram dane z OpenStreetMap…");
  try {
    const r = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: "data=" + encodeURIComponent(query)
    });
    const data = await r.json();
    const seen = new Set();
    let added = 0;
    for (const el of (data.elements || [])) {
      const name = el.tags && (el.tags["name:pl"] || el.tags.name);
      if (!name) continue;
      const dkey = name + "@" + ((el.lat || 0).toFixed(2)) + "," + ((el.lon || 0).toFixed(2));
      if (seen.has(dkey)) continue;
      seen.add(dkey);
      let f = null;
      const catFor = {miasta: "miasto", wsie: "miasto", szczyty: "gora",
                      rzeki: "rzeka", jeziora: "woda", lasy: "region", stolice: "miasto"}[key] || "inne";
      if (el.type === "node") {
        f = {name, cat: catFor, type: "point", lat: el.lat, lon: el.lon, tol: CAT_META[catFor].tol};
      } else if (el.type === "way" && el.geometry) {
        const path = el.geometry.filter(g => g).map(g => [g.lat, g.lon]);
        if (path.length < 2) continue;
        const mid = path[Math.floor(path.length / 2)];
        f = {name, cat: catFor, type: "path", path, lat: mid[0], lon: mid[1],
             tol: key === "rzeki" ? 30 : 25};
      }
      if (f) { editor.quiz.features.push(f); drawEditorFeature(f); added++; }
    }
    saveState();
    renderEditorList();
    toast("✅ Dodano " + added + " miejsc z OSM." + (added === 0 ? " Przesuń mapę na inny obszar." : ""));
  } catch (err) {
    toast("Błąd pobierania z Overpass API (spróbuj ponownie za chwilę lub zmniejsz obszar).", true);
  }
}

/* ---------- init bindings (called once from main.js) ---------- */
export function initEditor() {
  $("ed-tol").oninput = () => $("ed-tol-v").textContent = $("ed-tol").value;
  $("ed-add").onclick = addOrUpdateFeature;
  $("ed-name").onchange = () => {
    editor.quiz.name = $("ed-name").value.trim() || "Quiz";
    saveState();
  };
  $("ed-icon").onchange = () => {
    editor.quiz.icon = $("ed-icon").value.trim() || "🗺️";
    saveState();
  };
  $("ed-osq-search").onclick = osmSearch;
  $("ed-osmq").addEventListener("keydown", e => { if (e.key === "Enter") osmSearch(); });
  $("ed-fetch").onclick = osmFetchPreset;
  $("ed-save").onclick = () => {
    editor.quiz.name = $("ed-name").value.trim() || "Quiz";
    editor.quiz.icon = $("ed-icon").value.trim() || "🗺️";
    saveState();
    toast("💾 Zapisano quiz „" + esc(editor.quiz.name) + "” (" + editor.quiz.features.length + " miejsc).");
  };
  $("ed-play").onclick = () => {
    if (!editor.quiz.features.length) { toast("Dodaj najpierw jakieś miejsca.", true); return; }
    import("./quiz.js").then(m => m.openQuizSetup(editor.quiz.id));
  };
  $("ed-delete").onclick = () => {
    if (!confirm("Usunąć quiz „" + editor.quiz.name + "”?")) return;
    state.quizzes = state.quizzes.filter(x => x.id !== editor.quiz.id);
    saveState();
    location.hash = "";
    showScreen("screen-home");
    import("./home.js").then(m => m.renderHome());
  };
}
