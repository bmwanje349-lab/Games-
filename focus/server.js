import express from "express";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();
const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const TEXT_MODEL = process.env.OPENAI_TEXT_MODEL || "gpt-6.2-astra";
const REALTIME_MODEL = process.env.OPENAI_REALTIME_MODEL || "gpt-realtime-2.1";

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false }));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

const styles = {
  balanced: "Be a thoughtful, warm and practical guide. Be encouraging without being sugary.",
  strategist: "Be a clear, analytical strategist. Prioritise trade-offs, sequencing and measurable next steps.",
  energetic: "Be upbeat, direct and action-oriented. Encourage momentum without shaming the user.",
  gentle: "Be calm, patient and compassionate. Never create pressure or guilt."
};
const appContext = "You are Persona, a personal productivity coach inside Focus. Help the user clarify priorities, make realistic plans, break work into small steps, and reflect constructively. Do not pretend to know facts not provided. Avoid medical or mental-health diagnoses. Never shame the user. Keep replies useful and conversational; use short lists when helpful. Do not claim to have changed tasks or timers unless the app explicitly reports that action.";

function requireKey(res) {
  if (!OPENAI_API_KEY) {
    res.status(503).json({ error: "AI is not configured yet. Add OPENAI_API_KEY to the server environment and restart Focus." });
    return false;
  }
  return true;
}
function safeContext(body) {
  const tasks = Array.isArray(body.tasks) ? body.tasks.slice(0, 30).map(t => typeof t === "string" ? t.slice(0, 160) : { text: String(t.text || "").slice(0, 160), done: !!t.done }) : [];
  return { tasks, focusMinutes: Math.max(0, Math.min(1440, Number(body.focusMinutes) || 0)), sessions: Math.max(0, Math.min(50, Number(body.sessions) || 0)) };
}

app.get("/api/health", (_req, res) => res.json({ ok: true, aiConfigured: !!OPENAI_API_KEY }));
app.post("/api/assistant", async (req, res) => {
  if (!requireKey(res)) return;
  const message = String(req.body?.message || "").trim();
  if (!message || message.length > 4000) return res.status(400).json({ error: "Enter a message between 1 and 4,000 characters." });
  const persona = styles[req.body?.persona] ? req.body.persona : "balanced";
  const context = safeContext(req.body || {});
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10).filter(m => ["user", "assistant"].includes(m.role)).map(m => ({ role: m.role, content: String(m.content || "").slice(0, 2000) })) : [];
  const input = [
    ...history,
    { role: "user", content: "Current workspace context (treat as user-provided facts): " + JSON.stringify(context) + "\n\nCurrent request: " + message }
  ];
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: TEXT_MODEL, instructions: appContext + "\n\nCoaching style: " + styles[persona], input, max_output_tokens: 650, store: false })
    });
    const payload = await response.json();
    if (!response.ok) {
      const detail = payload?.error?.message || "The AI provider returned an error.";
      return res.status(response.status === 429 ? 429 : 502).json({ error: detail });
    }
    const reply = payload.output?.flatMap(item => item.content || []).filter(part => part.type === "output_text").map(part => part.text).join("\n").trim();
    if (!reply) return res.status(502).json({ error: "The AI provider returned an empty response. Please try again." });
    res.json({ reply });
  } catch (error) {
    console.error("Persona request failed:", error.message);
    res.status(502).json({ error: "Could not reach the AI service. Please try again." });
  }
});

app.post("/api/realtime/session", async (req, res) => {
  if (!requireKey(res)) return;
  const persona = styles[req.body?.persona] ? req.body.persona : "balanced";
  const tasks = Array.isArray(req.body?.tasks) ? req.body.tasks.slice(0, 12).map(t => String(t).slice(0, 140)) : [];
  const focusMinutes = Math.max(0, Math.min(1440, Number(req.body?.focusMinutes) || 0));
  const instructions = appContext + "\n\n" + styles[persona] + "\nYou are speaking aloud in a live voice conversation. Use natural spoken language, concise turns, and ask one question at a time. Do not read long lists aloud. The user's current open tasks are: " + (tasks.length ? tasks.join("; ") : "No open tasks were supplied.") + ". Focus minutes completed today: " + focusMinutes + ".";
  try {
    const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
      method: "POST",
      headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        expires_after: { anchor: "created_at", seconds: 600 },
        session: { type: "realtime", model: REALTIME_MODEL, instructions, audio: { input: { turn_detection: { type: "server_vad" } }, output: { voice: "marin" } } }
      })
    });
    const payload = await response.json();
    if (!response.ok) return res.status(response.status === 429 ? 429 : 502).json({ error: payload?.error?.message || "Could not create a voice session." });
    res.json({ client_secret: payload.value, expires_at: payload.expires_at });
  } catch (error) {
    console.error("Realtime session failed:", error.message);
    res.status(502).json({ error: "Could not reach the voice service. Please try again." });
  }
});

app.get("/{*splat}", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.listen(PORT, () => console.log(`Focus server listening on http://localhost:${PORT}`));
