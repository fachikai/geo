/* Geometry helpers */

export function havKm(a, b) {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b[0] - a[0]) * toR, dLon = (b[1] - a[1]) * toR;
  const s = Math.sin(dLat / 2) ** 2 +
            Math.cos(a[0] * toR) * Math.cos(b[0] * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function featurePts(f) {
  if (f.type === "path" && Array.isArray(f.path)) return f.path;
  return [[f.lat, f.lon]];
}

export function distToFeatureKm(f, lat, lon) {
  const pts = featurePts(f);
  let min = Infinity;
  for (let i = 0; i < pts.length; i++) {
    min = Math.min(min, havKm([lat, lon], pts[i]));
    if (i && f.type === "path") {
      const a = pts[i - 1], b = pts[i];
      for (let t = 0.125; t < 1; t += 0.125)
        min = Math.min(min, havKm([lat, lon], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
    }
  }
  return min;
}

export function featureCenter(f) {
  if (f.type === "path") {
    const m = f.path[Math.floor(f.path.length / 2)];
    return [m[0], m[1]];
  }
  return [f.lat, f.lon];
}

export function normalizeName(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
