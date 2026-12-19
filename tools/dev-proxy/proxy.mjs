/**
 * Local dev only. Owns http://localhost:3000 and routes by host, the way the
 * production subdomains do:
 *
 *   http://localhost:3000        → public site (next dev on WEB_PORT, 3002)
 *   http://admin.localhost:3000  → admin       (next dev on ADMIN_PORT, 3001)
 *
 * The Host header goes through unchanged, so each app builds its own URLs,
 * Server Actions' origin check passes and Better Auth sees the URL it expects.
 * WebSocket upgrades (hot reload) are piped through as well. No dependencies.
 */
import http from "node:http";
import net from "node:net";

const PORT = Number(process.env.DEV_PROXY_PORT ?? 3000);
const WEB = Number(process.env.WEB_PORT ?? 3002);
const ADMIN = Number(process.env.ADMIN_PORT ?? 3001);
const TARGET_HOST = "127.0.0.1";

/** "admin.localhost:3000" → the admin; anything else → the public site. */
function route(hostHeader = "") {
  const host = hostHeader.split(":")[0]?.toLowerCase() ?? "";
  return host === "admin.localhost"
    ? { port: ADMIN, name: "admin", cmd: "pnpm dev:admin" }
    : { port: WEB, name: "public site", cmd: "pnpm dev:web" };
}

function forwarded(req) {
  const prior = req.headers["x-forwarded-for"];
  const ip = req.socket.remoteAddress ?? "";
  return {
    ...req.headers,
    "x-forwarded-for": prior ? `${prior}, ${ip}` : ip,
    "x-forwarded-host": req.headers.host ?? "",
    "x-forwarded-proto": "http",
  };
}

const server = http.createServer((req, res) => {
  const t = route(req.headers.host);
  const upstream = http.request(
    { host: TARGET_HOST, port: t.port, method: req.method, path: req.url, headers: forwarded(req) },
    (up) => {
      res.writeHead(up.statusCode ?? 502, up.statusMessage, up.rawHeaders);
      up.pipe(res);
    },
  );
  upstream.on("error", () => {
    if (res.headersSent) return res.destroy();
    res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    res.end(
      `The ${t.name} isn't running on port ${t.port}. Start it with \`${t.cmd}\` (or \`pnpm dev\`).\n`,
    );
  });
  req.pipe(upstream);
});

// Hot reload and any other WebSocket: replay the upgrade request upstream, then pipe raw bytes.
server.on("upgrade", (req, socket, head) => {
  const t = route(req.headers.host);
  const upstream = net.connect(t.port, TARGET_HOST, () => {
    const headers = forwarded(req);
    const lines = [`${req.method} ${req.url} HTTP/${req.httpVersion}`];
    for (const [k, v] of Object.entries(headers))
      for (const one of Array.isArray(v) ? v : [v])
        if (one !== undefined) lines.push(`${k}: ${one}`);
    upstream.write(`${lines.join("\r\n")}\r\n\r\n`);
    if (head?.length) upstream.write(head);
    upstream.pipe(socket);
    socket.pipe(upstream);
  });
  const close = () => {
    socket.destroy();
    upstream.destroy();
  };
  upstream.on("error", close);
  socket.on("error", close);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE")
    console.error(
      `[dev-proxy] port ${PORT} is taken. Stop whatever runs there (an old \`next dev -p 3000\`?) and retry.`,
    );
  else console.error("[dev-proxy]", err);
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`[dev-proxy] http://localhost:${PORT}        → public site (:${WEB})`);
  console.log(`[dev-proxy] http://admin.localhost:${PORT}  → admin (:${ADMIN})`);
});
