import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import worker from "./src/index.js";

// Prévia somente de leitura. Usa o SQLite local quando ele existe.
const dbPath = process.env.SIG2000_DB_PATH || fileURLToPath(new URL("../instance/sig2000-knowledge.sqlite3", import.meta.url));
const apiBase = (process.env.SIG2000_API_BASE || "").replace(/\/+$/, "");
const varsPath = fileURLToPath(new URL("./.dev.vars", import.meta.url));
const devVars = existsSync(varsPath) ? readFileSync(varsPath, "utf8") : "";
const adminToken = process.env.ADMIN_TOKEN || devVars.match(/^ADMIN_TOKEN\s*=\s*(.*)$/m)?.[1]?.trim().replace(/^(?:"([\s\S]*)"|'([\s\S]*)')$/, (_, d, s) => d ?? s) || "";
let sqlite;
if (!apiBase && existsSync(dbPath)) {
  const { DatabaseSync } = await import("node:sqlite");
  sqlite = new DatabaseSync(dbPath, { readOnly: true });
}
const DB = {
  prepare(sql) {
    return {
      async all() {
        const contents = sql.includes("knowledge_contents");
        const modules = sql.includes("knowledge_modules");
        if (!contents && !modules) throw new Error("Consulta indisponível na prévia.");
        if (apiBase) {
          const response = await fetch(apiBase + (contents ? "/api/contents" : "/api/modules"));
          if (!response.ok) throw new Error("A API de origem não respondeu.");
          const data = await response.json();
          return { results: contents ? data.contents.map(d => ({ content_json: JSON.stringify(d) })) : data.modules };
        }
        return { results: sqlite ? sqlite.prepare(sql).all() : [] };
      },
    };
  },
};
const port = Number(process.env.SIG2000_PREVIEW_PORT || 8788);
const base = "http://127.0.0.1:" + port;
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, base);
    if (url.pathname === "/api/admin/verify" && req.method === "POST") {
      const supplied = req.headers.authorization || "";
      const valid = Boolean(adminToken) && supplied === `Bearer ${adminToken}`;
      res.writeHead(valid ? 200 : 401, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Access-Control-Allow-Origin": req.headers.origin === "null" ? "null" : base });
      res.end(JSON.stringify(valid ? { ok: true } : { error: "Senha administrativa incorreta." }));
      return;
    }
    if (req.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      res.writeHead(204, { "Access-Control-Allow-Origin": req.headers.origin === "null" ? "null" : base, "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "600", Vary: "Origin" }).end();
      return;
    }
    if (!(url.pathname === "/mcp" || url.pathname.startsWith("/api/knowledge/"))) {
      res.writeHead(404).end();
      return;
    }
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks);
    const request = new Request(url, {
      method: req.method, headers: req.headers,
      ...(body.length ? { body } : {}),
    });
    const response = await worker.fetch(request, { DB });
    const headers = Object.fromEntries(response.headers);
    if (req.headers.origin === "null") headers["Access-Control-Allow-Origin"] = "null";
    res.writeHead(response.status, headers);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(500).end("Não foi possível consultar a prévia.");
  }
}).listen(port, "127.0.0.1", () => {
  console.log("Prévia da base em " + base);
  console.log("Fonte adicional: " + (apiBase ? "API configurada" : sqlite ? "SQLite local" : "nenhuma, apenas tutoriais originais"));
});
