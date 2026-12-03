import { useEffect, useMemo, useState } from "react";
import Calculator from "./Calculator.jsx";
import EstimatePanel from "./EstimatePanel.jsx";
import ContractorCard from "./ContractorCard.jsx";
import MobileEstimateBar from "./MobileEstimateBar.jsx";
import ConsultPromo from "./ConsultPromo.jsx";
import ConsultDialog from "./ConsultDialog.jsx";
import PhotoDesign, { PhotoEntry } from "./photo/PhotoDesign.jsx";
import { ASSISTANT } from "../../config/assistant.js";
import RoomFlow from "./flow/RoomFlow.jsx";
import RoomPicker from "./rooms/RoomPicker.jsx";
import { SERVICES } from "../../data/catalog.js";
import { contractorQuote, estimate } from "../../lib/market.js";
import { phoneDigits } from "../../lib/messaging.js";
import { usePersistentState, writeStored } from "../../lib/storage.js";
import { sendRequest } from "../../lib/api.js";
import { useI18n } from "../../i18n/I18nProvider.jsx";

const EMPTY_CLIENT = { name: "", phone: "", email: "", city: "" };

export default function ClientView({ contractors, loading, market, notify }) {
  const { t } = useI18n();
  // Чернови на клиента остават в браузъра, докато не изпрати запитване.
  const [mode, setMode] = usePersistentState("client.mode", "rooms"); // rooms | services
  // Началният екран е само изборът на помещение; калкулаторът се показва след избор.
  const [room, setRoom] = useState(null);
  const [flowKey, setFlowKey] = useState(0);
  // Без примерни количества по подразбиране: калкулаторът по услуги започва празен.
  const [serviceQty, setServiceQty] = usePersistentState("client.qty.v2", {});
  const [client, setClient] = usePersistentState("client.info", EMPTY_CLIENT);

  // Асистентът в чата отваря калкулатора с вече сметнатите данни.
  useEffect(() => {
    const onOpenRoom = (e) => {
      const { room: r, cfg, city } = e.detail || {};
      if (!r || !cfg) return;
      writeStored(`client.flow.${r}`, cfg);
      if (city) setClient((c) => ({ ...c, city }));
      setMode("rooms");
      setRoom(r);
      setFlowKey((k) => k + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("mrru:open-room", onOpenRoom);
    return () => window.removeEventListener("mrru:open-room", onOpenRoom);
  }, [setClient, setMode]);
  const [comment, setComment] = usePersistentState("client.comment", "");
  const [custom, setCustom] = usePersistentState("client.custom", "");
  const [sendingTo, setSendingTo] = useState(null);

  const qty = serviceQty;

  const selected = useMemo(() => SERVICES.filter((s) => qty[s.id] > 0), [qty]);
  const est = useMemo(() => estimate(qty, market), [qty, market]);

  const ranked = useMemo(
    () =>
      contractors
        .map((c) => ({ contractor: c, ...contractorQuote(c, qty) }))
        .sort((a, b) => a.contractor.demo - b.contractor.demo || b.offered - a.offered || a.total - b.total),
    [contractors, qty],
  );

  const setQuantity = (id, raw) =>
    setServiceQty((prev) => {
      const next = { ...prev };
      const n = parseFloat(String(raw).replace(",", "."));
      if (n > 0) next[id] = n;
      else delete next[id];
      return next;
    });

  const pickRoom = (id) => {
    setRoom(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (contractor) => {
    if (!selected.length && !custom.trim()) return notify(t("client.errNoItems"));
    if (!client.name.trim() || phoneDigits(client.phone).length < 6) {
      document.getElementById(client.name.trim() ? "c-phone" : "c-name")?.focus();
      return notify(t("client.errContact"));
    }
    setSendingTo(contractor.id);
    try {
      await sendRequest({
        contractorId: contractor.id,
        client,
        items: selected.map((s) => ({ sid: s.id, qty: qty[s.id] })),
        comment,
        custom,
      });
      notify(t("client.sent", { name: contractor.name }));
      setComment("");
      setCustom("");
    } catch (e) {
      console.error(e);
      notify(t("client.sendError"));
    } finally {
      setSendingTo(null);
    }
  };

  const title = mode === "services" ? t("client.title") : room ? t("rooms.roomTitle", { room: t(`rooms.${room}.of`) }) : t("rooms.title");
  const lead = mode === "services" ? t("client.lead") : room ? t("flow.lead") : t("rooms.lead");

  return (
    <>
      <section className="intro">
        <h1>{title}</h1>
        <p className="muted">{lead}</p>
      </section>

      <div className="seg mode-seg" role="group" aria-label={t("rooms.modeLabel")}>
        <button type="button" aria-pressed={mode === "rooms"} onClick={() => setMode("rooms")}>{t("rooms.modeRooms")}</button>
        <button type="button" aria-pressed={mode === "services"} onClick={() => setMode("services")}>{t("rooms.modeServices")}</button>
      </div>

      {mode === "rooms" && !room && ASSISTANT.photo && <PhotoEntry />}
      {mode === "rooms" && !room && <RoomPicker value={null} onChange={pickRoom} />}
      {mode === "rooms" && !room && <ConsultPromo />}

      <div className="disc" role="note">
        <span className="mark" aria-hidden="true">!</span>
        <p>
          <strong>{t("client.disclaimerTitle")}</strong> {t("client.disclaimer")}
        </p>
      </div>

      {mode === "rooms" && room && (
        <div className="room-bar">
          <button type="button" className="btn btn-s back" onClick={() => setRoom(null)}>
            ← {t("rooms.allRooms")}
          </button>
          <RoomPicker value={room} onChange={pickRoom} compact />
        </div>
      )}

      {mode === "rooms" && room && (
        <RoomFlow key={`${room}-${flowKey}`} room={room} contractors={contractors} loading={loading} market={market} client={client} onClient={setClient} notify={notify} />
      )}

      {mode === "services" && (
        <>
          <div className="cols">
            <Calculator qty={serviceQty} market={market} onQuantity={setQuantity} />
            <EstimatePanel
              selected={selected}
              qty={qty}
              market={market}
              est={est}
              client={client}
              onClient={setClient}
              comment={comment}
              onComment={setComment}
              custom={custom}
              onCustom={setCustom}
              onClear={() => setServiceQty({})}
            />
          </div>

          <section id="masters" className="stack masters">
            <div className="stack tight">
              <span className="label">{t("client.mastersEyebrow")}</span>
              <h2>{t("client.mastersTitle")}</h2>
            </div>
            {loading && <div className="card empty">{t("common.loading")}</div>}
            <div className="grid-c">
              {ranked.map((r) => (
                <ContractorCard
                  key={r.contractor.id}
                  {...r}
                  selected={selected}
                  qty={qty}
                  estimateTotal={est.avg}
                  sending={sendingTo === r.contractor.id}
                  onSend={() => submit(r.contractor)}
                />
              ))}
            </div>
            <p className="note">{t("client.appsNote")}</p>
          </section>
          <MobileEstimateBar est={est} count={selected.length} />
        </>
      )}
      <ConsultDialog contractors={contractors} client={client} onClient={setClient} notify={notify} />
      {ASSISTANT.photo && <PhotoDesign market={market} client={client} onClient={setClient} notify={notify} />}
    </>
  );
}
