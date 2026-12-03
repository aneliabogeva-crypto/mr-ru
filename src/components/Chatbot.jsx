import { useEffect, useRef, useState } from "react";
import Rating from "./Rating.jsx";
import { SERVICE_BY_ID } from "../data/catalog.js";
import { START_CHIPS, respond } from "../lib/assistant/engine.js";
import { askAi } from "../lib/api.js";
import { ASSISTANT } from "../config/assistant.js";
import { openConsult } from "../lib/consult.js";
import { openPhotoDesign } from "../views/client/photo/PhotoDesign.jsx";
import { viberChatLink } from "../lib/messaging.js";
import { usePersistentState } from "../lib/storage.js";
import { useI18n } from "../i18n/I18nProvider.jsx";

const POPULAR_SERVICES = ["p2", "a2", "t3", "t10", "el2", "d1"];
const MAX_HISTORY = 40;

/**
 * Асистентът Mr.Ru: смята ремонти, казва цени, намира майстори и отговаря
 * на въпроси сам. До човек (консултация) се стига само ако клиентът поиска
 * или асистентът не може да помогне.
 */
export default function Chatbot({ market, contractors = [], onGo }) {
  const { t, pick, unit, fmt, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = usePersistentState("chat.history", []);
  const [pending, setPending] = usePersistentState("chat.pending", null);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const body = useRef(null);
  const inputRef = useRef(null);
  const [chatCity, setChatCity] = usePersistentState("chat.city", "");
  const city = readCity() || chatCity;

  useEffect(() => {
    if (body.current) body.current.scrollTop = body.current.scrollHeight;
  }, [messages, open, thinking]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("mrru:open-chat", onOpen);
    return () => window.removeEventListener("mrru:open-chat", onOpen);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  const push = (...items) => setMessages((m) => [...m, ...items].slice(-MAX_HISTORY));

  const ask = async (text, shown = text) => {
    const q = String(text).trim();
    if (!q || thinking) return;
    setInput("");
    if (ASSISTANT.photo && /сним|фото|photo|picture|pic\b/i.test(q)) {
      return push({ who: "me", text: shown }, { who: "bot", kind: "text", key: "bot.photo", action: "photo" });
    }
    const { reply, pending: next } = respond(q, { lang, market, contractors, city, pending });
    setPending(next);
    if ((reply.kind === "estimate" || reply.kind === "masters") && reply.city) setChatCity(reply.city);
    if (reply.kind !== "fallback") return push({ who: "me", text: shown }, { who: "bot", ...reply });

    if (!ASSISTANT.ai) return push({ who: "me", text: shown }, { who: "bot", kind: "text", key: "bot.fallback", chips: START_CHIPS, action: "consult" });
    push({ who: "me", text: shown });
    setThinking(true);
    try {
      const history = [...messages, { who: "me", text: q }]
        .filter((m) => m.who === "me" || m.kind === "ai")
        .slice(-8)
        .map((m) => ({ role: m.who === "me" ? "user" : "assistant", content: m.text }));
      const prices = Object.entries(market)
        .filter(([sid]) => SERVICE_BY_ID[sid])
        .map(([sid, m]) => ({ name: pick(SERVICE_BY_ID[sid].name), unit: unit(SERVICE_BY_ID[sid].unit), avg: m.avg }));
      const textAi = await askAi({ messages: history, lang, prices });
      push({ who: "bot", kind: "ai", text: textAi, action: "consult-soft" });
    } catch (e) {
      console.error(e);
      push({ who: "bot", kind: "text", key: "bot.fallback", chips: START_CHIPS, action: "consult" });
    } finally {
      setThinking(false);
    }
  };

  /** Бутон за бърз отговор: „вид:стойност“ или ключ на текст. */
  const chip = (c) => {
    const [kind, value] = c.includes(":") ? c.split(":") : [c, ""];
    if (kind === "room") return { label: t(`rooms.${value}`), run: () => ask(t(`rooms.${value}`)) };
    if (kind === "size") return { label: `${value} м²`, run: () => ask(`${value} кв.м`, `${value} м²`) };
    if (kind === "city") return { label: value, run: () => ask(value) };
    if (kind === "service") {
      const name = pick(SERVICE_BY_ID[value].name);
      return { label: name, run: () => ask(`колко струва ${SERVICE_BY_ID[value].name.bg}`, name) };
    }
    if (c === "chip.photo") return { label: t(c), run: () => openPhotoDesign() };
    if (c === "chip.servicePrice") {
      return {
        label: t(c),
        run: () => push({ who: "me", text: t(c) }, { who: "bot", kind: "text", key: "bot.askService", chips: POPULAR_SERVICES.map((s) => `service:${s}`) }),
      };
    }
    return { label: t(c), run: () => ask(t(`${c}.q`), t(c)) };
  };

  const openRoom = (m) => {
    window.dispatchEvent(new CustomEvent("mrru:open-room", { detail: { room: m.room, cfg: m.cfg, city: m.city } }));
    onGo?.("client");
    if (window.matchMedia("(max-width: 900px)").matches) setOpen(false);
  };

  const startConsult = () => {
    setOpen(false);
    openConsult();
  };

  const reset = () => {
    setMessages([]);
    setPending(null);
  };

  const renderText = (m) => {
    if (m.kind === "faq") return pick(m.faq.a);
    if (m.kind === "ai") return m.text;
    const vars = { ...(m.vars || {}) };
    if (vars.room) vars.room = t(`rooms.${vars.room}`).toLowerCase();
    return t(m.key, vars);
  };

  return (
    <>
      <button
        type="button"
        className={"btn btn-p fab" + (open ? " is-open" : "")}
        aria-expanded={open}
        aria-label={open ? t("chat.close") : t("chat.open")}
        onClick={() => setOpen(!open)}
      >
        <svg className="fab-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          {open ? (
            <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          )}
        </svg>
        <span className="fab-label">{open ? t("chat.close") : t("chat.open")}</span>
      </button>
      {open && (
        <section className="card chat" aria-label={t("chat.title")}>
          <div className="chat-h">
            <span className="bot-ava" aria-hidden="true">Ру</span>
            <div className="min0">
              <strong>{t("chat.title")}</strong>
              <div className="small muted">{t("chat.subtitle")}</div>
            </div>
            {messages.length > 0 && <button type="button" className="btn-link small" onClick={reset}>{t("chat.reset")}</button>}
            <button type="button" className="btn btn-s chat-x" aria-label={t("chat.close")} onClick={() => setOpen(false)}>✕</button>
          </div>

          <div className="chat-b" ref={body} aria-live="polite">
            <div className="msg bot">{t("bot.welcome")}</div>
            {messages.length === 0 && <Chips list={ASSISTANT.photo ? ["chip.photo", ...START_CHIPS] : START_CHIPS} chip={chip} />}
            {messages.map((m, i) => (
              <div key={i} className={"msg-wrap " + m.who}>
                {m.who === "me" ? (
                  <div className="msg me">{m.text}</div>
                ) : m.kind === "estimate" ? (
                  <EstimateCard m={m} onOpen={() => openRoom(m)} chip={chip} />
                ) : m.kind === "price" ? (
                  <div className="msg bot">
                    {t("chat.priceAnswer", { name: pick(m.service.name), avg: fmt.eur(market[m.service.id].avg), unit: unit(m.service.unit), min: fmt.eur(market[m.service.id].min), max: fmt.eur(market[m.service.id].max) })}
                    <span className="msg-hint">{t("bot.priceHint")}</span>
                  </div>
                ) : m.kind === "masters" ? (
                  <MastersCard m={m} onCompare={() => ask(t("chip.estimate.q"), t("chip.estimate"))} />
                ) : (
                  <div className={"msg bot" + (m.kind === "ai" ? " ai" : "")}>
                    {renderText(m)}
                    {m.action === "photo" && <button type="button" className="btn btn-s btn-p chat-consult" onClick={openPhotoDesign}>{t("chip.photo")}</button>}
                    {m.action === "consult" && <button type="button" className="btn btn-s chat-consult" onClick={startConsult}>{t("chat.consultBtn")}</button>}
                  </div>
                )}
                {m.who === "bot" && i === messages.length - 1 && m.chips && <Chips list={m.chips} chip={chip} />}
              </div>
            ))}
            {thinking && <div className="msg bot typing" aria-label={t("bot.thinking")}><span /><span /><span /></div>}
          </div>

          <div className="chat-f">
            <form className="row nowrap" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
              <input ref={inputRef} id="chat-in" className="inp" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t("bot.placeholder")} aria-label={t("bot.placeholder")} autoComplete="off" />
              <button className="btn btn-p" type="submit" disabled={thinking}>{t("chat.send")}</button>
            </form>
            <button type="button" className="btn-link small human-link" onClick={startConsult}>{t("bot.humanLink")}</button>
          </div>
        </section>
      )}
    </>
  );
}

function Chips({ list, chip }) {
  return (
    <div className="chips bot-chips">
      {list.map((c) => {
        const { label, run } = chip(c);
        return <button type="button" key={c} className="chip" onClick={run}>{label}</button>;
      })}
    </div>
  );
}

function EstimateCard({ m, onOpen, chip }) {
  const { t, tn, pick, unit, fmt } = useI18n();
  const { est, lines, geo } = m.result;
  const assumed = [
    t("bot.assumeWalls", { v: t(`flow.state.${m.cfg.wallsNow}`).toLowerCase() }),
    t("bot.assumeFloor", { v: t(`assist.floorNow.${m.cfg.floorNow}`).toLowerCase() }),
    tn("bot.openings", m.cfg.openings.reduce((s, o) => s + (Number(o.n) || 0), 0)),
  ].join(", ");
  return (
    <div className="msg bot est-card">
      <span className="est-title">{t("bot.estTitle", { room: t(`rooms.${m.room}`), area: fmt.num(geo.floor) })}</span>
      <span className="est-total">{fmt.eur0(est.avg)}</span>
      <span className="est-range">{t("client.range", { min: fmt.eur0(est.min), max: fmt.eur0(est.max) })}</span>
      <ul className="est-lines">
        {lines.slice(0, 4).map((l) => (
          <li key={l.sid}><span>{pick(SERVICE_BY_ID[l.sid].name)} · {fmt.qty(l.qty)} {unit(SERVICE_BY_ID[l.sid].unit)}</span><span>{fmt.eur0(l.sum)}</span></li>
        ))}
        {lines.length > 4 && <li className="muted"><span>{t("bot.moreLines", { n: lines.length - 4 })}</span><span /></li>}
      </ul>
      <span className="msg-hint">{t("bot.assumed", { list: assumed })}</span>
      <div className="est-actions">
        <button type="button" className="btn btn-s btn-p" onClick={onOpen}>{t("bot.openCalc")}</button>
        {m.city ? (
          <button type="button" className="btn btn-s" onClick={chip(`city:${m.city}`).run}>{t("bot.mastersIn", { city: m.city })}</button>
        ) : null}
      </div>
      {!m.city && <span className="msg-hint">{t("bot.askCityAfter")}</span>}
    </div>
  );
}

function MastersCard({ m, onCompare }) {
  const { t, tn } = useI18n();
  if (!m.rows.length) {
    return (
      <div className="msg bot">
        {t("bot.noMasters", { city: m.city })}
        <button type="button" className="btn btn-s chat-consult" onClick={() => openConsult()}>{t("chat.consultBtn")}</button>
      </div>
    );
  }
  return (
    <div className="msg bot masters-card">
      <span>{tn("bot.mastersFound", m.total, { city: m.city })}</span>
      {m.rows.map((r) => (
        <div key={r.contractor.id} className="bm-row">
          <div className="min0">
            <strong>{r.contractor.name}</strong>
            <Rating c={r.contractor} />
          </div>
          <a className="btn btn-s btn-viber" href={viberChatLink(r.contractor.phone)}>Viber</a>
        </div>
      ))}
      <button type="button" className="btn btn-s btn-p" onClick={onCompare}>{t("bot.compare")}</button>
    </div>
  );
}

function readCity() {
  try {
    return JSON.parse(localStorage.getItem("mrru.client.info") || "{}").city || "";
  } catch {
    return "";
  }
}
