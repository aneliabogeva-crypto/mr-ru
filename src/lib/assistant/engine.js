// Асистентът в чата: разбира свободен текст и отговаря сам, без човек.
//   • смята ремонт на помещение („баня 5 кв.м в Пловдив, стари плочки“);
//   • казва цена на услуга („колко струва шпакловка“);
//   • намира майстори в града („майстор във Варна“);
//   • отговаря на често задавани въпроси (src/data/faq.js);
//   • когато не му стигат данни, пита (размер, помещение, град) с бутони за бърз отговор.
// Състоянието на разговора (какво чака) се подава отвън и се връща обновено.
import { FAQ } from "../../data/faq.js";
import { SERVICES } from "../../data/catalog.js";
import { CITIES, normalizeCity } from "../cities.js";
import { estimate } from "../market.js";
import { FLOW_DEFAULTS, flowGeometry, matchContractors, selectedQty, suggestServices } from "../flow/roomFlow.js";

export const norm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[^\p{L}\p{N}²,. ]/gu, " ").replace(/\s+/g, " ").trim();
const stems = (s) => norm(s).split(" ").filter((w) => w.length >= 5).map((w) => w.slice(0, 5));

// ─── Разпознаване ───────────────────────────────────────────────────────────
const ROOM_WORDS = {
  bath: /бан[яиите]|тоалет|санитар|\bwc\b|душ|bath|toilet/,
  kitchen: /кухн|kitchen/,
  bedroom: /спалн|детска|детската|bedroom|kids room/,
  living: /(^|[\s,.])хол|дневн|living/,
  hall: /коридор|антре|входн|\bhall/,
};

export function parseRoom(t) {
  for (const [id, re] of Object.entries(ROOM_WORDS)) if (re.test(t)) return id;
  return null;
}

/** „5 кв.м“, „12м2“, „14 квадрата“, „4 на 3“, „4x3,5“ → { area } или { l, w }. */
export function parseSize(t) {
  const lw = /(\d+(?:[.,]\d+)?)\s*(?:м\s*)?(?:на|x|х|×|\*)\s*(\d+(?:[.,]\d+)?)/.exec(t);
  if (lw) {
    const l = Number(lw[1].replace(",", "."));
    const w = Number(lw[2].replace(",", "."));
    if (l >= 0.8 && l <= 15 && w >= 0.8 && w <= 15) return { l, w };
  }
  const a = /(\d+(?:[.,]\d+)?)\s*(?:кв\.?\s*м|кв(?!\p{L})|м2|м²|m2|m²|квадрат|sq ?m|square)/u.exec(t);
  if (a) {
    const area = Number(a[1].replace(",", "."));
    if (area >= 1 && area <= 150) return { area };
  }
  return null;
}

/** Число само по себе си (отговор на „Колко квадрата е?“). */
export function parseBareNumber(t) {
  const m = /^\s*(?:около|към|about|~)?\s*(\d+(?:[.,]\d+)?)\s*(?:кв\.?\s*м|кв|м2|м²|m2|квадрата?)?\s*$/.exec(t);
  if (!m) return null;
  const area = Number(m[1].replace(",", "."));
  return area >= 1 && area <= 150 ? { area } : null;
}

const cityStem = (c) => {
  const n = c.toLowerCase();
  return n.length >= 6 ? n.slice(0, n.length - 1) : n;
};

export function parseCity(t) {
  // по-дългите имена първо („Стара Загора“ преди „Загора“)
  const list = [...CITIES].sort((a, b) => b.length - a.length);
  for (const c of list) if (t.includes(cityStem(c))) return c;
  if (/\bsofia\b/.test(t)) return "София";
  if (/plovdiv/.test(t)) return "Пловдив";
  if (/varna/.test(t)) return "Варна";
  if (/burgas/.test(t)) return "Бургас";
  return null;
}

/** Сегашно състояние, ако е споменато. */
export function parseState(t, room) {
  const s = {};
  if (/тапет|wallpaper/.test(t)) s.wallsNow = "wallpaper";
  else if (/лющ|олющ|peel/.test(t)) s.wallsNow = "peeling";
  else if (/напук|пукнат|crack/.test(t)) s.wallsNow = "cracked";
  else if (/гол бетон|тухл|нова сграда|ново строителство|акт 14|акт 15|bare|new build/.test(t)) {
    s.wallsNow = "bare";
    s.ceilingNow = "bare";
    s.floorNow = "screed";
  }
  if (/ламинат|laminate/.test(t)) s.floorNow = "laminate";
  if (/паркет|parquet/.test(t)) s.floorNow = "parquet";
  if (/мокет|carpet/.test(t)) s.floorNow = "carpet";
  if (/балатум|линолеум|linoleum/.test(t)) s.floorNow = "linoleum";
  if (/цикл|sanding/.test(t)) {
    s.floorNow = "parquet";
    s.floorNew = "sand";
  }
  if (/плочк|фаянс|теракот|tile/.test(t)) {
    if (room === "bath") {
      s.wallsNow = s.wallsNow || "tiles";
      s.floorNow = s.floorNow || "tiles";
    } else if (!s.floorNow) s.floorNow = "tiles";
  }
  return s;
}

const PRICE_WORDS = /цен|колко|струва|струват|price|cost|how much|€|евро|лева/;
const MASTER_WORDS = /майстор|фирм|бригад|изпълнител|работниц|contractor|builder|handyman/;
const ESTIMATE_WORDS = /ремонт|освежав|обновя|renovat|refurb|remodel/;
const GREET = /^(здра|здрасти|здрасе|добър ден|добро утро|добър вечер|хей|hello|hi\b|hey)/;
const THANKS = /благодар|мерси|thanks|thank you/;
const HUMAN = /човек|оператор|служител|екип|жив |живия|admin|human|person|support|поддръжк/;

export function matchService(t, lang) {
  const words = stems(t);
  let best = null;
  let hits = 0;
  for (const svc of SERVICES) {
    const h = stems(svc.name[lang] || svc.name.bg).filter((w) => words.includes(w)).length;
    if (h > hits) {
      hits = h;
      best = svc;
    }
  }
  return best;
}

export function matchFaq(t) {
  let best = null;
  let score = 0;
  for (const f of FAQ) {
    // Ключът трябва да е в началото на дума („ред“ не бива да съвпада с „предлагате“).
    const s = f.keys.reduce((acc, k) => acc + ((" " + t).includes(" " + k) ? k.length : 0), 0);
    if (s > score) {
      score = s;
      best = f;
    }
  }
  return score >= 3 ? best : null;
}

// ─── Сметка ─────────────────────────────────────────────────────────────────
/** Настройки за калкулатора от разпознатите данни. */
export function buildCfg(room, size, state) {
  const base = FLOW_DEFAULTS[room];
  const cfg = { ...base, ...state, overrides: {} };
  if (size?.area) Object.assign(cfg, { dimMode: "area", area: size.area });
  if (size?.l) Object.assign(cfg, { dimMode: "lw", l: size.l, w: size.w, area: Math.round(size.l * size.w * 10) / 10 });
  if (room !== "bath" && cfg.wallsNow === "tiles") cfg.wallsNow = "oldPaint";
  return cfg;
}

export function roomEstimate(room, cfg, market) {
  const list = suggestServices(room, cfg);
  const qty = selectedQty(list);
  const est = estimate(qty, market);
  const lines = Object.entries(qty)
    .map(([sid, q]) => ({ sid, qty: q, sum: q * (market[sid]?.avg || 0) }))
    .sort((a, b) => b.sum - a.sum);
  return { est, lines, qty, geo: flowGeometry(cfg) };
}

// ─── Главна функция ─────────────────────────────────────────────────────────
/**
 * Отговор на съобщение.
 * ctx: { lang, market, contractors, city (от профила на клиента), pending }.
 * Връща { reply, pending }, където reply е:
 *   { kind: "text", key, vars, chips?, action? }
 *   { kind: "faq", faq, chips? }
 *   { kind: "estimate", room, cfg, city, result }
 *   { kind: "price", service }
 *   { kind: "masters", city, rows, total }
 *   { kind: "fallback" }   – асистентът не е сигурен (тук може да се включи AI)
 */
export function respond(text, ctx) {
  const t = norm(text);
  const { lang, market, contractors = [] } = ctx;
  const pending = ctx.pending || null;
  const city = parseCity(t);
  const room = parseRoom(t);
  const size = parseSize(t) || (pending?.need === "size" ? parseBareNumber(t) : null);
  const state = parseState(t, room || pending?.room);
  const knownCity = city || ctx.city || pending?.city || "";

  // Отговор на зададен въпрос: размер, помещение или град.
  if (pending?.intent === "estimate" && (room || size || Object.keys(state).length)) {
    const r = room || pending.room;
    const s = size || pending.size;
    const st = { ...pending.state, ...state };
    if (r && s) return estimateReply(r, s, st, knownCity, market);
    if (r || s) return askMissing(r, s, st, knownCity);
  }
  if (pending?.intent === "masters" && city) return mastersReply(city, contractors, market);
  // След сметка: град → майстори; нов размер или състояние → нова сметка.
  if (pending?.intent === "after-estimate" && !room) {
    if (city && !size && !Object.keys(state).length) return mastersReply(city, contractors, market);
    if (size || Object.keys(state).length) {
      return estimateReply(pending.room, size || pending.size, { ...pending.state, ...state }, knownCity, market);
    }
  }

  if (!t) return { reply: { kind: "fallback" }, pending: null };
  if (THANKS.test(t) && t.length < 40) return { reply: { kind: "text", key: "bot.thanks", chips: START_CHIPS }, pending: null };
  if (GREET.test(t) && t.length < 25) return { reply: { kind: "text", key: "bot.hello", chips: START_CHIPS }, pending: null };
  if (HUMAN.test(t)) return { reply: { kind: "text", key: "bot.human", action: "consult" }, pending: null };

  // Майстори в град.
  if (MASTER_WORDS.test(t) && !room && (city || /намер|търс|има ли|препоръч|find|recommend|near/.test(t))) {
    if (city || ctx.city) return mastersReply(city || ctx.city, contractors, market);
    return { reply: { kind: "text", key: "bot.askCityMasters", chips: CITY_CHIPS }, pending: { intent: "masters" } };
  }

  // Въпрос за срок, ред, гаранция и т.н. с име на помещение („колко време отнема баня“) → ЧЗВ.
  if (/време|срок|колко дни|седмиц|продължи|how long|гаранц|хидроизол|разрешен|warrant|permit/.test(t)) {
    const f = matchFaq(t);
    if (f) return { reply: { kind: "faq", faq: f, chips: START_CHIPS }, pending: null };
  }

  // Ремонт на помещение.
  if (room && (size || ESTIMATE_WORDS.test(t) || PRICE_WORDS.test(t) || Object.keys(state).length)) {
    if (size) return estimateReply(room, size, state, knownCity, market);
    return askMissing(room, null, state, knownCity);
  }
  if (size && ESTIMATE_WORDS.test(t)) return askMissing(null, size, state, knownCity);

  // Цена на услуга.
  if (PRICE_WORDS.test(t)) {
    const service = matchService(t, lang);
    if (service) return { reply: { kind: "price", service, chips: ["chip.estimate", "chip.servicePrice"] }, pending: null };
  }

  const faq = matchFaq(t);
  if (faq) return { reply: { kind: "faq", faq, chips: START_CHIPS }, pending: null };

  // Само име на помещение („спалня“) → питаме за квадратурата; по-дълъг въпрос
  // („какъв цвят за детската стая“) отива към свободния отговор.
  if (room && t.split(" ").length <= 3) return askMissing(room, null, state, knownCity);
  if (ESTIMATE_WORDS.test(t) || (PRICE_WORDS.test(t) && t.split(" ").length <= 6)) return askMissing(null, null, state, knownCity);
  return { reply: { kind: "fallback" }, pending: null };
}

export const START_CHIPS = ["chip.estimate", "chip.servicePrice", "chip.masters", "chip.duration"];
export const ROOM_CHIPS = ["room:bath", "room:kitchen", "room:bedroom", "room:living", "room:hall"];
export const SIZE_CHIPS = ["size:5", "size:10", "size:15", "size:20"];
export const CITY_CHIPS = ["city:София", "city:Пловдив", "city:Варна", "city:Бургас"];

function askMissing(room, size, state, city) {
  const pending = { intent: "estimate", room, size, state, city };
  if (!room) return { reply: { kind: "text", key: "bot.askRoom", chips: ROOM_CHIPS }, pending };
  return { reply: { kind: "text", key: "bot.askSize", vars: { room }, chips: SIZE_CHIPS }, pending: { ...pending, need: "size" } };
}

function estimateReply(room, size, state, city, market) {
  const cfg = buildCfg(room, size, state);
  const result = roomEstimate(room, cfg, market);
  return { reply: { kind: "estimate", room, cfg, city, result, state }, pending: { intent: "after-estimate", room, city, size, state } };
}

function mastersReply(city, contractors, market) {
  // Стандартна спалня като обща мярка, за да се подредят по цена.
  const qty = roomEstimate("bedroom", FLOW_DEFAULTS.bedroom, market).qty;
  const m = matchContractors(contractors, city, qty, "rating");
  const rows = [...m.full, ...m.partial].slice(0, 3);
  return { reply: { kind: "masters", city, rows, total: m.localCount }, pending: null };
}

export const sameCityName = (a, b) => normalizeCity(a) === normalizeCity(b);
