const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const startedAt = Date.now();
const indexFile = path.join(__dirname, "public", "index.html");
const sitesDir = path.join(__dirname, "sites");
const pin = process.env.DASHBOARD_PIN;
const sessions = new Map();
const loginAttempts = new Map();
const MAX_UPLOAD = 25 * 1024 * 1024;

const authEnabled = /^\d{5}$/.test(pin || "");

function send(res, status, body, type = "text/plain; charset=utf-8", headers = {}) {
  res.writeHead(status, { "Content-Type": type, "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store", ...headers });
  res.end(body);
}

function getSession(req) {
  const token = (req.headers.cookie || "").split(";").map(v => v.trim()).find(v => v.startsWith("sid="))?.slice(4);
  const session = token && sessions.get(token);
  if (!session || session.expires < Date.now()) { if (token) sessions.delete(token); return null; }
  session.expires = Date.now() + 12 * 60 * 60 * 1000;
  return session;
}

function readBody(req, max = 16 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on("data", chunk => { size += chunk.length; if (size > max) { reject(new Error("Request too large")); req.destroy(); } else chunks.push(chunk); });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function safeSiteName(value) {
  return typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,39}$/.test(value);
}

function zipEntries(buffer) {
  const entries = []; let offset = 0; let total = 0;
  while (offset + 4 <= buffer.length && buffer.readUInt32LE(offset) === 0x04034b50) {
    if (offset + 30 > buffer.length) throw new Error("ZIP rusak");
    const flags = buffer.readUInt16LE(offset + 6), method = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18), nameLength = buffer.readUInt16LE(offset + 26), extraLength = buffer.readUInt16LE(offset + 28);
    if (flags & 1 || ![0, 8].includes(method)) throw new Error("Format ZIP tidak didukung");
    const nameStart = offset + 30, dataStart = nameStart + nameLength + extraLength;
    if (dataStart + compressedSize > buffer.length) throw new Error("ZIP rusak");
    const name = buffer.subarray(nameStart, nameStart + nameLength).toString("utf8").replace(/\\/g, "/");
    if (name.endsWith("/")) { offset = dataStart + compressedSize; continue; }
    if (name.startsWith("/") || name.split("/").some(part => !part || part === "." || part === "..") || name.includes(":")) throw new Error("Path ZIP tidak aman");
    const raw = buffer.subarray(dataStart, dataStart + compressedSize);
    const data = method === 0 ? raw : require("zlib").inflateRawSync(raw, { maxOutputLength: MAX_UPLOAD });
    total += data.length;
    if (total > MAX_UPLOAD || entries.length >= 500 || data.length > MAX_UPLOAD) throw new Error("Batas ukuran/jumlah file terlampaui");
    entries.push({ name, data }); offset = dataStart + compressedSize;
  }
  if (!entries.length) throw new Error("ZIP kosong atau format tidak valid");
  return entries;
}

function mimeType(file) {
  return ({ ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".woff": "font/woff", ".woff2": "font/woff2" })[path.extname(file).toLowerCase()] || "application/octet-stream";
}

function getStorage() {
  try {
    const stat = fs.statfsSync(process.cwd());
    return {
      total: stat.blocks * stat.bsize,
      free: stat.bavail * stat.bsize,
      used: (stat.blocks - stat.bfree) * stat.bsize
    };
  } catch {
    return null;
  }
}

function getCpuLoad() {
  const cpus = os.cpus() || [];
  if (!cpus.length) return 0;
  let idle = 0, total = 0;
  for (const cpu of cpus) {
    for (const key of Object.keys(cpu.times)) total += cpu.times[key];
    idle += cpu.times.idle;
  }
  return total ? Math.round((1 - idle / total) * 100) : 0;
}

function getLanIps() {
  const nets = os.networkInterfaces() || {};
  const ips = [];
  for (const list of Object.values(nets)) {
    for (const item of list || []) {
      if (item.family === "IPv4" && !item.internal) ips.push(item.address);
    }
  }
  return ips;
}

function stats() {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const storage = getStorage();
  return {
    hostname: os.hostname(),
    platform: `${os.platform()} ${os.arch()}`,
    node: process.version,
    authEnabled,
    lanIps: getLanIps(),
    uptime: Math.floor(process.uptime()),
    hostUptime: Math.floor(os.uptime()),
    memory: {
      total: totalMem,
      free: freeMem,
      used: totalMem - freeMem,
      percent: totalMem ? Math.round(((totalMem - freeMem) / totalMem) * 100) : 0
    },
    processMemory: process.memoryUsage(),
    cpu: { model: (os.cpus()[0] || {}).model || "Unknown", cores: os.cpus().length, load: getCpuLoad() },
    storage,
    time: new Date().toISOString()
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (!authEnabled && (url.pathname === "/login" || url.pathname === "/logout")) return res.writeHead(303, { Location: "/" }).end();
    if (url.pathname === "/login" && req.method === "POST") {
      const client = req.socket.remoteAddress || "unknown";
      const attempts = loginAttempts.get(client) || { count: 0, reset: Date.now() + 15 * 60 * 1000 };
      if (attempts.reset < Date.now()) { attempts.count = 0; attempts.reset = Date.now() + 15 * 60 * 1000; }
      if (attempts.count >= 5) return send(res, 429, "Terlalu banyak percobaan. Coba lagi dalam 15 menit.");
      const body = new URLSearchParams((await readBody(req)).toString());
      const suppliedPin = body.get("pin") || "";
      if (!/^\d{5}$/.test(suppliedPin) || !crypto.timingSafeEqual(Buffer.from(suppliedPin), Buffer.from(pin))) {
        attempts.count++; loginAttempts.set(client, attempts);
        return send(res, 401, "PIN salah", "text/plain; charset=utf-8", { "Set-Cookie": "sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" });
      }
      loginAttempts.delete(client);
      const token = crypto.randomBytes(32).toString("hex");
      sessions.set(token, { expires: Date.now() + 12 * 60 * 60 * 1000 });
      return send(res, 200, "OK", "text/plain; charset=utf-8", { "Set-Cookie": `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200` });
    }
    if (url.pathname === "/logout" && req.method === "POST") {
      const token = (req.headers.cookie || "").split(";").map(v => v.trim()).find(v => v.startsWith("sid="))?.slice(4);
      if (token) sessions.delete(token);
      return send(res, 200, "OK", "text/plain; charset=utf-8", { "Set-Cookie": "sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0" });
    }
    const session = !authEnabled || getSession(req);
    if (url.pathname === "/login" && req.method === "GET") {
      if (session) return res.writeHead(303, { Location: "/" }).end();
      const loginFile = path.join(__dirname, "public", "login.html");
      return fs.readFile(loginFile, (err, data) => err ? send(res, 500, "Login page unavailable") : send(res, 200, data, "text/html; charset=utf-8"));
    }
    if (!session) return res.writeHead(303, { Location: "/login" }).end();
    if (url.pathname === "/api/stats" && req.method === "GET") return send(res, 200, JSON.stringify(stats()), "application/json; charset=utf-8");
    if (url.pathname === "/api/sites" && req.method === "GET") {
      const names = (await fs.promises.readdir(sitesDir).catch(() => [])).filter(safeSiteName);
      const list = await Promise.all(names.map(async name => {
        let files = 0, bytes = 0;
        const walk = async dir => {
          const items = await fs.promises.readdir(dir, { withFileTypes: true }).catch(() => []);
          for (const it of items) {
            const p = path.join(dir, it.name);
            if (it.isDirectory()) await walk(p);
            else if (it.isFile()) {
              files++;
              const st = await fs.promises.stat(p).catch(() => null);
              if (st) bytes += st.size;
            }
          }
        };
        await walk(path.join(sitesDir, name));
        return { name, files, bytes };
      }));
      return send(res, 200, JSON.stringify(list), "application/json; charset=utf-8");
    }
    if (url.pathname === "/api/sites" && req.method === "DELETE") {
      const name = url.searchParams.get("name");
      if (!safeSiteName(name)) return send(res, 400, "Nama website tidak valid");
      await fs.promises.rm(path.join(sitesDir, name), { recursive: true, force: true });
      return send(res, 200, JSON.stringify({ deleted: name }), "application/json; charset=utf-8");
    }
    if (url.pathname === "/api/sites" && req.method === "POST") {
      const type = req.headers["content-type"] || "";
      if (!type.startsWith("application/zip")) return send(res, 415, "Kirim file ZIP (application/zip)");
      const name = url.searchParams.get("name");
      if (!safeSiteName(name)) return send(res, 400, "Nama website tidak valid");
      const archive = await readBody(req, MAX_UPLOAD);
      const entries = zipEntries(archive);
      const prefix = entries.every(entry => entry.name.startsWith(entries[0].name.split("/")[0] + "/")) ? entries[0].name.split("/")[0] + "/" : "";
      const files = entries.map(entry => ({ ...entry, name: prefix ? entry.name.slice(prefix.length) : entry.name })).filter(entry => entry.name);
      if (!files.some(entry => entry.name.toLowerCase() === "index.html")) return send(res, 400, "ZIP harus berisi index.html di root (atau dalam satu folder)");
      const target = path.join(sitesDir, name);
      await fs.promises.rm(target, { recursive: true, force: true });
      for (const entry of files) {
        const dest = path.resolve(target, entry.name);
        if (!dest.startsWith(target + path.sep)) throw new Error("Path ZIP tidak aman");
        await fs.promises.mkdir(path.dirname(dest), { recursive: true });
        await fs.promises.writeFile(dest, entry.data, { flag: "wx" });
      }
      return send(res, 201, JSON.stringify({ url: `/sites/${name}/` }), "application/json; charset=utf-8");
    }
    if (url.pathname.startsWith("/sites/") && req.method === "GET") {
      const parts = url.pathname.slice(7).split("/").filter(Boolean).map(decodeURIComponent);
      const name = parts.shift();
      if (!safeSiteName(name) || parts.some(part => part === "." || part === ".." || part.startsWith("."))) return send(res, 404, "Not found");
      const relative = parts.length ? parts.join(path.sep) : "index.html";
      const file = path.resolve(sitesDir, name, relative);
      const root = path.resolve(sitesDir, name) + path.sep;
      if (!file.startsWith(root)) return send(res, 404, "Not found");
      return fs.promises.readFile(file).then(data => send(res, 200, data, mimeType(file), { "Content-Security-Policy": "sandbox allow-scripts; default-src 'self' data:; object-src 'none'; frame-ancestors 'none'", "Referrer-Policy": "no-referrer" })).catch(() => send(res, 404, "Not found"));
    }
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return fs.readFile(indexFile, (err, data) => err ? send(res, 500, "Dashboard file not found") : send(res, 200, data, "text/html; charset=utf-8"));
    }
    return send(res, 404, "Not found");
  } catch (error) {
    if (!res.headersSent) send(res, error.message === "Request too large" ? 413 : 400, error.message || "Bad request");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Android Mini VPS running at http://${HOST}:${PORT}`);
  console.log(`Open from this device: http://127.0.0.1:${PORT}`);
  console.log("For another device on the same Wi-Fi, use this phone's LAN IP.");
});

process.on("SIGINT", () => server.close(() => process.exit(0)));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
