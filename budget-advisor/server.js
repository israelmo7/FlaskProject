const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 8000;
const ROOT = __dirname;
const MAX_BODY = 20000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_CALLS = 20;
const hits = [];

function send(res, status, body, type) {
  res.writeHead(status, { "Content-Type": type || "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(body);
}

function limited() {
  const now = Date.now();
  while (hits.length && now - hits[0] > WINDOW_MS) hits.shift();
  if (hits.length >= MAX_CALLS) return true;
  hits.push(now);
  return false;
}

function cleanText(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function snapshotText(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return "לא נמסרו נתונים.";
  return JSON.stringify(snapshot).slice(0, 4000);
}

async function askModel(question, snapshot, history) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const messages = [
    {
      role: "system",
      content: "אתה יועץ תקציב באפליקציה אישית. ענה בעברית, בקצרה ובגובה העיניים. עסוק רק בחיסכון, יציאה ממינוס, סדר עדיפויות בהוצאות, קרן חירום ויעדים. אל תמליץ על השקעות, מניות, קריפטו או מוצר פיננסי מסוים. אל תמציא מספרים שלא מופיעים בנתונים. אם השאלה אינה על כסף או תקציב, אמור שאתה עונה רק על התקציב. הנתונים הם של המשתמש לחודש שנבחר. סיים במשפט שזה אינו ייעוץ מוסמך."
    },
    { role: "system", content: "נתוני התקציב: " + snapshotText(snapshot) }
  ];
  for (const item of Array.isArray(history) ? history.slice(-6) : []) {
    const text = cleanText(item && item.text, 500);
    if (!text) continue;
    messages.push({ role: item.role === "bot" ? "assistant" : "user", content: text });
  }
  messages.push({ role: "user", content: question });

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "gpt-4o-mini", temperature: 0.3, max_tokens: 450, messages })
  });
  if (!response.ok) return null;
  const data = await response.json();
  const reply = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  return typeof reply === "string" ? reply.trim().slice(0, 2000) : null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/advisor" && req.method === "GET") {
    send(res, 200, JSON.stringify({ live: Boolean(process.env.OPENAI_API_KEY) }));
    return;
  }
  if (url.pathname === "/api/advisor" && req.method === "POST") {
    if (limited()) {
      send(res, 429, JSON.stringify({ error: "יותר מדי שאלות. נסו שוב בעוד כמה דקות." }));
      return;
    }
    let raw = "";
    req.on("data", chunk => {
      raw += chunk;
      if (raw.length > MAX_BODY) req.destroy();
    });
    req.on("end", async () => {
      let body = null;
      try { body = JSON.parse(raw); } catch (e) { body = null; }
      const question = cleanText(body && body.question, 400);
      if (!question) {
        send(res, 400, JSON.stringify({ error: "חסרה שאלה." }));
        return;
      }
      try {
        const reply = await askModel(question, body && body.snapshot, body && body.history);
        if (!reply) {
          send(res, 503, JSON.stringify({ error: "היועץ אינו זמין כרגע." }));
          return;
        }
        send(res, 200, JSON.stringify({ reply }));
      } catch (e) {
        send(res, 503, JSON.stringify({ error: "היועץ אינו זמין כרגע." }));
      }
    });
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    send(res, 405, "Method not allowed", "text/plain; charset=utf-8");
    return;
  }
  const file = url.pathname === "/" ? "/index.html" : url.pathname;
  const safe = path.normalize(file).replace(/^(\.\.[/\\])+/, "");
  const full = path.join(ROOT, safe);
  if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    send(res, 404, "Not found", "text/plain; charset=utf-8");
    return;
  }
  const ext = path.extname(full);
  const type = ext === ".html" ? "text/html; charset=utf-8" : ext === ".js" ? "text/javascript; charset=utf-8" : "application/octet-stream";
  send(res, 200, fs.readFileSync(full), type);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("smart-budget listening on " + PORT);
});
