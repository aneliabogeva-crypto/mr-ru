// Supabase Edge Function „photo-design“: клиентът снима помещението, Claude разпознава
// стаята и състоянието ѝ и предлага дизайн. Цената се смята в приложението със същия
// модел като калкулатора (src/lib/flow/roomFlow.js), а не тук.
//
// Тайни (Supabase → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY – ключ от console.anthropic.com (никога във фронтенда)
//   ALLOWED_ORIGIN    – напр. https://aneliabogeva-crypto.github.io (по желание)
//   PHOTO_MODEL       – по подразбиране claude-sonnet-5-5
//
// POST { images: ["data:image/jpeg;base64,…"] (1–3), room?, style?, note?, lang }
// → { analysis }  (вж. TOOL.input_schema)
// Снимките не се пазят: отиват само към Claude за анализа.

const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 1_600_000; // след смаляване в браузъра са ~150–400 KB

const ENUMS = {
  room: ["bath", "kitchen", "bedroom", "living", "hall"],
  ceilingNow: ["good", "oldPaint", "peeling", "cracked", "bare"],
  wallsNow: ["good", "oldPaint", "peeling", "wallpaper", "cracked", "bare", "tiles"],
  floorNow: ["laminate", "parquet", "tiles", "carpet", "linoleum", "screed"],
  floorNew: ["laminate", "tiles", "sand", "keep"],
  wallsNew: ["paint", "tiles"],
  kind: ["window", "door", "balcony"],
  extras: ["el2", "el3", "el4", "el7", "j1", "j4", "v1", "p10", "t2", "a3", "a4"],
};

const TOOL = {
  name: "room_report",
  description: "Report what is visible in the room photos, what needs renovating and a design proposal.",
  input_schema: {
    type: "object",
    properties: {
      room: { type: "string", enum: ENUMS.room, description: "Room type" },
      confidence: { type: "number", description: "0–1, how sure you are about the room type and condition" },
      area_m2: { type: "number", description: "Rough floor area estimate in m² from visible furniture and tiles; null if impossible" },
      height_m: { type: "number", description: "Rough ceiling height in m (typical 2.5–2.7)" },
      openings: {
        type: "array",
        description: "Visible windows and doors with rough sizes in cm",
        items: {
          type: "object",
          properties: { kind: { type: "string", enum: ENUMS.kind }, w_cm: { type: "number" }, h_cm: { type: "number" }, n: { type: "integer" } },
          required: ["kind", "w_cm", "h_cm", "n"],
        },
      },
      ceilingNow: { type: "string", enum: ENUMS.ceilingNow },
      wallsNow: { type: "string", enum: ENUMS.wallsNow },
      floorNow: { type: "string", enum: ENUMS.floorNow },
      floorNew: { type: "string", enum: ENUMS.floorNew, description: "Recommended new floor" },
      wallsNew: { type: "string", enum: ENUMS.wallsNew, description: "Only for bathrooms: tiles or paint" },
      extras: { type: "array", items: { type: "string", enum: ENUMS.extras }, description: "Extra jobs clearly needed from the photo: el2 new socket, el3 replace sockets, el4 light, el7 bath fan, j1 interior door, j4 window sill, v1 plumbing point, p10 bath suspended ceiling, t2 kitchen backsplash tiles, a3 decorative plaster, a4 wallpaper" },
      observations: { type: "array", items: { type: "string" }, description: "2–5 short facts you see (condition, materials)" },
      issues: { type: "array", items: { type: "string" }, description: "Problems needing a specialist (damp, mould, structural cracks, old wiring); empty if none" },
      design: {
        type: "object",
        properties: {
          style: { type: "string", description: "Style name, e.g. Japandi, Scandinavian, modern classic" },
          summary: { type: "string", description: "2–3 sentences: the proposed look and why it fits this room" },
          palette: { type: "array", items: { type: "object", properties: { name: { type: "string" }, hex: { type: "string" } }, required: ["name", "hex"] }, description: "3–5 colours" },
          materials: { type: "array", items: { type: "string" }, description: "3–5 concrete materials/finishes (floor, walls, tiles)" },
          tips: { type: "array", items: { type: "string" }, description: "2–4 practical tips (lighting, storage, layout)" },
        },
        required: ["style", "summary", "palette", "materials", "tips"],
      },
      not_a_room: { type: "boolean", description: "true if the photos do not show a room interior" },
    },
    required: ["room", "confidence", "ceilingNow", "wallsNow", "floorNow", "floorNew", "observations", "issues", "design", "not_a_room"],
  },
};

const SYSTEM = `You are a renovation estimator and interior designer for Mr.Ru, a Bulgarian renovation platform.
Look at the client's room photos and fill the room_report tool. Be realistic and conservative:
- Judge the condition only from what is visible. If unsure, choose the more common option (oldPaint, laminate).
- Size estimates are rough; base them on doors (≈90×200 cm), tiles, beds and furniture.
- Suggest a design that suits Bulgarian apartments and a mid-range budget; colours as hex.
- Never invent prices; the app calculates them.
- Write all free text in the requested language, short and plain.`;

const env = (k: string) => Deno.env.get(k) ?? "";
const clampNum = (x: unknown, lo: number, hi: number) => {
  const v = Number(x);
  return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null;
};
const pickEnum = (x: unknown, list: string[], fallback: string) => (list.includes(String(x)) ? String(x) : fallback);
const texts = (x: unknown, max = 5) => (Array.isArray(x) ? x.filter((s) => typeof s === "string").slice(0, max).map((s) => s.slice(0, 220)) : []);

/** Проверява и подрязва отговора, преди да стигне до браузъра. */
function clean(r: Record<string, any>, hintRoom?: string) {
  const room = pickEnum(r.room, ENUMS.room, hintRoom && ENUMS.room.includes(hintRoom) ? hintRoom : "bedroom");
  const d = r.design || {};
  return {
    room,
    confidence: clampNum(r.confidence, 0, 1) ?? 0.5,
    area_m2: clampNum(r.area_m2, 1, 150),
    height_m: clampNum(r.height_m, 2, 4.5),
    openings: (Array.isArray(r.openings) ? r.openings : []).filter((o: any) => ENUMS.kind.includes(o?.kind)).slice(0, 6).map((o: any) => ({
      kind: pickEnum(o.kind, ENUMS.kind, "window"),
      w: clampNum(o.w_cm, 30, 400) ?? 100,
      h: clampNum(o.h_cm, 30, 300) ?? 140,
      n: Math.round(clampNum(o.n, 1, 10) ?? 1),
    })),
    ceilingNow: pickEnum(r.ceilingNow, ENUMS.ceilingNow, "oldPaint"),
    wallsNow: pickEnum(r.wallsNow, ENUMS.wallsNow, "oldPaint"),
    floorNow: pickEnum(r.floorNow, ENUMS.floorNow, "laminate"),
    floorNew: pickEnum(r.floorNew, ENUMS.floorNew, room === "bath" ? "tiles" : "laminate"),
    wallsNew: room === "bath" ? pickEnum(r.wallsNew, ENUMS.wallsNew, "tiles") : "paint",
    extras: (Array.isArray(r.extras) ? r.extras : []).filter((x: string) => ENUMS.extras.includes(x)).slice(0, 6),
    observations: texts(r.observations),
    issues: texts(r.issues, 4),
    design: {
      style: String(d.style || "").slice(0, 60),
      summary: String(d.summary || "").slice(0, 600),
      palette: (Array.isArray(d.palette) ? d.palette : [])
        .filter((p: any) => /^#[0-9a-fA-F]{6}$/.test(p?.hex || ""))
        .slice(0, 5)
        .map((p: any) => ({ name: String(p.name || "").slice(0, 40), hex: p.hex })),
      materials: texts(d.materials),
      tips: texts(d.tips, 4),
    },
    not_a_room: !!r.not_a_room,
  };
}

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
  const images = (Array.isArray(body.images) ? body.images : []).slice(0, MAX_IMAGES);
  const blocks = [];
  for (const img of images) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(img));
    if (!m || m[2].length * 0.75 > MAX_IMAGE_BYTES) return json({ error: "bad_image" }, 400);
    blocks.push({ type: "image", source: { type: "base64", media_type: m[1], data: m[2] } });
  }
  if (!blocks.length) return json({ error: "no_image" }, 400);

  const lang = body.lang === "en" ? "English" : "Bulgarian";
  const hints = [
    body.room ? `The client says the room is: ${String(body.room).slice(0, 20)}.` : "",
    body.style ? `Preferred style: ${String(body.style).slice(0, 60)}.` : "",
    body.note ? `Client note: ${String(body.note).slice(0, 300)}` : "",
  ].filter(Boolean).join("\n");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model: env("PHOTO_MODEL") || "claude-sonnet-5-5",
      max_tokens: 3000,
      system: SYSTEM,
      tools: [TOOL],
      // Някои модели не позволяват задължителен инструмент; искаме го в инструкциите.
      tool_choice: { type: "auto" },
      messages: [{ role: "user", content: [...blocks, { type: "text", text: `Language for free text: ${lang}.\n${hints}\nCall the room_report tool once. Do not answer with plain text.` }] }],
    }),
  });
  if (!res.ok) {
    console.error(res.status, await res.text());
    return json({ error: "upstream" }, 502);
  }
  const data = await res.json();
  const call = (data.content || []).find((c: { type: string }) => c.type === "tool_use");
  let input = call?.input;
  if (!input) {
    // Резервно: JSON в текстовия отговор.
    const text = (data.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("\n");
    const m = /\{[\s\S]*\}/.exec(text);
    try {
      input = m ? JSON.parse(m[0]) : null;
    } catch {
      input = null;
    }
  }
  if (!input) return json({ error: "no_result" }, 502);
  return json({ analysis: clean(input, body.room) });
});
