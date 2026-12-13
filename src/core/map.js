/* Leaflet map factory and tile-style management */

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { STYLES } from "../data.js";
import { state, saveState } from "../store.js";

const maps = {};        /* id -> L.map */
const styleLayers = {}; /* map id -> style key -> layer */
const currentLayer = {};/* map id -> style key */
const handlers = {};    /* map id -> {click: fn} */
const styleRequests = {};
const requestedStyles = {};
let maplibreLayerFactory;

function createStyleLayer(style) {
  if (!style.style) {
    return Promise.resolve(L.tileLayer(style.url, {
      attribution: style.attr, maxZoom: style.maxZoom, subdomains: style.subdomains || "abc",
      className: style.className
    }));
  }
  maplibreLayerFactory ??= Promise.all([
    import("@maplibre/maplibre-gl-leaflet"),
    import("maplibre-gl"),
    import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"),
    import("maplibre-gl/dist/maplibre-gl.css")
  ]).then(([adapter, maplibre, worker]) => {
    maplibre.setWorkerUrl(worker.default);
    return adapter.maplibreGL;
  });
  return maplibreLayerFactory.then(createLayer =>
    createLayer({style: style.style, attribution: style.attr, interactive: false})
  );
}

function suspendOtherVectorMaps(activeMapId) {
  for (const [id, map] of Object.entries(maps)) {
    if (id === activeMapId) continue;
    const key = currentLayer[id] || requestedStyles[id];
    if (!key || !STYLES[key]?.style) continue;
    styleRequests[id] = (styleRequests[id] || 0) + 1;
    const layer = styleLayers[id]?.[currentLayer[id]];
    if (layer && map.hasLayer(layer)) map.removeLayer(layer);
    currentLayer[id] = null;
    requestedStyles[id] = null;
  }
}

export function getMap(id, center) {
  if (!maps[id]) {
    maps[id] = L.map(id, {worldCopyJump: true, zoomControl: true}).setView(center || [52, 19.5], 6);
    if (handlers[id]?.click) maps[id].on("click", handlers[id].click);
  }
  suspendOtherVectorMaps(id);
  if (currentLayer[id] !== state.style) setMapStyle(id, state.style);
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
  const layers = styleLayers[mapId] || (styleLayers[mapId] = {});
  const request = (styleRequests[mapId] || 0) + 1;
  styleRequests[mapId] = request;
  if (currentLayer[mapId]) m.removeLayer(layers[currentLayer[mapId]]);
  currentLayer[mapId] = null;
  requestedStyles[mapId] = key;
  const s = STYLES[key];
  state.style = key;
  saveState();
  const attach = layer => {
    if (styleRequests[mapId] !== request) return;
    layer.addTo(m);
    currentLayer[mapId] = key;
  };
  const isVectorStyle = Boolean(s.style);
  if (layers[key] && !isVectorStyle) {
    attach(layers[key]);
    return;
  }
  let candidate;
  createStyleLayer(s).then(layer => {
    candidate = layer;
    if (styleRequests[mapId] !== request) return;
    layers[key] = layer;
    attach(layer);
  }).catch(error => {
    console.error("Map style could not be loaded.", error);
    if (styleRequests[mapId] !== request) return;
    if (candidate && m.hasLayer(candidate)) m.removeLayer(candidate);
    layers.standard ||= L.tileLayer(STYLES.standard.url, {
      attribution: STYLES.standard.attr, maxZoom: STYLES.standard.maxZoom
    });
    layers.standard.addTo(m);
    currentLayer[mapId] = "standard";
    state.style = "standard";
    saveState();
    window.dispatchEvent(new Event("mapstyleerror"));
  });
}

export function fitToFeatures(map, features, pad) {
  const pts = [];
  features.forEach(f => {
    if (f.type === "path" && Array.isArray(f.path)) f.path.forEach(p => pts.push(p));
    else pts.push([f.lat, f.lon]);
  });
  if (!pts.length) return;
  const bounds = L.latLngBounds(pts).pad(pad ?? 0.25);
  if (bounds.getSouthWest().equals(bounds.getNorthEast())) {
    map.setView(bounds.getCenter(), Math.min(Math.max(map.getZoom(), 6), 10));
    return;
  }
  map.fitBounds(bounds);
}

export { L };
