const ALLOWED_HOSTS = new Set([
  "facebook.com", "www.facebook.com", "m.facebook.com", "web.facebook.com",
  "mbasic.facebook.com", "fb.watch", "fb.com", "www.fb.com",
]);

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  "Sec-Fetch-Mode": "navigate",
};

const json = (status, body) => ({
  statusCode: status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  body: JSON.stringify(body),
});

function cleanUrl(raw) {
  if (!raw) return null;
  raw = String(raw).trim();
  if (!/^https?:\/\//i.test(raw)) raw = "https://" + raw;
  let u;
  try { u = new URL(raw); } catch { return null; }
  if (!["http:", "https:"].includes(u.protocol)) return null;
  if (!ALLOWED_HOSTS.has(u.hostname.toLowerCase())) return null;
  return u.toString();
}

function unescapeFb(s) {
  return s
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\\//g, "/")
    .replace(/&amp;/g, "&");
}

function pick(html, keys) {
  for (const k of keys) {
    const re = new RegExp('"' + k + '"\\s*:\\s*"(https?:[^"]+)"');
    const m = html.match(re);
    if (m) return unescapeFb(m[1]);
  }
  return null;
}

function meta(html, prop) {
  const re = new RegExp('<meta[^>]+(?:property|name)=["\']' + prop + '["\'][^>]+content=["\']([^"\']*)["\']', "i");
  const re2 = new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]+(?:property|name)=["\']' + prop + '["\']', "i");
  const m = html.match(re) || html.match(re2);
  return m ? unescapeFb(m[1]) : null;
}

function decodeEntities(s) {
  if (!s) return s;
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
          .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
          .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'")
          .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

function parse(html) {
  const hd = pick(html, ["browser_native_hd_url", "hd_src_no_ratelimit", "hd_src"]);
  const sd = pick(html, ["browser_native_sd_url", "sd_src_no_ratelimit", "sd_src"]);
  const og = meta(html, "og:video:secure_url") || meta(html, "og:video:url") || meta(html, "og:video");
  const title = decodeEntities(meta(html, "og:title")) || "Facebook video";
  const thumbnail = meta(html, "og:image");
  return { hd, sd: sd || (hd ? null : og), title, thumbnail, loginWall: /login_form|id="login_form"|You must log in/i.test(html) };
}

exports.parse = parse;
exports.cleanUrl = cleanUrl;

exports.handler = async (event) => {
  const url = cleanUrl((event.queryStringParameters || {}).url);
  if (!url) return json(400, { error: "Please paste a valid Facebook video link." });

  let res;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    res = await fetch(url, { headers: HEADERS, redirect: "follow", signal: ctrl.signal });
    clearTimeout(t);
  } catch {
    return json(502, { error: "Couldn't reach Facebook. Try again in a moment." });
  }

  try {
    if (!ALLOWED_HOSTS.has(new URL(res.url).hostname.toLowerCase())) {
      return json(400, { error: "That link doesn't lead to a Facebook video." });
    }
  } catch { /* ignore */ }

  if (!res.ok) return json(502, { error: "Facebook didn't return the page (" + res.status + "). Try again later." });

  const html = (await res.text()).slice(0, 4_000_000);
  const r = parse(html);

  if (!r.hd && !r.sd) {
    return json(422, {
      error: r.loginWall
        ? "This video looks private or needs a login. Only public videos work."
        : "No downloadable video found. It may be private, removed, or Facebook blocked the request.",
    });
  }
  return json(200, { title: r.title, thumbnail: r.thumbnail, hd: r.hd, sd: r.sd });
};
