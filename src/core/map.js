/* Leaflet map factory and tile-style management */

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { STYLES } from "../data.js";
import { state, saveState } from "../store.js";

const maps = {};        /* id -> L.map */
const styleLayers = {}; /* key -> L.tileLayer */
const currentLayer = {};/* map id -> style key */
const handlers = {};    /* map id -> {click: fn} */

export function getMap(id, center) {
  if (!maps[id]) {
    maps[id] = L.map(id, {worldCopyJump: true, zoomControl: true}).setView(center || [52, 19.5], 6);
    setMapStyle(id, state.style);
    if (handlers[id]?.click) maps[id].on("click", handlers[id].click);
  }
  setTimeout(() => maps[id].invalidateSize(), 60);
  return maps[id];
}

export function onMapClick(id, fn) {
  handlers[id] = handlers[id] || {};
  handlers[id].click = fn;
  if (maps[id]) maps[id].on("click", fn);
}

export function setMapStyle(mapId, key) {
  if (!STYLES[key]) key = "standard";
  const m = maps[mapId];
  if (!m) return;
  if (currentLayer[mapId]) m.removeLayer(styleLayers[currentLayer[mapId]]);
  const s = STYLES[key];
  if (!styleLayers[key]) {
    styleLayers[key] = L.tileLayer(s.url, {
      attribution: s.attr, maxZoom: s.maxZoom, subdomains: s.subdomains || "abc",
      className: s.className
    });
  }
  styleLayers[key].addTo(m);
  currentLayer[mapId] = key;
  state.style = key;
  saveState();
}

export function fitToFeatures(map, features, pad) {
  const pts = [];
  features.forEach(f => {
    if (f.type === "path" && Array.isArray(f.path)) f.path.forEach(p => pts.push(p));
    else pts.push([f.lat, f.lon]);
  });
  if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(pad ?? 0.25));
}

export { L };
