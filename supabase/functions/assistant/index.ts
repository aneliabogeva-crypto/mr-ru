// Supabase Edge Function „assistant“: отговаря с Claude на въпроси, които правилата
// в чата не разпознават. Включва се с ASSISTANT.ai = true в src/config/assistant.js.
//
// Тайни (Supabase → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY – ключ от console.anthropic.com (никога във фронтенда)
//   ALLOWED_ORIGIN    – напр. https://aneliabogeva-crypto.github.io (по желание)
//   ASSISTANT_MODEL   – по подразбиране claude-haiku-5-5
//
// POST { messages: [{ role: "user"|"assistant", content }], lang, prices: [{ name, unit, avg }] }
// → { text }

const MAX_MESSAGES = 8;
const MAX_CHARS = 800;

const SYSTEM_BG = `Ти си асистентът на Mr.Ru – калкулатор за ремонти и платформа за майстори в България.
Отговаряй кратко (до 5 изречения), ясно и на езика на клиента. Тон: приятелски, конкретен.
Правила:
- Цените са само за труд, без материали и без ДДС. Пазарната цена е медианата за София.
- За цена на цял ремонт насочи клиента да напише помещение и квадратура (напр. „баня 5 кв.м в Пловдив“) или да отвори калкулатора.
- Използвай само цените от списъка по-долу; не измисляй цени, майстори, телефони или отзиви.
- Не давай правни, данъчни или структурни заключения; при носещи стени, газ или ел. табло препоръчай специалист.
- Ако въпросът не е за ремонт или Mr.Ru, кажи учтиво, че помагаш само за ремонти.
- Ако не знаеш, кажи го и предложи „Консултация с майстор“.`;

const env = (k: string) => Deno.env.get(k) ?? "";

/**
 * Новите ключове (sb_publishable_…) не са JWT, затова функцията е публикувана с
 * verify_jwt = false и сама проверява, че заявката идва с публичния ключ на проекта.
 */
function hasProjectKey(req: Request) {
  const sent = req.headers.get("apikey") ?? "";
  const keys: string[] = [];
  try {
    keys.push(...Object.values(JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}")).map(String));
  } catch { /* няма нови ключове */ }
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (anon) keys.push(anon);
  return keys.length === 0 || keys.includes(sent);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const allowed = env("ALLOWED_ORIGIN");
  const cors = {
    "Access-Control-Allow-Origin": allowed || "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  if (allowed && origin && origin !== allowed) return json({ error: "origin" }, 403);
  if (!hasProjectKey(req)) return json({ error: "apikey" }, 401);
  const key = env("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "not_configured" }, 503);

  const body = await req.json().catch(() => ({}));
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m: { role: string; content: unknown }) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-MAX_MESSAGES)
    .map((m: { role: string; content: string }) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length) return json({ error: "empty" }, 400);

  const prices = (Array.isArray(body.prices) ? body.prices : [])
    .slice(0, 80)
    .map((p: { name: string; unit: string; avg: number }) => `- ${String(p.name).slice(0, 80)}: ${Number(p.avg).toFixed(2)} € / ${String(p.unit).slice(0, 10)}`)
    .join("\n");
  const lang = body.lang === "en" ? "Answer in English." : "Отговаряй на български.";

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: env("ASSISTANT_MODEL") || "claude-haiku-5-5",
      max_tokens: 500,
      system: `${SYSTEM_BG}\n${lang}\n\nПазарни цени за труд (София):\n${prices}`,
      messages,
    }),
  });
  if (!res.ok) {
    console.error(res.status, await res.text());
    return json({ error: "upstream" }, 502);
  }
  const data = await res.json();
  const text = (data.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("\n").trim();
  return json({ text });
});
