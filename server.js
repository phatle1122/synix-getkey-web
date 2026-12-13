const http = require("http");
const https = require("https");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { URL } = require("url");

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PATH = "/" + (String(process.env.ADMIN_PATH || "admin").replace(/^\/+|\/+$/g, "") || "admin");
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const UPLOADS_DIR = path.join(__dirname, "uploads");
const DB_PATH = path.join(DATA_DIR, "db.json");
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB exact

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(path.join(PUBLIC_DIR, "assets"), { recursive: true });

function hashPassword(pw, salt = "synix_salt_v1") {
  return crypto.scryptSync(String(pw), salt, 32).toString("hex");
}

const DEFAULT_DB = {
  secret: process.env.SYNIX_SECRET || crypto.randomBytes(32).toString("hex"),
  adminUser: "admin",
  adminPassHash: hashPassword(process.env.ADMIN_PASSWORD || "synix123"),
  requiredLinksCount: 2,
  synixRemote: {
    enabled: true,
    baseUrl: process.env.SYNIX_BASE_URL || "https://synixcheats.click",
    apiUrl: (process.env.SYNIX_BASE_URL || "https://synixcheats.click").replace(/\/+$/, "") + "/license_api.php",
    appName: "Synix Cheats Auth",
    appId: process.env.SYNIX_APP_ID || "synix-server",
    ownerId: process.env.SYNIX_OWNER_ID || "synix-cheats",
    version: process.env.SYNIX_VERSION || "1.0",
    adminUsername: process.env.SYNIX_ADMIN_USER || "",
    adminPassword: process.env.SYNIX_ADMIN_PASS || "",
    customCreateUrl: process.env.SYNIX_CREATE_URL || "",
    sessionCookie: "",
    discoveredActions: [],
    lastStatus: "Chưa nhập tài khoản Admin synixcheats.click"
  },
  publishers: {
    synix: {
      slug: "synix",
      name: "SYNIX",
      avatar: "/assets/logo.png",
      telegramUrl: "https://t.me/lisdexdevprime",
      discordUrl: "https://discord.gg/umNE9S9q7V",
      adminUrl: "/admin",
      apkPortalTitle: "Kho Tải ApkMod & Kernel Root Chính Thức"
    },
    yun: {
      slug: "yun",
      name: "YURI",
      avatar: "/assets/logo.png",
      telegramUrl: "https://t.me/lisdexdevprime",
      discordUrl: "https://discord.gg/umNE9S9q7V",
      adminUrl: "/admin",
      apkPortalTitle: "Kho Tải Tất Cả ApkMod"
    }
  },
  games: [
    {
      id: "synix-kernel-root",
      appId: "synix-server",
      name: "SYNIX KERNEL APK [ Root 11-17 ]",
      keyPrefix: "SYNIX",
      Publisher: "all",
      enabled: true,
      maxDevicesAllowed: 1,
      durations: [
        { label: "24 Hours", hours: 24 }
      ],
      tiers: ["VIP"]
    },
    {
      id: "synix-pc-panel",
      appId: "synix-server",
      name: "SYNIX PC PANEL [ C# / Emulator ]",
      keyPrefix: "SYNIX",
      Publisher: "all",
      enabled: true,
      maxDevicesAllowed: 1,
      durations: [
        { label: "24 Hours", hours: 24 }
      ],
      tiers: ["VIP"]
    },
    {
      id: "drip-apkmod-noroot",
      appId: "synix-server",
      name: "DRIP APKMOD [ No Root ]",
      keyPrefix: "SYNIX",
      Publisher: "all",
      enabled: true,
      maxDevicesAllowed: 1,
      durations: [
        { label: "24 Hours", hours: 24 }
      ],
      tiers: ["VIP"]
    }
  ],
  providers: [
    {
      id: "vuotlink",
      name: "VuotLink.im",
      badgeText: "VUOTLINK.IM",
      siteUrl: "https://vuotlink.im/",
      theme: "vuotlink",
      dailyLimit: 2,
      requiredSteps: 2,
      minWaitSec: process.env.VUOTLINK_MIN_WAIT_SEC !== undefined ? Math.max(0, Number(process.env.VUOTLINK_MIN_WAIT_SEC) || 0) : 0,
      sandbox: false,
      apiToken: process.env.VUOTLINK_API_TOKEN || "",
      shortDomain: "",
      apiUrlTemplate: "https://vuotlink.im/api?api={TOKEN}&url={URL}",
      enabled: true
    }
  ],
  downloads: [
    {
      id: "dl-1",
      title: "SYNIX CHEATS KERNEL APK v4.0",
      subtitle: "Android 11 - 17 • Kernel 4.9+ • Aimbot, Silent Aim, ESP, Nút SLT",
      tag: "ROOT / KERNEL",
      url: "https://t.me/lisdexdevprime"
    },
    {
      id: "dl-2",
      title: "DRIP APKMOD OB55 [ No Root ]",
      subtitle: "Hỗ trợ máy chưa Root • Tự động tích hợp OBB",
      tag: "NO ROOT",
      url: "https://t.me/lisdexdevprime"
    },
    {
      id: "dl-3",
      title: "SYNIX PC PANEL + BYPASS EMULATOR",
      subtitle: "BlueStacks / MSI App Player • Windows 10/11 x64",
      tag: "PC PANEL",
      url: "https://discord.gg/umNE9S9q7V"
    }
  ],
  sessions: {},
  quotas: {},
  keys: {},
  uploads: []
};

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2), "utf8");
    return structuredClone(DEFAULT_DB);
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
    const merged = Object.assign(structuredClone(DEFAULT_DB), parsed);
    merged.synixRemote = Object.assign(structuredClone(DEFAULT_DB.synixRemote), parsed.synixRemote || {});
    if (!merged.synixRemote.adminUsername && process.env.SYNIX_ADMIN_USER) {
      merged.synixRemote.adminUsername = process.env.SYNIX_ADMIN_USER;
    }
    if (!merged.synixRemote.adminPassword && process.env.SYNIX_ADMIN_PASS) {
      merged.synixRemote.adminPassword = process.env.SYNIX_ADMIN_PASS;
    }
    if (!merged.synixRemote.customCreateUrl && process.env.SYNIX_CREATE_URL) {
      merged.synixRemote.customCreateUrl = process.env.SYNIX_CREATE_URL;
    }
    if (process.env.ADMIN_PASSWORD) {
      merged.adminPassHash = hashPassword(process.env.ADMIN_PASSWORD);
    }
    if (process.env.SYNIX_SECRET) {
      merged.secret = process.env.SYNIX_SECRET;
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

let db = loadDb();
function saveDb() {
  const tmp = DB_PATH + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_PATH);
}

const adminTokens = new Map();
const adminLoginFailures = new Map();
const pendingUploads = new Map();
const rateBuckets = new Map();
const bannedIps = new Map();

function safeEqualStr(a, b) {
  const ba = Buffer.from(String(a || ""), "utf8");
  const bb = Buffer.from(String(b || ""), "utf8");
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function getSecurityHeaders(req, isHtml = false) {
  const headers = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "same-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=(), payment=()",
    "Cross-Origin-Resource-Policy": "same-origin"
  };
  if (req && (req.headers["x-forwarded-proto"] === "https" || req.socket?.encrypted)) {
    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  }
  if (isHtml) {
    headers["Content-Security-Policy"] =
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
  }
  return headers;
}

function checkRateLimit(ip, bucket, limit, windowMs, banThreshold = 0, banMs = 5 * 60 * 1000) {
  const now = Date.now();
  const banUntil = bannedIps.get(ip) || 0;
  if (banUntil > now) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((banUntil - now) / 1000)) };
  }
  const key = `${bucket}:${ip}`;
  let entry = rateBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    entry = { count: 1, resetAt: now + windowMs };
    rateBuckets.set(key, entry);
  } else {
    entry.count += 1;
  }
  if (banThreshold > 0 && entry.count >= banThreshold) {
    bannedIps.set(ip, now + banMs);
    return { allowed: false, retryAfterSec: Math.ceil(banMs / 1000) };
  }
  if (entry.count > limit) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function verifySameOrigin(req) {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").toLowerCase();
  if (!host) return true;
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host.toLowerCase() !== host) return false;
    } catch {
      return false;
    }
  }
  const referer = req.headers.referer;
  if (referer) {
    try {
      if (new URL(referer).host.toLowerCase() !== host) return false;
    } catch {
      return false;
    }
  }
  return true;
}

function mintPortalToken(req, ip) {
  const ts = Date.now();
  const nonce = crypto.randomBytes(8).toString("hex");
  const uaHash = crypto.createHash("sha256").update(String(req.headers["user-agent"] || "")).digest("hex").slice(0, 12);
  const payload = `${ts}.${nonce}.${uaHash}`;
  const sig = signToken(`portal:${ip}:${payload}`);
  return `${payload}.${sig}`;
}

function verifyPortalToken(req, ip, tok) {
  const parts = String(tok || "").split(".");
  if (parts.length !== 4) return false;
  const [tsStr, nonce, uaHash, sig] = parts;
  const ts = Number(tsStr);
  if (!Number.isFinite(ts) || Date.now() - ts > 6 * 3600 * 1000 || ts > Date.now() + 60000) return false;
  const expectedUa = crypto.createHash("sha256").update(String(req.headers["user-agent"] || "")).digest("hex").slice(0, 12);
  if (!safeEqualStr(uaHash, expectedUa)) return false;
  const expectedSig = signToken(`portal:${ip}:${tsStr}.${nonce}.${uaHash}`);
  return safeEqualStr(sig, expectedSig);
}

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (v.resetAt <= now) rateBuckets.delete(k);
  }
  for (const [ip, until] of bannedIps.entries()) {
    if (until <= now) bannedIps.delete(ip);
  }
  for (const [t, exp] of adminTokens.entries()) {
    if (exp <= now) adminTokens.delete(t);
  }
  for (const [ip, st] of adminLoginFailures.entries()) {
    if (st.blockedUntil && st.blockedUntil <= now) adminLoginFailures.delete(ip);
  }
}, 60 * 1000).unref();

function sanitizeFileName(name) {
  const base = path.basename(String(name || "file.bin")).replace(/[^\w.\-()+\s\u00C0-\u1EF9]/g, "_").trim();
  return base || "upload.bin";
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getClientIp(req) {
  const xf = req.headers["x-forwarded-for"];
  if (xf) return String(xf).split(",")[0].trim();
  return req.socket.remoteAddress || "127.0.0.1";
}

function getBaseUrl(req) {
  const proto = req.headers["x-forwarded-proto"] || "http";
  const host = req.headers["x-forwarded-host"] || req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function signToken(payloadStr) {
  return crypto.createHmac("sha256", db.secret).update(payloadStr).digest("hex").slice(0, 32);
}

function randomBlock4() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const bytes = crypto.randomBytes(4);
  for (let i = 0; i < 4; i++) out += chars[bytes[i] % chars.length];
  return out;
}

// Exact SYNIX-XXXX-XXXX-XXXX format matching KeyAuthApp.LicenseAsync("SYNIX-XXXX-XXXX-XXXX")
function generateSynixFormatKey(prefix = "SYNIX") {
  const p = String(prefix || "SYNIX").toUpperCase().replace(/[^A-Z0-9]/g, "") || "SYNIX";
  return `${p}-${randomBlock4()}-${randomBlock4()}-${randomBlock4()}`;
}

function getQuotaUsed(ip, providerId) {
  const day = todayKey();
  return db.quotas?.[day]?.[ip]?.[providerId] || 0;
}

function incrementQuota(ip, providerId) {
  const day = todayKey();
  for (const k of Object.keys(db.quotas)) {
    if (k !== day) delete db.quotas[k];
  }
  db.quotas[day] = db.quotas[day] || {};
  db.quotas[day][ip] = db.quotas[day][ip] || {};
  db.quotas[day][ip][providerId] = (db.quotas[day][ip][providerId] || 0) + 1;
}

function sendJson(res, status, obj, req = null, extraHeaders = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign(
    {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    },
    getSecurityHeaders(req, false),
    extraHeaders
  ));
  res.end(body);
}

function readBody(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let sz = 0;
    req.on("data", (c) => {
      sz += c.length;
      if (sz > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      const ct = String(req.headers["content-type"] || "");
      if (ct.includes("application/x-www-form-urlencoded")) {
        const params = new URLSearchParams(raw);
        return resolve(Object.fromEntries(params.entries()));
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        const params = new URLSearchParams(raw);
        resolve(Object.fromEntries(params.entries()));
      }
    });
    req.on("error", reject);
  });
}

function httpRawRequest(targetUrl, { method = "GET", headers = {}, body = null, timeout = 12000, followRedirects = false, _hops = 0 } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(targetUrl);
    const client = u.protocol === "https:" ? https : http;
    const reqHeaders = Object.assign(
      {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SynixGetKeyPortal/1.0",
        Accept: "application/json, text/html, */*"
      },
      headers
    );
    if (body) {
      const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body), "utf8");
      reqHeaders["Content-Length"] = buf.length;
      body = buf;
    }

    const req = client.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || undefined,
        path: u.pathname + u.search,
        method,
        headers: reqHeaders,
        timeout
      },
      (res) => {
        const chunks = [];
        res.on("data", (d) => chunks.push(d));
        res.on("end", async () => {
          const status = res.statusCode || 0;
          const loc = res.headers.location;
          if (followRedirects && status >= 300 && status < 400 && loc && _hops < 5) {
            try {
              const nextUrl = new URL(loc, targetUrl).toString();
              const nextHeaders = Object.assign({}, headers);
              const nextCookie = extractCookies(res.headers["set-cookie"], headers.Cookie || headers.cookie || "");
              if (nextCookie) nextHeaders.Cookie = nextCookie;
              const redirected = await httpRawRequest(nextUrl, {
                method: status === 307 || status === 308 ? method : "GET",
                headers: nextHeaders,
                body: status === 307 || status === 308 ? body : null,
                timeout,
                followRedirects: true,
                _hops: _hops + 1
              });
              const mergedCookie = extractCookies(redirected.headers["set-cookie"], nextCookie);
              if (mergedCookie) redirected._cookieJar = mergedCookie;
              return resolve(redirected);
            } catch (err) {
              return reject(err);
            }
          }
          const text = Buffer.concat(chunks).toString("utf8");
          let json = null;
          try {
            json = JSON.parse(text);
          } catch {}
          resolve({
            status,
            headers: res.headers,
            _cookieJar: extractCookies(res.headers["set-cookie"], headers.Cookie || headers.cookie || ""),
            text,
            json
          });
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error(`Timeout connecting to ${u.hostname}`));
    });
    if (body) req.write(body);
    req.end();
  });
}

async function fetchJsonUrl(targetUrl) {
  const r = await httpRawRequest(targetUrl);
  return r.json || { raw: r.text.trim() };
}

// ============================================================================
// SYNIXCHEATS.CLICK REMOTE LICENSE PLATFORM CONNECTOR
// Automatically authenticates via api.php?action=admin_login, discovers exact
// license_api.php / api.php create-key actions from dashboard JS, and issues
// real keys for appid="synix-server", ownerid="synix-cheats".
// ============================================================================
function extractCookies(setCookieHeader, existingCookie = "") {
  const jar = {};
  if (existingCookie) {
    existingCookie.split(";").forEach((part) => {
      const idx = part.indexOf("=");
      if (idx > 0) jar[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
    });
  }
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : setCookieHeader ? [setCookieHeader] : [];
  for (const c of list) {
    const first = String(c).split(";")[0];
    const idx = first.indexOf("=");
    if (idx > 0) jar[first.slice(0, idx).trim()] = first.slice(idx + 1).trim();
  }
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

function deobfuscateSynixJs(html) {
  // Decode _p('base64') or atob('base64') calls used on synixcheats.click
  return html.replace(/(?:_p|atob)\(\s*['"]([A-Za-z0-9+/=]+)['"]\s*\)/g, (_, b64) => {
    try {
      return JSON.stringify(Buffer.from(b64, "base64").toString("utf8"));
    } catch {
      return _;
    }
  });
}

async function synixRemoteLoginAndDiscover() {
  const cfg = db.synixRemote;
  const baseUrl = String(cfg.baseUrl || "https://synixcheats.click").replace(/\/+$/, "");
  if (!cfg.adminUsername || !cfg.adminPassword) {
    throw new Error("Chưa cấu hình Tài khoản / Mật khẩu Admin của synixcheats.click tại trang /admin.");
  }

  // Step 1: GET /admin.php (follow redirects) to pick up initial PHPSESSID if any
  const initResp = await httpRawRequest(`${baseUrl}/admin.php`, { followRedirects: true });
  let cookie = extractCookies(initResp.headers["set-cookie"], initResp._cookieJar || "");

  // Step 2: POST /api.php?action=admin_login
  const formBody = new URLSearchParams({
    username: cfg.adminUsername,
    password: cfg.adminPassword
  }).toString();

  const loginResp = await httpRawRequest(`${baseUrl}/api.php?action=admin_login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: cookie,
      Origin: baseUrl,
      Referer: `${baseUrl}/admin.php`
    },
    body: formBody
  });

  cookie = extractCookies(loginResp.headers["set-cookie"], cookie);
  const lj = loginResp.json || {};
  if (lj.status !== "success" && !lj.ok && !lj.success) {
    throw new Error(`Đăng nhập synixcheats.click thất bại: ${lj.message || lj.error || loginResp.text.slice(0, 120)}`);
  }

  // Step 3: Fetch authenticated dashboard HTML (/admin.php) and auto-discover all api.php / license_api.php actions
  const dashResp = await httpRawRequest(`${baseUrl}/admin.php`, {
    method: "GET",
    headers: { Cookie: cookie, Referer: `${baseUrl}/admin.php` },
    followRedirects: true
  });
  const decodedHtml = deobfuscateSynixJs(dashResp.text);
  const endpointMatches = [
    ...[...decodedHtml.matchAll(/((?:license_api|api)\.php\?action=[a-zA-Z0-9_:-]+)/g)].map((m) => m[1]),
    ...[...decodedHtml.matchAll(/\brequest\(\s*['"]([a-zA-Z0-9_:-]+)['"]/g)].map((m) => `license_api.php?action=${m[1]}`),
    ...[...decodedHtml.matchAll(/\bapiReq\(\s*['"]([a-zA-Z0-9_:-]+)['"]/g)].map((m) => `api.php?action=${m[1]}`)
  ];
  const uniqueActions = [...new Set(endpointMatches)];

  cfg.sessionCookie = cookie;
  cfg.discoveredActions = uniqueActions;
  cfg.lastStatus = `Đã kết nối synixcheats.click (${uniqueActions.length} endpoints: ${uniqueActions.slice(0, 6).join(", ") || "ready"})`;
  saveDb();

  return { cookie, uniqueActions, decodedHtml };
}

function extractKeyFromRemoteResponse(respJson, respText) {
  if (respJson && typeof respJson === "object") {
    const candidates = [
      respJson.key,
      respJson.license,
      respJson.license_key,
      respJson.code,
      Array.isArray(respJson.keys) ? respJson.keys[0] : null,
      Array.isArray(respJson.licenses) ? respJson.licenses[0] : null,
      respJson.data?.key,
      respJson.data?.license,
      Array.isArray(respJson.data?.keys) ? respJson.data.keys[0] : null,
      Array.isArray(respJson.data?.licenses) ? respJson.data.licenses[0] : null,
      Array.isArray(respJson.created) ? respJson.created[0] : null
    ];
    for (const c of candidates) {
      if (typeof c === "string" && c.trim().length >= 8) return c.trim();
      if (c && typeof c === "object" && (c.key || c.license || c.license_key)) {
        return String(c.key || c.license || c.license_key).trim();
      }
    }
  }
  const m = String(respText || "").match(/\bSYNIX-[A-Z0-9]{3,10}(?:-[A-Z0-9]{3,10}){1,4}\b/i);
  return m ? m[0].toUpperCase() : null;
}

async function createKeyOnSynixRemote(sess) {
  const cfg = db.synixRemote;
  const baseUrl = String(cfg.baseUrl || "https://synixcheats.click").replace(/\/+$/, "");
  const appId = sess.appId || cfg.appId || "synix-server";
  const ownerId = cfg.ownerId || "synix-cheats";
  const days = Math.max(1, Math.ceil((sess.durationHours || 24) / 24));
  const hours = Math.max(1, Number(sess.durationHours || 24));
  const maxDevices = Math.max(1, Number(sess.devices || 1));
  const proposedKey = generateSynixFormatKey(sess.keyPrefix || "SYNIX");

  // If admin hasn't entered synixcheats.click credentials yet, fallback cleanly so local testing still works
  if (!cfg.adminUsername || !cfg.adminPassword) {
    return {
      key: proposedKey,
      remote: false,
      note: "Local fallback (điền tài khoản Admin synixcheats.click trong /admin để đẩy key trực tiếp lên synixcheats.click)"
    };
  }

  if (!cfg.sessionCookie) {
    await synixRemoteLoginAndDiscover();
  }

  // Build ordered candidate endpoints from discovered dashboard actions + common Synix endpoints
  const createCandidates = [];
  if (cfg.customCreateUrl && cfg.customCreateUrl.trim()) {
    createCandidates.push(cfg.customCreateUrl.trim());
  }
  for (const act of cfg.discoveredActions || []) {
    if (/create|gen|add|issue|new/i.test(act) && !/app|user|admin|overlay/i.test(act)) {
      createCandidates.unshift(`${baseUrl}/${act}`);
    } else if (/create_key|generate_key|create_license|add_key|gen_key|keys_create|license_create/i.test(act)) {
      createCandidates.unshift(`${baseUrl}/${act}`);
    } else if (/key|license/i.test(act) && /create|gen|add/i.test(act)) {
      createCandidates.unshift(`${baseUrl}/${act}`);
    }
  }
  for (const fallbackAct of [
    "license_api.php?action=generate",
    "license_api.php?action=create_key",
    "license_api.php?action=create",
    "license_api.php?action=create_license",
    "api.php?action=create_key",
    "api.php?action=create_keys",
    "api.php?action=generate_keys",
    "api.php?action=add_key"
  ]) {
    const full = `${baseUrl}/${fallbackAct}`;
    if (!createCandidates.includes(full)) createCandidates.push(full);
  }
  const genIdx = createCandidates.indexOf(`${baseUrl}/license_api.php?action=generate`);
  if (genIdx > 0 && !cfg.customCreateUrl) {
    createCandidates.splice(genIdx, 1);
    createCandidates.unshift(`${baseUrl}/license_api.php?action=generate`);
  }

  const exactGeneratePayload = {
    app_id: appId,
    days,
    quantity: 1,
    max_devices: maxDevices,
    prefix: sess.keyPrefix || "SYNIX"
  };

  const payloadObj = {
    app_id: appId,
    appid: appId,
    owner_id: ownerId,
    ownerid: ownerId,
    version: cfg.version || "1.0",
    prefix: sess.keyPrefix || "SYNIX",
    key: proposedKey,
    license: proposedKey,
    custom_key: proposedKey,
    count: "1",
    amount: "1",
    quantity: "1",
    days: String(days),
    duration: String(days),
    duration_days: String(days),
    duration_hours: String(hours),
    hours: String(hours),
    unit: "days",
    duration_unit: "days",
    max_devices: String(maxDevices),
    hwid_limit: String(maxDevices),
    device_limit: String(maxDevices),
    devices: String(maxDevices),
    tier: sess.tier || "VIP",
    level: sess.tier || "VIP",
    plan: sess.tier || "VIP",
    note: `GetKey 2-Link (${sess.ip || "web"})`
  };

  async function tryEndpointsOnce() {
    let saw401 = false;
    const errors = [];

    for (const ep of createCandidates) {
      // Try exact synixcheats.click JSON schema first on license_api.php?action=generate
      const isApiPhp = ep.includes("/api.php");
      const isExactGen = ep.includes("action=generate");
      const attempts = isExactGen
        ? [
            { ct: "application/json", body: JSON.stringify(exactGeneratePayload) },
            { ct: "application/json", body: JSON.stringify(payloadObj) }
          ]
        : isApiPhp
          ? [
              { ct: "application/x-www-form-urlencoded", body: new URLSearchParams(payloadObj).toString() },
              { ct: "application/json", body: JSON.stringify(payloadObj) }
            ]
          : [
              { ct: "application/json", body: JSON.stringify(payloadObj) },
              { ct: "application/x-www-form-urlencoded", body: new URLSearchParams(payloadObj).toString() }
            ];

      for (const att of attempts) {
        const resp = await httpRawRequest(ep, {
          method: "POST",
          headers: {
            "Content-Type": att.ct,
            Cookie: cfg.sessionCookie,
            Origin: baseUrl,
            Referer: `${baseUrl}/`
          },
          body: att.body
        });

        if (resp.status === 401 || resp.json?.error === "admin_required" || resp.json?.error === "unauthorized") {
          saw401 = true;
          break;
        }

        const j = resp.json;
        const okFlag = j && (j.ok === true || j.status === "success" || j.success === true);
        const extracted = extractKeyFromRemoteResponse(j, resp.text);
        if (okFlag && extracted) {
          cfg.customCreateUrl = ep;
          cfg.lastStatus = `Tạo key thành công qua ${ep} (${extracted})`;
          saveDb();
          return { key: extracted, remote: true, endpoint: ep };
        }
        if (okFlag && !extracted) {
          // Endpoint succeeded using our proposedKey
          cfg.customCreateUrl = ep;
          cfg.lastStatus = `Tạo key thành công qua ${ep} (${proposedKey})`;
          saveDb();
          return { key: proposedKey, remote: true, endpoint: ep };
        }
        if (j && (j.error || j.message)) {
          errors.push(`${path.basename(ep)} -> ${j.error || j.message}`);
        }
      }
      if (saw401) break;
    }
    return { saw401, errors };
  }

  let attempt = await tryEndpointsOnce();
  if (attempt.key) return attempt;

  if (attempt.saw401) {
    await synixRemoteLoginAndDiscover();
    attempt = await tryEndpointsOnce();
    if (attempt.key) return attempt;
  }

  throw new Error(
    `Không tạo được key trên synixcheats.click (${(attempt.errors || []).slice(0, 3).join("; ") || "không khớp action"}). Kiểm tra lại cấu hình tại tab Server Auth.`
  );
}

async function buildShortlinkRedirect(req, provider, callbackUrl, fallbackGateUrl) {
  const cleanToken = String(provider.apiToken || process.env.VUOTLINK_API_TOKEN || "").trim();
  if (!provider.sandbox && cleanToken && provider.apiUrlTemplate) {
    let apiReqUrl = provider.apiUrlTemplate
      .replace("{TOKEN}", encodeURIComponent(cleanToken))
      .replace("{URL}", encodeURIComponent(callbackUrl));
    if (provider.shortDomain && String(provider.shortDomain).trim()) {
      apiReqUrl += `&domain=${encodeURIComponent(String(provider.shortDomain).trim())}`;
    }
    const apiResp = await fetchJsonUrl(apiReqUrl);
    const shortUrl =
      apiResp.shortenedUrl ||
      apiResp.short_url ||
      apiResp.url ||
      (typeof apiResp.raw === "string" && apiResp.raw.startsWith("http") ? apiResp.raw : null);
    if (!shortUrl || apiResp.status === "error") {
      throw new Error(`VuotLink.im API trả về lỗi: ${apiResp.message || apiResp.msg || JSON.stringify(apiResp).slice(0, 140)}`);
    }
    return { redirectUrl: shortUrl, mode: "vuotlink_live" };
  }
  return { redirectUrl: fallbackGateUrl, mode: "gate" };
}

function checkAdminAuth(req) {
  const auth = String(req.headers.authorization || "");
  if (!auth.startsWith("Bearer ")) return false;
  const tok = auth.slice(7).trim();
  const exp = adminTokens.get(tok);
  if (!exp || Date.now() > exp) {
    adminTokens.delete(tok);
    return false;
  }
  return true;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8"
};

function serveFile(res, filePath, req = null) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, Object.assign({ "Content-Type": "text/plain; charset=utf-8" }, getSecurityHeaders(req, false)));
    res.end("Not Found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, Object.assign(
    {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": ext === ".png" || ext === ".svg" ? "public, max-age=3600" : "no-cache"
    },
    getSecurityHeaders(req, ext === ".html")
  ));
  fs.createReadStream(filePath).pipe(res);
}

function pruneSessions() {
  const now = Date.now();
  const entries = Object.entries(db.sessions);
  for (const [sid, s] of entries) {
    if (!s.issuedKey && now - s.createdAt > 2 * 3600 * 1000) {
      delete db.sessions[sid];
    } else if (s.issuedKey && now - s.createdAt > 48 * 3600 * 1000) {
      delete db.sessions[sid];
    }
  }
  const remaining = Object.entries(db.sessions);
  if (remaining.length > 1500) {
    remaining.sort((a, b) => (a[1].createdAt || 0) - (b[1].createdAt || 0));
    const toDrop = remaining.length - 1500;
    for (let i = 0; i < toDrop; i++) delete db.sessions[remaining[i][0]];
  }
}

const server = http.createServer(async (req, res) => {
  try {
    if (!["GET", "HEAD", "POST"].includes(req.method)) {
      return sendJson(res, 405, { ok: false, error: "Method Not Allowed" }, req);
    }
    if (!req.url || req.url.length > 2048 || req.url.includes("\0")) {
      return sendJson(res, 414, { ok: false, error: "Invalid or oversized URL" }, req);
    }

    const parsedUrl = new URL(req.url, getBaseUrl(req));
    const pathname = parsedUrl.pathname;
    const ip = getClientIp(req);

    // Anti-DDoS global rate limit (skip for authenticated chunk upload streams)
    const isAdminChunk = pathname === "/api/admin/uploads/chunk" && checkAdminAuth(req);
    if (!isAdminChunk) {
      const globalRl = checkRateLimit(ip, "global", 120, 60 * 1000, 260, 5 * 60 * 1000);
      if (!globalRl.allowed) {
        return sendJson(
          res,
          429,
          { ok: false, error: "Quá nhiều yêu cầu từ IP của bạn. Vui lòng thử lại sau." },
          req,
          { "Retry-After": String(globalRl.retryAfterSec) }
        );
      }
    }

    // 1. Root redirect -> /keys/free?admin=synix
    if (req.method === "GET" && pathname === "/") {
      res.writeHead(302, Object.assign({ Location: "/keys/free?admin=synix" }, getSecurityHeaders(req, false)));
      res.end();
      return;
    }

    // 2. Main GetKey Portal UI (/keys/free)
    if (req.method === "GET" && (pathname === "/keys/free" || pathname === "/keys/free/")) {
      serveFile(res, path.join(PUBLIC_DIR, "index.html"), req);
      return;
    }

    // 3. Built-in Vượt Link Gate Page (/gate/:sid)
    if (req.method === "GET" && pathname.startsWith("/gate/")) {
      serveFile(res, path.join(PUBLIC_DIR, "gate.html"), req);
      return;
    }

    // 4. Private Admin Dashboard UI
    if (req.method === "GET" && (pathname === ADMIN_PATH || pathname === `${ADMIN_PATH}/`)) {
      res.setHeader("X-Robots-Tag", "noindex, nofollow");
      serveFile(res, path.join(PUBLIC_DIR, "admin.html"), req);
      return;
    }

    // 4b. High-Speed Streaming File Download with HTTP Range Support (up to 10GB)
    if ((req.method === "GET" || req.method === "HEAD") && pathname.startsWith("/files/")) {
      const parts = pathname.split("/").filter(Boolean);
      const fileId = parts[1] || "";
      const item = (db.uploads || []).find((u) => u.id === fileId);
      if (!item) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("File không tồn tại hoặc đã bị xóa.");
        return;
      }
      const diskPath = path.join(UPLOADS_DIR, item.storedName);
      if (!fs.existsSync(diskPath)) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Không tìm thấy dữ liệu file trên máy chủ.");
        return;
      }

      const stat = fs.statSync(diskPath);
      const total = stat.size;
      const ext = path.extname(item.originalName).toLowerCase();
      const contentType = MIME[ext] || "application/octet-stream";
      const encodedName = encodeURIComponent(item.originalName);
      const asciiFallback = item.originalName.replace(/[^\x20-\x7E]/g, "_");
      const disp = `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedName}`;

      const range = req.headers.range;
      if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
        if (!m) {
          res.writeHead(416, { "Content-Range": `bytes */${total}` });
          res.end();
          return;
        }
        const start = m[1] ? parseInt(m[1], 10) : 0;
        const end = m[2] ? Math.min(total - 1, parseInt(m[2], 10)) : total - 1;
        if (start >= total || start > end) {
          res.writeHead(416, { "Content-Range": `bytes */${total}` });
          res.end();
          return;
        }
        if (start === 0 && req.method === "GET") {
          item.downloadsCount = (item.downloadsCount || 0) + 1;
          saveDb();
        }
        res.writeHead(206, {
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": end - start + 1,
          "Content-Type": contentType,
          "Content-Disposition": disp
        });
        if (req.method === "HEAD") return res.end();
        fs.createReadStream(diskPath, { start, end }).pipe(res);
        return;
      }

      if (req.method === "GET") {
        item.downloadsCount = (item.downloadsCount || 0) + 1;
        saveDb();
      }
      res.writeHead(200, {
        "Content-Length": total,
        "Accept-Ranges": "bytes",
        "Content-Type": contentType,
        "Content-Disposition": disp
      });
      if (req.method === "HEAD") return res.end();
      fs.createReadStream(diskPath).pipe(res);
      return;
    }

    // 5. Public Portal Config API
    if (req.method === "GET" && pathname === "/api/portal") {
      const slug = (parsedUrl.searchParams.get("admin") || "synix").toLowerCase();
      const rawPub = db.publishers[slug] || db.publishers.synix || Object.values(db.publishers)[0];
      const publisher = rawPub
        ? {
            slug: rawPub.slug,
            name: rawPub.name,
            avatar: rawPub.avatar,
            telegramUrl: rawPub.telegramUrl,
            discordUrl: rawPub.discordUrl || "https://discord.gg/umNE9S9q7V",
            apkPortalTitle: rawPub.apkPortalTitle
          }
        : null;
      const games = db.games.filter((g) => g.enabled);
      const requiredSteps = Math.max(1, Number(db.requiredLinksCount || 2));
      const providers = db.providers
        .filter((p) => p.enabled)
        .map((p) => {
          const used = getQuotaUsed(ip, p.id);
          return {
            id: p.id,
            name: p.name,
            badgeText: p.badgeText,
            siteUrl: p.siteUrl || "https://vuotlink.im/",
            theme: p.theme,
            dailyLimit: p.dailyLimit,
            requiredSteps: Number(p.requiredSteps || requiredSteps),
            usedToday: used,
            remaining: Math.max(0, p.dailyLimit - used),
            liveConnected: Boolean(p.apiToken && !p.sandbox)
          };
        });

      sendJson(res, 200, {
        ok: true,
        requiredSteps,
        portalToken: mintPortalToken(req, ip),
        publisher,
        games,
        providers,
        downloads: db.downloads
      }, req);
      return;
    }

    // 6. Start Step 1/2 of GetKey Flow
    if (req.method === "POST" && pathname === "/api/keys/start") {
      if (!verifySameOrigin(req)) {
        return sendJson(res, 403, { ok: false, error: "Invalid request origin." }, req);
      }
      const startRl = checkRateLimit(ip, "keys_start", 8, 60 * 1000, 20, 5 * 60 * 1000);
      if (!startRl.allowed) {
        return sendJson(
          res,
          429,
          { ok: false, error: "Thao tác quá nhanh. Vui lòng thử lại sau ít phút." },
          req,
          { "Retry-After": String(startRl.retryAfterSec) }
        );
      }
      pruneSessions();
      const body = await readBody(req);
      const pTok = req.headers["x-portal-token"] || body.portalToken || "";
      if (!verifyPortalToken(req, ip, pTok)) {
        return sendJson(res, 403, { ok: false, error: "Phiên trang không hợp lệ hoặc đã hết hạn. Vui lòng tải lại trang." }, req);
      }
      const adminSlug = String(body.admin || "synix").toLowerCase();
      const game = db.games.find((g) => g.id === body.gameId && g.enabled);
      if (!game) return sendJson(res, 400, { ok: false, error: "Game không hợp lệ hoặc đang tạm khóa." });

      const provider = db.providers.find((p) => p.id === body.providerId && p.enabled) || db.providers[0];
      if (!provider) return sendJson(res, 400, { ok: false, error: "Cổng vượt link không khả dụng." });

      const used = getQuotaUsed(ip, provider.id);
      if (used >= provider.dailyLimit) {
        return sendJson(res, 429, {
          ok: false,
          error: `Bạn đã nhận đủ ${provider.dailyLimit}/${provider.dailyLimit} key miễn phí trong ngày hôm nay!`
        });
      }

      const devices = 1;
      const durObj = { label: "24 Hours", hours: 24 };
      const tier = "VIP";
      const requiredSteps = Math.max(1, Number(provider.requiredSteps || db.requiredLinksCount || 2));

      const sid = crypto.randomBytes(12).toString("hex");
      const step1Nonce = crypto.randomBytes(12).toString("hex");
      const step2Nonce = crypto.randomBytes(12).toString("hex");
      const now = Date.now();
      const sig1 = signToken(`${sid}:step1:${step1Nonce}:${now}`);
      const sig2 = signToken(`${sid}:step2:${step2Nonce}:${now}`);

      db.sessions[sid] = {
        sid,
        step1Nonce,
        step2Nonce,
        sig1,
        sig2,
        ip,
        adminSlug,
        gameId: game.id,
        appId: game.appId || "synix-server",
        gameName: game.name,
        keyPrefix: game.keyPrefix || "SYNIX",
        providerId: provider.id,
        providerName: provider.name,
        devices,
        durationLabel: durObj.label,
        durationHours: durObj.hours,
        tier,
        requiredSteps,
        currentStep: 1,
        completedStep: 0,
        minWaitSec: Math.max(0, Number(provider.minWaitSec ?? 0) || 0),
        createdAt: now,
        stepStartedAt: now,
        completedAt: null,
        issuedKey: null,
        issuedRemote: false
      };
      saveDb();

      const baseUrl = getBaseUrl(req);
      const callbackStep1 = `${baseUrl}/keys/callback?sid=${sid}&step=1&sig=${sig1}`;
      try {
        const redir = await buildShortlinkRedirect(req, provider, callbackStep1, `${baseUrl}/gate/${sid}?step=1`);
        return sendJson(res, 200, { ok: true, sid, step: 1, requiredSteps, ...redir });
      } catch (err) {
        return sendJson(res, 502, { ok: false, error: err.message });
      }
    }

    // 6b. Fetch Session Progress (for Step 1/2 -> Step 2/2 intermediate screen)
    if (req.method === "GET" && pathname.startsWith("/api/keys/session/")) {
      const sid = pathname.split("/").pop();
      const sess = db.sessions[sid];
      if (!sess) return sendJson(res, 404, { ok: false, error: "Phiên nhận key không tồn tại hoặc đã hết hạn." });
      return sendJson(res, 200, {
        ok: true,
        sid: sess.sid,
        gameName: sess.gameName,
        tier: sess.tier,
        devices: sess.devices,
        durationLabel: sess.durationLabel,
        completedStep: sess.completedStep,
        requiredSteps: sess.requiredSteps || 2,
        issuedKey: sess.issuedKey
      });
    }

    // 6c. Launch Step 2/2 Vượt Link
    if (req.method === "POST" && pathname === "/api/keys/next-step") {
      if (!verifySameOrigin(req)) {
        return sendJson(res, 403, { ok: false, error: "Invalid request origin." }, req);
      }
      const nextRl = checkRateLimit(ip, "keys_next", 10, 60 * 1000, 25, 5 * 60 * 1000);
      if (!nextRl.allowed) {
        return sendJson(res, 429, { ok: false, error: "Thao tác quá nhanh." }, req, { "Retry-After": String(nextRl.retryAfterSec) });
      }
      const body = await readBody(req);
      const sid = String(body.sid || "");
      const sess = db.sessions[sid];
      if (!sess) return sendJson(res, 404, { ok: false, error: "Phiên nhận key không tồn tại hoặc đã hết hạn." });
      if (sess.issuedKey) {
        return sendJson(res, 200, {
          ok: true,
          redirectUrl: `/keys/free?admin=${encodeURIComponent(sess.adminSlug)}&issued=${encodeURIComponent(sess.sid)}`
        });
      }
      if (sess.completedStep < 1) {
        return sendJson(res, 400, { ok: false, error: "Bạn cần hoàn thành Link 1/2 trước khi sang Link 2/2!" });
      }

      const provider = db.providers.find((p) => p.id === sess.providerId && p.enabled) || db.providers[0];
      sess.currentStep = 2;
      sess.stepStartedAt = Date.now();
      saveDb();

      const baseUrl = getBaseUrl(req);
      const callbackStep2 = `${baseUrl}/keys/callback?sid=${sess.sid}&step=2&sig=${sess.sig2}`;
      try {
        const redir = await buildShortlinkRedirect(req, provider, callbackStep2, `${baseUrl}/gate/${sess.sid}?step=2`);
        return sendJson(res, 200, { ok: true, sid: sess.sid, step: 2, requiredSteps: sess.requiredSteps || 2, ...redir });
      } catch (err) {
        return sendJson(res, 502, { ok: false, error: err.message });
      }
    }

    // 7. Gate Metadata & Unlock APIs (supports Step 1/2 & Step 2/2)
    if (pathname.startsWith("/api/gate/")) {
      const parts = pathname.split("/").filter(Boolean);
      const sid = parts[2];
      const sess = db.sessions[sid];
      if (!sess) return sendJson(res, 404, { ok: false, error: "Phiên vượt link không tồn tại hoặc đã hết hạn." });

      const stepNum = sess.currentStep || 1;
      const stepStart = sess.stepStartedAt || sess.createdAt;

      if (req.method === "GET" && parts.length === 3) {
        const elapsed = (Date.now() - stepStart) / 1000;
        const remain = Math.max(0, Math.ceil(sess.minWaitSec - elapsed));
        return sendJson(res, 200, {
          ok: true,
          sid: sess.sid,
          step: stepNum,
          requiredSteps: sess.requiredSteps || 2,
          providerName: sess.providerName,
          gameName: sess.gameName,
          durationLabel: sess.durationLabel,
          tier: sess.tier,
          minWaitSec: sess.minWaitSec,
          remainingSec: remain,
          completed: Boolean(sess.issuedKey)
        });
      }

      if (req.method === "POST" && parts[3] === "unlock") {
        const elapsed = (Date.now() - stepStart) / 1000;
        if (sess.minWaitSec > 0 && elapsed + 0.4 < sess.minWaitSec) {
          return sendJson(res, 403, {
            ok: false,
            error: `Vui lòng chờ đủ ${Math.ceil(sess.minWaitSec - elapsed)} giây để xác thực Link ${stepNum}/${sess.requiredSteps || 2}.`
          });
        }
        const sig = stepNum === 1 ? sess.sig1 : sess.sig2;
        const callbackUrl = `/keys/callback?sid=${encodeURIComponent(sess.sid)}&step=${stepNum}&sig=${encodeURIComponent(sig)}`;
        return sendJson(res, 200, { ok: true, callbackUrl });
      }
    }

    // 8. Multi-Step Callback Handler (/keys/callback?sid=...&step=1|2&sig=...)
    if (req.method === "GET" && pathname === "/keys/callback") {
      const cbRl = checkRateLimit(ip, "keys_cb", 20, 60 * 1000, 45, 5 * 60 * 1000);
      if (!cbRl.allowed) {
        return sendJson(res, 429, { ok: false, error: "Quá nhiều yêu cầu callback." }, req, { "Retry-After": String(cbRl.retryAfterSec) });
      }
      const sid = parsedUrl.searchParams.get("sid") || "";
      const step = Number(parsedUrl.searchParams.get("step") || 1);
      const sig = parsedUrl.searchParams.get("sig") || "";
      const sess = db.sessions[sid];

      if (!sess) {
        res.writeHead(302, { Location: `/keys/free?admin=synix&err=${encodeURIComponent("Phiên nhận key không hợp lệ hoặc đã hết hạn.")}` });
        res.end();
        return;
      }

      const requiredSteps = Number(sess.requiredSteps || 2);
      const expectedSig =
        step === 1
          ? signToken(`${sess.sid}:step1:${sess.step1Nonce}:${sess.createdAt}`)
          : signToken(`${sess.sid}:step2:${sess.step2Nonce}:${sess.createdAt}`);

      if (!safeEqualStr(sig, expectedSig)) {
        res.writeHead(302, { Location: `/keys/free?admin=${sess.adminSlug}&err=${encodeURIComponent("Chữ ký bảo mật vượt link không hợp lệ (Anti-Bypass)!")}` });
        res.end();
        return;
      }

      const stepStart = sess.stepStartedAt || sess.createdAt;
      const elapsed = (Date.now() - stepStart) / 1000;
      if (sess.minWaitSec > 0 && elapsed + 0.4 < sess.minWaitSec) {
        res.writeHead(302, { Location: `/keys/free?admin=${sess.adminSlug}&err=${encodeURIComponent(`Phát hiện bỏ qua bước vượt Link ${step}/${requiredSteps} quá nhanh (Anti-Bypass)!`)}` });
        res.end();
        return;
      }

      // STEP 1 COMPLETED -> Redirect back to Portal for Step 2/2!
      if (step === 1 && requiredSteps >= 2) {
        if (sess.completedStep < 1) {
          sess.completedStep = 1;
          sess.currentStep = 2;
          saveDb();
        }
        res.writeHead(302, {
          Location: `/keys/free?admin=${encodeURIComponent(sess.adminSlug)}&continue=${encodeURIComponent(sess.sid)}`
        });
        res.end();
        return;
      }

      // STEP 2 COMPLETED -> Verify Step 1 was also completed, then create real key on synixcheats.click!
      if (requiredSteps >= 2 && sess.completedStep < 1) {
        res.writeHead(302, { Location: `/keys/free?admin=${sess.adminSlug}&err=${encodeURIComponent("Bạn chưa hoàn thành Link 1/2!")}` });
        res.end();
        return;
      }

      if (!sess.issuedKey) {
        const used = getQuotaUsed(ip, sess.providerId);
        const prov = db.providers.find((p) => p.id === sess.providerId);
        const limit = prov ? prov.dailyLimit : 2;
        if (used >= limit) {
          res.writeHead(302, { Location: `/keys/free?admin=${sess.adminSlug}&err=${encodeURIComponent("Đã vượt quá số lượt nhận key miễn phí trong ngày.")}` });
          res.end();
          return;
        }

        let createdInfo;
        try {
          createdInfo = await createKeyOnSynixRemote(sess);
        } catch (err) {
          res.writeHead(302, {
            Location: `/keys/free?admin=${encodeURIComponent(sess.adminSlug)}&continue=${encodeURIComponent(sess.sid)}&err=${encodeURIComponent(err.message)}`
          });
          res.end();
          return;
        }

        const keyCode = createdInfo.key;
        const now = Date.now();
        const expiresAt = now + sess.durationHours * 3600 * 1000;

        db.keys[keyCode] = {
          key: keyCode,
          appId: sess.appId || "synix-server",
          gameId: sess.gameId,
          gameName: sess.gameName,
          tier: sess.tier,
          maxDevices: sess.devices,
          hwids: [],
          durationLabel: sess.durationLabel,
          durationHours: sess.durationHours,
          source: createdInfo.remote ? "synixcheats.click (2-Link)" : "local-fallback (2-Link)",
          adminSlug: sess.adminSlug,
          ip,
          status: "active",
          createdAt: now,
          expiresAt
        };

        sess.completedStep = requiredSteps;
        sess.issuedKey = keyCode;
        sess.issuedRemote = Boolean(createdInfo.remote);
        sess.completedAt = now;
        incrementQuota(ip, sess.providerId);
        saveDb();
      }

      res.writeHead(302, {
        Location: `/keys/free?admin=${encodeURIComponent(sess.adminSlug)}&issued=${encodeURIComponent(sess.sid)}`
      });
      res.end();
      return;
    }

    // 9. Fetch Issued Key Details for Completed Session
    if (req.method === "GET" && pathname.startsWith("/api/keys/issued/")) {
      const sid = pathname.split("/").pop();
      const sess = db.sessions[sid];
      if (!sess || !sess.issuedKey || !db.keys[sess.issuedKey]) {
        return sendJson(res, 404, { ok: false, error: "Không tìm thấy thông tin key đã cấp." });
      }
      const k = db.keys[sess.issuedKey];
      return sendJson(res, 200, {
        ok: true,
        key: k.key,
        gameName: k.gameName,
        appId: k.appId,
        tier: k.tier,
        maxDevices: k.maxDevices,
        devicesUsed: k.hwids.length,
        durationLabel: k.durationLabel,
        providerName: sess.providerName,
        issuedRemote: Boolean(sess.issuedRemote),
        createdAt: k.createdAt,
        expiresAt: k.expiresAt
      });
    }

    // 10. Local Fallback / Proxy License Verification Endpoint (/license_api.php)
    if (pathname === "/license_api.php" || pathname === "/api/v1/auth/verify") {
      const verRl = checkRateLimit(ip, "verify_api", 45, 60 * 1000, 120, 5 * 60 * 1000);
      if (!verRl.allowed) {
        return sendJson(res, 429, { ok: false, valid: false, error: "rate_limited" }, req, { "Retry-After": String(verRl.retryAfterSec) });
      }
      const body = req.method === "POST" ? await readBody(req) : {};
      const keyStr = String(body.license || body.key || parsedUrl.searchParams.get("license") || parsedUrl.searchParams.get("key") || "").trim();
      const hwid = String(body.hwid || body.device_id || parsedUrl.searchParams.get("hwid") || "DEFAULT-HWID").trim();
      const appId = String(body.app_id || body.appid || parsedUrl.searchParams.get("app_id") || "synix-server").trim();

      if (!keyStr) {
        return sendJson(res, 400, { ok: false, valid: false, success: false, error: "license_required", message: "Missing Key" });
      }
      const rec = db.keys[keyStr];
      if (!rec) {
        return sendJson(res, 200, { ok: true, valid: false, success: false, error: "invalid_key", message: "Invalid Key" });
      }
      if (rec.status !== "active") {
        return sendJson(res, 200, { ok: true, valid: false, success: false, error: "key_banned", message: "Key Banned" });
      }
      if (Date.now() > rec.expiresAt) {
        return sendJson(res, 200, { ok: true, valid: false, success: false, error: "key_expired", message: "Key Expired" });
      }
      if (appId && rec.appId && rec.appId !== "ALL" && rec.appId !== appId) {
        return sendJson(res, 200, { ok: true, valid: false, success: false, error: "wrong_app", message: "Wrong App ID" });
      }
      if (!rec.hwids.includes(hwid)) {
        if (rec.hwids.length >= rec.maxDevices) {
          return sendJson(res, 200, { ok: true, valid: false, success: false, error: "hwid_mismatch", message: "HWID Limit Reached" });
        }
        rec.hwids.push(hwid);
        saveDb();
      }

      return sendJson(res, 200, {
        ok: true,
        valid: true,
        success: true,
        status: "success",
        message: "Welcome To Synix Cheats",
        tier: rec.tier,
        app_id: rec.appId,
        devices_used: rec.hwids.length,
        max_devices: rec.maxDevices,
        expires_at: Math.floor(rec.expiresAt / 1000)
      });
    }

    // 11. Admin APIs
    if (req.method === "POST" && pathname === "/api/admin/login") {
      if (!verifySameOrigin(req)) {
        return sendJson(res, 403, { ok: false, error: "Invalid request origin." }, req);
      }
      const admRl = checkRateLimit(ip, "admin_login", 10, 60 * 1000, 20, 10 * 60 * 1000);
      if (!admRl.allowed) {
        return sendJson(res, 429, { ok: false, error: "Thử đăng nhập quá nhanh." }, req, { "Retry-After": String(admRl.retryAfterSec) });
      }
      const now = Date.now();
      const failState = adminLoginFailures.get(ip);
      if (failState && failState.blockedUntil > now) {
        return sendJson(res, 429, { ok: false, error: "Thử sai quá nhiều lần. Vui lòng chờ 10 phút." }, req);
      }
      const body = await readBody(req);
      const pw = String(body.password || "");
      if (!safeEqualStr(hashPassword(pw), db.adminPassHash)) {
        const nextCount = (failState?.count || 0) + 1;
        adminLoginFailures.set(ip, {
          count: nextCount,
          blockedUntil: nextCount >= 5 ? now + 10 * 60 * 1000 : 0
        });
        return sendJson(res, 401, { ok: false, error: "Mật khẩu quản trị không đúng." });
      }
      adminLoginFailures.delete(ip);
      const tok = crypto.randomBytes(24).toString("hex");
      adminTokens.set(tok, now + 24 * 3600 * 1000);
      return sendJson(res, 200, { ok: true, token: tok });
    }

    if (pathname.startsWith("/api/admin/")) {
      if (!checkAdminAuth(req)) {
        return sendJson(res, 401, { ok: false, error: "Chưa đăng nhập Admin." });
      }

      if (req.method === "GET" && pathname === "/api/admin/state") {
        const allKeys = Object.values(db.keys).sort((a, b) => b.createdAt - a.createdAt);
        const now = Date.now();
        const activeCount = allKeys.filter((k) => k.status === "active" && k.expiresAt > now).length;
        return sendJson(res, 200, {
          ok: true,
          stats: {
            totalKeys: allKeys.length,
            activeKeys: activeCount,
            totalSessions: Object.keys(db.sessions).length,
            gamesCount: db.games.length
          },
          requiredLinksCount: db.requiredLinksCount || 2,
          synixRemote: {
            enabled: db.synixRemote.enabled,
            baseUrl: db.synixRemote.baseUrl,
            apiUrl: db.synixRemote.apiUrl,
            appId: db.synixRemote.appId,
            ownerId: db.synixRemote.ownerId,
            version: db.synixRemote.version,
            adminUsername: db.synixRemote.adminUsername,
            hasPassword: Boolean(db.synixRemote.adminPassword),
            customCreateUrl: db.synixRemote.customCreateUrl || "",
            connected: Boolean(db.synixRemote.sessionCookie),
            discoveredActions: db.synixRemote.discoveredActions || [],
            lastStatus: db.synixRemote.lastStatus || ""
          },
          publishers: db.publishers,
          games: db.games,
          providers: db.providers,
          downloads: db.downloads,
          uploads: (db.uploads || []).slice().sort((a, b) => b.uploadedAt - a.uploadedAt),
          maxUploadBytes: MAX_UPLOAD_BYTES,
          keys: allKeys.slice(0, 200)
        });
      }

      // Connect & Test SynixCheats.click Remote Auth Server
      if (req.method === "POST" && pathname === "/api/admin/synix-remote/save") {
        const body = await readBody(req);
        db.synixRemote.baseUrl = String(body.baseUrl || "https://synixcheats.click").replace(/\/+$/, "");
        db.synixRemote.apiUrl = `${db.synixRemote.baseUrl}/license_api.php`;
        db.synixRemote.appId = String(body.appId || "synix-server").trim();
        db.synixRemote.ownerId = String(body.ownerId || "synix-cheats").trim();
        db.synixRemote.version = String(body.version || "1.0").trim();
        db.synixRemote.adminUsername = String(body.adminUsername || "").trim();
        if (body.adminPassword && String(body.adminPassword).trim()) {
          db.synixRemote.adminPassword = String(body.adminPassword).trim();
        }
        if (typeof body.customCreateUrl === "string") {
          db.synixRemote.customCreateUrl = body.customCreateUrl.trim();
        }
        db.synixRemote.sessionCookie = "";
        saveDb();

        if (db.synixRemote.adminUsername && db.synixRemote.adminPassword) {
          try {
            const disc = await synixRemoteLoginAndDiscover();
            return sendJson(res, 200, {
              ok: true,
              connected: true,
              discoveredActions: disc.uniqueActions,
              message: `Đăng nhập thành công vào ${db.synixRemote.baseUrl} (AppID: ${db.synixRemote.appId})`
            });
          } catch (err) {
            db.synixRemote.lastStatus = "Lỗi đăng nhập: " + err.message;
            saveDb();
            return sendJson(res, 400, { ok: false, error: err.message });
          }
        }
        return sendJson(res, 200, { ok: true, connected: false, message: "Đã lưu cấu hình Server Auth." });
      }

      if (req.method === "POST" && pathname === "/api/admin/synix-remote/test-create") {
        try {
          const dummySess = {
            appId: db.synixRemote.appId || "synix-server",
            keyPrefix: "SYNIX",
            durationHours: 24,
            devices: 1,
            tier: "VIP",
            ip: "admin-test"
          };
          const created = await createKeyOnSynixRemote(dummySess);
          const now = Date.now();
          db.keys[created.key] = {
            key: created.key,
            appId: dummySess.appId,
            gameId: "synix-kernel-root",
            gameName: "SYNIX AUTH TEST",
            tier: "VIP",
            maxDevices: 1,
            hwids: [],
            durationLabel: "1 Day",
            durationHours: 24,
            source: created.remote ? "synixcheats.click (Test)" : "local-fallback (Test)",
            adminSlug: "synix",
            ip: "admin",
            status: "active",
            createdAt: now,
            expiresAt: now + 24 * 3600 * 1000
          };
          saveDb();
          return sendJson(res, 200, { ok: true, ...created });
        } catch (err) {
          return sendJson(res, 400, { ok: false, error: err.message });
        }
      }

      // 10GB Chunked Streaming File Upload Endpoints
      if (req.method === "POST" && pathname === "/api/admin/uploads/init") {
        const body = await readBody(req);
        const totalSize = Number(body.fileSize || 0);
        if (!Number.isFinite(totalSize) || totalSize <= 0) {
          return sendJson(res, 400, { ok: false, error: "Dung lượng file không hợp lệ." });
        }
        if (totalSize > MAX_UPLOAD_BYTES) {
          return sendJson(res, 413, { ok: false, error: "File vượt quá giới hạn tối đa 10 GB!" });
        }
        const originalName = sanitizeFileName(body.fileName || "file.bin");
        const uploadId = crypto.randomBytes(10).toString("hex");
        const tempName = `.part_${uploadId}_${originalName}`;
        const tempPath = path.join(UPLOADS_DIR, tempName);
        fs.writeFileSync(tempPath, Buffer.alloc(0));

        pendingUploads.set(uploadId, {
          uploadId,
          originalName,
          tempName,
          tempPath,
          totalSize,
          receivedBytes: 0,
          title: String(body.title || originalName).trim() || originalName,
          subtitle: String(body.subtitle || "").trim(),
          tag: String(body.tag || "FILE / APK").trim() || "FILE / APK",
          addToApkModal: body.addToApkModal !== false,
          createdAt: Date.now()
        });

        return sendJson(res, 200, { ok: true, uploadId, chunkSize: 16 * 1024 * 1024 });
      }

      if (req.method === "POST" && pathname === "/api/admin/uploads/chunk") {
        req.setTimeout(300000);
        const uploadId = parsedUrl.searchParams.get("uploadId") || "";
        const offset = Number(parsedUrl.searchParams.get("offset") || 0);
        const up = pendingUploads.get(uploadId);
        if (!up) {
          req.resume();
          return sendJson(res, 404, { ok: false, error: "Phiên upload không tồn tại hoặc đã bị hủy." });
        }
        if (offset !== up.receivedBytes) {
          req.resume();
          return sendJson(res, 409, { ok: false, error: `Lệch byte offset (server=${up.receivedBytes}, client=${offset}).` });
        }

        await new Promise((resolve, reject) => {
          let chunkBytes = 0;
          let aborted = false;
          const ws = fs.createWriteStream(up.tempPath, { flags: "a" });
          req.on("data", (chunk) => {
            chunkBytes += chunk.length;
            if (up.receivedBytes + chunkBytes > MAX_UPLOAD_BYTES || up.receivedBytes + chunkBytes > up.totalSize) {
              aborted = true;
              ws.destroy();
              req.destroy();
              reject(new Error("Vượt quá kích thước 10 GB cho phép."));
            }
          });
          req.pipe(ws);
          ws.on("finish", () => {
            if (!aborted) {
              up.receivedBytes += chunkBytes;
              resolve();
            }
          });
          ws.on("error", reject);
          req.on("error", reject);
        });

        return sendJson(res, 200, { ok: true, receivedBytes: up.receivedBytes });
      }

      if (req.method === "POST" && pathname === "/api/admin/uploads/complete") {
        const body = await readBody(req);
        const up = pendingUploads.get(String(body.uploadId || ""));
        if (!up) return sendJson(res, 404, { ok: false, error: "Không tìm thấy phiên upload." });

        const actualSize = fs.existsSync(up.tempPath) ? fs.statSync(up.tempPath).size : 0;
        if (actualSize !== up.totalSize) {
          return sendJson(res, 400, { ok: false, error: `File chưa nhận đủ dữ liệu (${actualSize}/${up.totalSize} bytes).` });
        }

        const fileId = crypto.randomBytes(6).toString("hex");
        const storedName = `${fileId}_${up.originalName}`;
        const finalPath = path.join(UPLOADS_DIR, storedName);
        fs.renameSync(up.tempPath, finalPath);
        pendingUploads.delete(up.uploadId);

        const dlUrl = `/files/${fileId}/${encodeURIComponent(up.originalName)}`;
        const record = {
          id: fileId,
          originalName: up.originalName,
          storedName,
          sizeBytes: actualSize,
          title: up.title,
          subtitle: up.subtitle,
          tag: up.tag,
          url: dlUrl,
          downloadsCount: 0,
          addedToModal: up.addToApkModal,
          uploadedAt: Date.now()
        };

        db.uploads = db.uploads || [];
        db.uploads.unshift(record);

        if (up.addToApkModal) {
          const sizeLabel =
            actualSize >= 1024 ** 3
              ? `${(actualSize / 1024 ** 3).toFixed(2)} GB`
              : `${(actualSize / 1024 ** 2).toFixed(1)} MB`;
          db.downloads = db.downloads || [];
          db.downloads.unshift({
            id: `up-${fileId}`,
            uploadId: fileId,
            title: up.title,
            subtitle: up.subtitle ? `${up.subtitle} • ${sizeLabel}` : `Dung lượng: ${sizeLabel}`,
            tag: up.tag,
            url: dlUrl
          });
        }

        saveDb();
        return sendJson(res, 200, { ok: true, file: record });
      }

      if (req.method === "POST" && pathname === "/api/admin/uploads/cancel") {
        const body = await readBody(req);
        const up = pendingUploads.get(String(body.uploadId || ""));
        if (up) {
          pendingUploads.delete(up.uploadId);
          if (fs.existsSync(up.tempPath)) {
            try { fs.unlinkSync(up.tempPath); } catch {}
          }
        }
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === "POST" && pathname === "/api/admin/uploads/delete") {
        const body = await readBody(req);
        const fid = String(body.id || "");
        db.uploads = db.uploads || [];
        const idx = db.uploads.findIndex((u) => u.id === fid);
        if (idx === -1) return sendJson(res, 404, { ok: false, error: "Không tìm thấy file cần xóa." });
        const item = db.uploads[idx];
        const diskPath = path.join(UPLOADS_DIR, item.storedName);
        if (fs.existsSync(diskPath)) {
          try { fs.unlinkSync(diskPath); } catch {}
        }
        db.uploads.splice(idx, 1);
        db.downloads = (db.downloads || []).filter((d) => d.uploadId !== fid && d.id !== `up-${fid}` && d.url !== item.url);
        saveDb();
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === "POST" && pathname === "/api/admin/save-config") {
        const body = await readBody(req, 2 * 1024 * 1024);
        if (body.publishers && typeof body.publishers === "object") db.publishers = body.publishers;
        if (Array.isArray(body.games)) db.games = body.games;
        if (Array.isArray(body.providers)) db.providers = body.providers;
        if (Array.isArray(body.downloads)) db.downloads = body.downloads;
        if (body.newPassword && String(body.newPassword).length >= 4) {
          db.adminPassHash = hashPassword(String(body.newPassword));
        }
        saveDb();
        return sendJson(res, 200, { ok: true });
      }

      if (req.method === "POST" && pathname === "/api/admin/keys/create") {
        const body = await readBody(req);
        const game = db.games.find((g) => g.id === body.gameId) || db.games[0];
        const count = Math.max(1, Math.min(50, Number(body.count || 1)));
        const hours = Math.max(1, Number(body.hours || 24));
        const maxDevices = Math.max(1, Number(body.maxDevices || 1));
        const tier = String(body.tier || "VIP");
        const created = [];
        const now = Date.now();

        for (let i = 0; i < count; i++) {
          let code;
          let source = "admin-local";
          if (db.synixRemote.adminUsername && db.synixRemote.adminPassword) {
            const r = await createKeyOnSynixRemote({
              appId: game.appId || db.synixRemote.appId || "synix-server",
              keyPrefix: game.keyPrefix || "SYNIX",
              durationHours: hours,
              devices: maxDevices,
              tier,
              ip: "admin"
            });
            code = r.key;
            if (r.remote) source = "synixcheats.click (Admin)";
          } else {
            code = generateSynixFormatKey(game.keyPrefix || "SYNIX");
          }

          db.keys[code] = {
            key: code,
            appId: game.appId || "synix-server",
            gameId: game.id,
            gameName: game.name,
            tier,
            maxDevices,
            hwids: [],
            durationLabel: hours % 24 === 0 ? `${hours / 24} Days` : `${hours} Hours`,
            durationHours: hours,
            source,
            adminSlug: "synix",
            ip: "admin",
            status: "active",
            createdAt: now,
            expiresAt: now + hours * 3600 * 1000
          };
          created.push(code);
        }
        saveDb();
        return sendJson(res, 200, { ok: true, created });
      }

      if (req.method === "POST" && pathname === "/api/admin/keys/action") {
        const body = await readBody(req);
        const action = body.action;
        if (action === "reset_quotas") {
          db.quotas = {};
          saveDb();
          return sendJson(res, 200, { ok: true });
        }
        const rec = db.keys[body.key];
        if (!rec) return sendJson(res, 404, { ok: false, error: "Không tìm thấy key." });
        if (action === "reset_hwid") rec.hwids = [];
        else if (action === "ban") rec.status = "banned";
        else if (action === "unban") rec.status = "active";
        else if (action === "delete") delete db.keys[body.key];
        saveDb();
        return sendJson(res, 200, { ok: true });
      }
    }

    // 12. Static assets inside public/ (never serve admin.html or dotfiles directly)
    const relPath = pathname.replace(/^\/+/, "");
    const hasDotSegment = relPath.split("/").some((seg) => seg.startsWith("."));
    const staticFile = path.resolve(PUBLIC_DIR, relPath);
    const adminHtmlPath = path.resolve(PUBLIC_DIR, "admin.html");
    if (
      relPath &&
      !hasDotSegment &&
      staticFile.toLowerCase() !== adminHtmlPath.toLowerCase() &&
      staticFile.startsWith(PUBLIC_DIR + path.sep) &&
      fs.existsSync(staticFile) &&
      !fs.statSync(staticFile).isDirectory()
    ) {
      serveFile(res, staticFile, req);
      return;
    }

    res.writeHead(404, Object.assign({ "Content-Type": "text/plain; charset=utf-8" }, getSecurityHeaders(req, false)));
    res.end("404 Not Found");
  } catch (err) {
    console.error("Server error:", err);
    sendJson(res, 500, { ok: false, error: "Lỗi máy chủ nội bộ: " + err.message }, req);
  }
});

server.headersTimeout = 15000;
server.requestTimeout = 30000;
server.keepAliveTimeout = 15000;
server.maxHeadersCount = 64;
server.maxRequestsPerSocket = 100;

server.listen(PORT, () => {
  console.log(`[SYNIX PORTAL] Running on http://localhost:${PORT}/keys/free?admin=synix`);
  console.log(`[SYNIX ADMIN]  Private admin panel active on ${ADMIN_PATH}`);
  if (db.synixRemote.adminUsername && db.synixRemote.adminPassword) {
    synixRemoteLoginAndDiscover()
      .then((d) => console.log(`[SYNIX REMOTE] Connected as ${db.synixRemote.adminUsername} (${d.uniqueActions.length} actions)`))
      .catch((err) => console.error(`[SYNIX REMOTE] Auto-login failed: ${err.message}`));
  }
});
