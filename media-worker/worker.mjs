// Media link host for the Root ↔ Telegram bridge: a Cloudflare Worker.
//
// Root bots can't upload files, so the bridge posts Telegram photos, GIFs and
// files into Root as links to this Worker. The Worker stores nothing: when a
// link is opened it asks Telegram for the file and streams it back.
//
// Links look like /tg/<signature>/<file_id>/<name>, ending in the file name so
// Root previews them as images or video. The signature is an
// HMAC of the file id with LINK_SECRET, which only the bridge and this Worker
// know, so the Worker serves only files the bridge linked.
//
// Secrets (set with `npx wrangler secret put NAME`):
//   TELEGRAM_BOT_TOKEN  the SAME bot token the bridge uses (file ids only work for the bot that saw them)
//   LINK_SECRET         a random string of 32+ characters, also pasted into the bridge's settings

const CONTENT_TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  pdf: "application/pdf",
  txt: "text/plain; charset=utf-8",
};

/** Types shown in the browser. Everything else downloads, so a linked file can never run as a page. */
const INLINE = /^(image\/(jpeg|png|gif|webp)|video\/(mp4|webm|quicktime)|audio\/(ogg|mpeg|mp4|wav)|application\/pdf)$/;

function extension(path) {
  const m = /\.([A-Za-z0-9]{1,8})$/.exec(path ?? "");
  return m ? m[1].toLowerCase() : "";
}

function text(status, body) {
  return new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}

function base64url(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sign(secret, fileId) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(fileId)));
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** The request handler. `fetchFn` is replaceable for tests. */
export async function handle(request, env, ctx, fetchFn = fetch) {
  if (request.method !== "GET" && request.method !== "HEAD") return text(405, "Method not allowed");
  const url = new URL(request.url);
  // Current links: /tg/<sig>/<file_id>/<name>, so the URL ends in the file name.
  // Older links put the signature last: /tg/<file_id>/<name>?s=<sig>. Both work.
  const current = /^\/tg\/([A-Za-z0-9_-]{43})\/([^/]+)\/([^/]+)$/.exec(url.pathname);
  const older = current ? null : /^\/tg\/([^/]+)\/([^/]+)$/.exec(url.pathname);
  if (!current && !older) return text(404, "Not found");
  if (!env.TELEGRAM_BOT_TOKEN || !env.LINK_SECRET) return text(500, "Media link host is not configured");

  let fileId, name;
  try {
    fileId = decodeURIComponent(current ? current[2] : older[1]);
    name = decodeURIComponent(current ? current[3] : older[2]);
  } catch {
    return text(400, "Bad link");
  }
  const sig = current ? current[1] : (url.searchParams.get("s") ?? "");
  if (!safeEqual(sig, await sign(env.LINK_SECRET, fileId))) return text(403, "Invalid link");

  // Video players and link previewers ask for byte ranges; those skip the cache.
  const range = request.headers.get("range");
  const cache = typeof caches !== "undefined" && !range ? caches.default : undefined;
  const cacheKey = new Request(`${url.origin}/tg/${sig}/${encodeURIComponent(fileId)}/${encodeURIComponent(name)}`);
  if (cache && request.method === "GET") {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }

  // The token is only ever in these upstream URLs, never in a response.
  const api = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}`;
  let info;
  try {
    info = await (await fetchFn(`${api}/getFile?file_id=${encodeURIComponent(fileId)}`)).json();
  } catch {
    return text(502, "Could not reach Telegram");
  }
  if (!info.ok || !info.result?.file_path) {
    if (/too big/i.test(info.description ?? "")) return text(413, "This file is over Telegram's 20 MB limit for bots, so it can't be shared here.");
    return text(404, "File not found on Telegram");
  }

  const upstream = await fetchFn(
    `https://api.telegram.org/file/bot${env.TELEGRAM_BOT_TOKEN}/${info.result.file_path}`,
    range ? { headers: { range } } : undefined,
  );
  if (upstream.status === 416) return text(416, "Range not satisfiable");
  if (!upstream.ok || !upstream.body) return text(502, "Could not download the file from Telegram");

  const type = CONTENT_TYPES[extension(name)] ?? CONTENT_TYPES[extension(info.result.file_path)] ?? "application/octet-stream";
  const inline = INLINE.test(type);
  const headers = new Headers({
    "content-type": inline ? type : "application/octet-stream",
    "content-disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(name)}`,
    "cache-control": "public, max-age=86400, immutable",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; sandbox",
  });
  const length = upstream.headers.get("content-length");
  if (length) headers.set("content-length", length);
  const partial = upstream.status === 206;
  if (partial) headers.set("content-range", upstream.headers.get("content-range") ?? "");
  if (partial || upstream.headers.get("accept-ranges") === "bytes") headers.set("accept-ranges", "bytes");

  const response = new Response(request.method === "HEAD" ? null : upstream.body, { status: partial ? 206 : 200, headers });
  if (cache && !partial && request.method === "GET" && ctx?.waitUntil) ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

export default {
  // Each request is logged (no secrets: no signature, file id or token), so
  // `npx wrangler tail` shows who fetched a link, what they got and how fast.
  async fetch(request, env, ctx) {
    const started = Date.now();
    const response = await handle(request, env, ctx);
    const path = new URL(request.url).pathname.split("/");
    console.log(
      JSON.stringify({
        method: request.method,
        file: decodeURIComponent(path[path.length - 1] ?? ""),
        status: response.status,
        ms: Date.now() - started,
        range: request.headers.get("range") ?? undefined,
        agent: request.headers.get("user-agent") ?? undefined,
      }),
    );
    return response;
  },
};
