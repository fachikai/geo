/* Serverless quiz sharing: gzipped URL-hash codes, no backend */

export function b64url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unb64url(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4) str += "=";
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export async function encodeQuizShare(q) {
  const json = JSON.stringify({n: q.name, i: q.icon, f: q.features});
  const bytes = new TextEncoder().encode(json);
  if (window.CompressionStream) {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
    const buf = await new Response(stream).arrayBuffer();
    return "z" + b64url(new Uint8Array(buf));
  }
  return "j" + b64url(bytes);
}

export async function decodeQuizShare(code) {
  code = String(code || "").trim();
  const kind = code[0];
  const bytes = unb64url(kind === "z" || kind === "j" ? code.slice(1) : code);
  let json;
  if (kind === "z" && window.DecompressionStream) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    json = await new Response(stream).text();
  } else {
    json = new TextDecoder().decode(bytes);
  }
  const o = JSON.parse(json);
  if (!Array.isArray(o.f) || !o.f.length) throw new Error("empty quiz");
  return {
    id: null,   /* assigned by caller */
    name: String(o.n || "Udostępniony quiz"),
    icon: String(o.i || "📨"),
    features: o.f,
    builtin: false
  };
}

export function shareUrlFor(code) {
  return location.origin + location.pathname + "#q=" + code;
}

export function codeFromText(text) {
  const m = String(text || "").match(/#q=([A-Za-z0-9\-_]+)/);
  return m ? m[1] : String(text || "").trim();
}
