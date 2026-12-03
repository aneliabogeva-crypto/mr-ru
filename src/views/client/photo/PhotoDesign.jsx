import { useEffect, useMemo, useRef, useState } from "react";
import CitySelect from "../../../components/CitySelect.jsx";
import { SERVICE_BY_ID } from "../../../data/catalog.js";
import { ROOM_IDS, flowGeometry, flowServices, selectedQty } from "../../../lib/flow/roomFlow.js";
import { estimate } from "../../../lib/market.js";
import { MAX_PHOTOS, analysisToCfg, resizeImage } from "../../../lib/photo.js";
import { analyzePhotos } from "../../../lib/api.js";
import { openConsult } from "../../../lib/consult.js";
import { useI18n } from "../../../i18n/I18nProvider.jsx";

const STYLES = ["modern", "scandi", "japandi", "classic", "industrial", "surprise"];

/** Отваря „Снимай стаята“ отвсякъде (начален екран, чат). */
export const openPhotoDesign = () => window.dispatchEvent(new CustomEvent("mrru:open-photo"));

/**
 * „Снимай стаята“: клиентът качва 1–3 снимки, Claude разпознава помещението и
 * състоянието му и предлага дизайн; приложението смята какво трябва да се
 * ремонтира и колко струва, и отваря калкулатора с попълнените данни.
 */
export default function PhotoDesign({ market, client, onClient, notify }) {
  const { t, pick, unit, fmt, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState([]); // dataURL
  const [room, setRoom] = useState("");
  const [area, setArea] = useState("");
  const [style, setStyle] = useState("modern");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null); // analysis
  const fileRef = useRef(null);
  const panel = useRef(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("mrru:open-photo", onOpen);
    return () => window.removeEventListener("mrru:open-photo", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && !busy && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    panel.current?.querySelector("[data-autofocus]")?.focus({ preventScroll: true });
    panel.current?.querySelector(".modal-b")?.scrollTo(0, 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
    };
  }, [open, busy, !!result]); // eslint-disable-line react-hooks/exhaustive-deps

  const addFiles = async (files) => {
    setError("");
    const list = Array.from(files || []).slice(0, MAX_PHOTOS - photos.length);
    try {
      const urls = await Promise.all(list.map((f) => resizeImage(f)));
      setPhotos((p) => [...p, ...urls].slice(0, MAX_PHOTOS));
    } catch {
      setError(t("photo.errImage"));
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const analyze = async () => {
    if (!photos.length) return setError(t("photo.errNone"));
    if (!client.city) {
      document.getElementById("ph-city")?.focus();
      return setError(t("photo.errCity"));
    }
    setBusy(true);
    setError("");
    try {
      const a = await analyzePhotos({ images: photos, room: room || undefined, style: t(`photo.style.${style}`), lang });
      if (a.not_a_room) setError(t("photo.notRoom"));
      else setResult(a);
    } catch (e) {
      console.error(e);
      setError(t("photo.errServer"));
    } finally {
      setBusy(false);
    }
  };

  const cfg = useMemo(() => (result ? analysisToCfg(result, area) : null), [result, area]);
  const calc = useMemo(() => {
    if (!cfg) return null;
    const list = flowServices(result.room, cfg);
    const qty = selectedQty(list);
    const lines = Object.entries(qty).map(([sid, q]) => ({ sid, qty: q, sum: q * (market[sid]?.avg || 0) })).sort((a, b) => b.sum - a.sum);
    return { est: estimate(qty, market), lines, geo: flowGeometry(cfg) };
  }, [cfg, market]); // eslint-disable-line react-hooks/exhaustive-deps

  const toCalculator = () => {
    window.dispatchEvent(new CustomEvent("mrru:open-room", { detail: { room: result.room, cfg, city: client.city } }));
    setOpen(false);
  };

  const restart = () => {
    setResult(null);
    setPhotos([]);
    setArea("");
    setError("");
  };

  if (!open) return null;
  const areaFromPhoto = !(Number(area) > 0);

  return (
    <div className="modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !busy && setOpen(false)}>
      <section className="modal-panel photo-dialog" role="dialog" aria-modal="true" aria-labelledby="ph-title" ref={panel}>
        <header className="modal-h photo-h">
          <div>
            <h2 id="ph-title">{result ? t("photo.resultTitle", { room: t(`rooms.${result.room}`) }) : t("photo.title")}</h2>
            <p className="photo-h-sub">{result ? t("photo.resultSub") : t("photo.sub")}</p>
          </div>
          <button type="button" className="btn btn-s" aria-label={t("chat.close")} onClick={() => setOpen(false)} disabled={busy}>✕</button>
        </header>

        <div className="modal-b">
          {!result ? (
            <div className="stack">
              <div className="ph-drop">
                {photos.map((src, i) => (
                  <figure key={i} className="ph-thumb">
                    <img src={src} alt={t("photo.thumbAlt", { n: i + 1 })} />
                    <button type="button" className="ph-del" aria-label={t("photo.remove", { n: i + 1 })} onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}>×</button>
                  </figure>
                ))}
                {photos.length < MAX_PHOTOS && (
                  <label className="ph-add" data-autofocus="" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileRef.current?.click()}>
                    <CameraIcon />
                    <span className="ph-add-t">{photos.length ? t("photo.addMore") : t("photo.add")}</span>
                    <span className="ph-add-s">{t("photo.addHint", { n: MAX_PHOTOS })}</span>
                    <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple onChange={(e) => addFiles(e.target.files)} />
                  </label>
                )}
              </div>

              <div className="grid-f">
                <label className="field">
                  <span>{t("assist.cityLabel")}</span>
                  <CitySelect id="ph-city" value={client.city} onChange={(v) => onClient({ ...client, city: v })} />
                </label>
                <label className="field">
                  <span>{t("photo.room")}</span>
                  <select className="inp" value={room} onChange={(e) => setRoom(e.target.value)}>
                    <option value="">{t("photo.roomAuto")}</option>
                    {ROOM_IDS.map((r) => <option key={r} value={r}>{t(`rooms.${r}`)}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>{t("photo.area")}</span>
                  <input className="inp" type="number" inputMode="decimal" min="1" max="150" step="0.5" value={area} onChange={(e) => setArea(e.target.value)} placeholder={t("photo.areaPh")} />
                </label>
              </div>

              <div className="field">
                <span>{t("photo.styleLabel")}</span>
                <div className="chips" role="radiogroup" aria-label={t("photo.styleLabel")}>
                  {STYLES.map((s) => (
                    <button key={s} type="button" role="radio" aria-checked={style === s} className="chip" onClick={() => setStyle(s)}>{t(`photo.style.${s}`)}</button>
                  ))}
                </div>
              </div>

              {error && <p className="ph-error" role="alert">{error}</p>}
              <button type="button" className="btn btn-p plan-submit" onClick={analyze} disabled={busy}>
                {busy ? t("photo.busy") : t("photo.analyze")}
              </button>
              {busy && <p className="note ph-busy">{t("photo.busyNote")}</p>}
              <p className="note">{t("photo.privacy")}</p>
            </div>
          ) : (
            <div className="stack ph-result">
              <div className="ph-hero">
                <img src={photos[0]} alt="" />
                <div className="ph-design">
                  <span className="ph-style">{result.design.style}</span>
                  <p>{result.design.summary}</p>
                  {result.design.palette.length > 0 && (
                    <div className="ph-palette" aria-label={t("photo.palette")}>
                      {result.design.palette.map((c) => (
                        <span key={c.hex + c.name} className="ph-sw" title={`${c.name} ${c.hex}`}>
                          <i style={{ background: c.hex }} />
                          {c.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="ph-cols">
                {result.design.materials.length > 0 && (
                  <section>
                    <h3>{t("photo.materials")}</h3>
                    <ul className="ph-list">{result.design.materials.map((m, i) => <li key={i}>{m}</li>)}</ul>
                  </section>
                )}
                {result.design.tips.length > 0 && (
                  <section>
                    <h3>{t("photo.tips")}</h3>
                    <ul className="ph-list">{result.design.tips.map((m, i) => <li key={i}>{m}</li>)}</ul>
                  </section>
                )}
              </div>

              <section>
                <h3>{t("photo.seen")}</h3>
                <ul className="ph-list">{result.observations.map((m, i) => <li key={i}>{m}</li>)}</ul>
                {result.confidence < 0.55 && <p className="note">{t("photo.lowConfidence")}</p>}
              </section>

              {result.issues.length > 0 && (
                <div className="disc error">
                  <span className="mark" aria-hidden="true">!</span>
                  <div>
                    <strong>{t("photo.issues")}</strong>
                    <ul className="ph-list">{result.issues.map((m, i) => <li key={i}>{m}</li>)}</ul>
                  </div>
                </div>
              )}

              <section className="ph-price">
                <div>
                  <span className="label">{t("photo.priceLabel")}</span>
                  <div className="total">{fmt.eur0(calc.est.avg)}</div>
                  <div className="range">{t("client.range", { min: fmt.eur0(calc.est.min), max: fmt.eur0(calc.est.max) })}</div>
                  <p className="small muted">
                    {areaFromPhoto ? t("photo.areaFromPhoto", { area: fmt.num(calc.geo.floor) }) : t("photo.areaFromYou", { area: fmt.num(calc.geo.floor) })}
                  </p>
                </div>
                {areaFromPhoto && (
                  <label className="field ph-area-fix">
                    <span>{t("photo.areaFix")}</span>
                    <input className="inp" type="number" inputMode="decimal" min="1" max="150" step="0.5" value={area} onChange={(e) => setArea(e.target.value)} placeholder={fmt.num(calc.geo.floor)} />
                  </label>
                )}
              </section>

              <section>
                <h3>{t("photo.works")}</h3>
                <ul className="est-lines ph-lines">
                  {calc.lines.map((l) => (
                    <li key={l.sid}><span>{pick(SERVICE_BY_ID[l.sid].name)} · {fmt.qty(l.qty)} {unit(SERVICE_BY_ID[l.sid].unit)}</span><span>{fmt.eur0(l.sum)}</span></li>
                  ))}
                </ul>
              </section>

              <div className="row ph-actions">
                <button type="button" className="btn btn-p" onClick={toCalculator} data-autofocus="">{t("photo.toCalc", { city: client.city })}</button>
                <button type="button" className="btn" onClick={restart}>{t("photo.again")}</button>
                {result.issues.length > 0 && <button type="button" className="btn-link" onClick={() => { setOpen(false); openConsult("site"); }}>{t("photo.askMaster")}</button>}
              </div>
              <p className="note">{t("photo.disclaimer")}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function CameraIcon({ size = 30 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.2-1.8A1.5 1.5 0 0 1 10.5 3.5h3a1.5 1.5 0 0 1 1.2.7L15.9 6h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="12.5" r="3.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

/** Карта на началния екран. */
export function PhotoEntry() {
  const { t } = useI18n();
  return (
    <button type="button" className="photo-entry" onClick={openPhotoDesign}>
      <span className="pe-ico"><CameraIcon size={34} /></span>
      <span className="pe-text">
        <span className="pe-title">{t("photo.entryTitle")}</span>
        <span className="pe-sub">{t("photo.entrySub")}</span>
      </span>
      <span className="pe-cta">{t("photo.entryCta")}</span>
    </button>
  );
}
