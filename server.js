const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const startedAt = Date.now();
const indexFile = path.join(__dirname, "public", "index.html");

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

function stats() {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const storage = getStorage();
  return {
    hostname: os.hostname(),
    platform: `${os.platform()} ${os.arch()}`,
    node: process.version,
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

const server = http.createServer((req, res) => {
  if (req.url === "/api/stats") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify(stats()));
    return;
  }

  if (req.url === "/" || req.url === "/index.html") {
    fs.readFile(indexFile, (err, data) => {
      if (err) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Dashboard file not found. Pastikan folder public/index.html tersedia.");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(data);
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

server.listen(PORT, HOST, () => {
  console.log(`Android Mini VPS running at http://${HOST}:${PORT}`);
  console.log(`Open from this device: http://127.0.0.1:${PORT}`);
  console.log("For another device on the same Wi-Fi, use this phone's LAN IP.");
});

process.on("SIGINT", () => server.close(() => process.exit(0)));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
