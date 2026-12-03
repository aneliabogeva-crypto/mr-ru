// Снимка на помещение → настройки за калкулатора.
// Анализът идва от функцията photo-design (Claude); цената се смята тук
// със същия модел като калкулатора, затова съвпада с него.
import { FLOW_DEFAULTS } from "./flow/roomFlow.js";

export const MAX_PHOTOS = 3;
const MAX_SIDE = 1280;

/** Смалява снимката в браузъра до JPEG (≈150–400 KB), за да се изпрати бързо. */
export function resizeImage(file, maxSide = MAX_SIDE, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file?.type?.startsWith("image/")) return reject(new Error("not_image"));
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * k);
      canvas.height = Math.round(img.naturalHeight * k);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("bad_image"));
    };
    img.src = url;
  });
}

let seq = 0;

/**
 * Анализ → настройки на калкулатора.
 * area: квадратура от клиента (по-точна) или оценката от снимката.
 * Допълнителните дейности, които Claude е видял, се отмятат.
 */
export function analysisToCfg(a, area) {
  const room = a.room;
  const base = FLOW_DEFAULTS[room];
  const finalArea = Number(area) > 0 ? Number(area) : a.area_m2 || base.area;
  const openings = a.openings?.length
    ? a.openings.map((o) => ({ id: `${o.kind}-ph${seq++}`, kind: o.kind, w: Math.round(o.w), h: Math.round(o.h), n: o.n }))
    : base.openings;
  const wallsNow = room !== "bath" && a.wallsNow === "tiles" ? "oldPaint" : a.wallsNow;
  const overrides = Object.fromEntries((a.extras || []).map((sid) => [`extra:${sid}`, { on: true }]));
  return {
    ...base,
    dimMode: "area",
    area: Math.round(finalArea * 10) / 10,
    h: a.height_m || base.h,
    openings,
    ceilingNow: a.ceilingNow,
    wallsNow,
    wallsNew: room === "bath" ? a.wallsNew : "paint",
    floorNow: a.floorNow,
    floorNew: a.floorNew === "sand" && a.floorNow !== "parquet" ? base.floorNew : a.floorNew,
    overrides,
  };
}
