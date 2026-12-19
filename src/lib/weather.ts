// 本季日期与天气接口统一使用东八区。
import { useEffect, useState } from "react";

export type Day = { d: string; src: "f" | "h" | "p"; code?: number; hi: number; lo: number; sh: number; hu: number; wind: number; pr?: number; sst?: number; wave?: number; rate?: number };
export const DAYS = (() => { const out: string[] = [], t0 = Date.UTC(2026, 11, 1); for (let i = 0; i < 41; i++) out.push(new Date(t0 + i * 864e5).toISOString().slice(0, 10)); return out; })();
const WK = "日一二三四五六";
export const dayLab = (d: string) => { const t = new Date(d + "T00:00:00Z"); return { md: `${t.getUTCMonth() + 1}/${t.getUTCDate()}`, wk: "周" + WK[t.getUTCDay()] }; };
// 天气代码取的是一天里最差的那个小时，日照 10 小时也常标「阴」，晴不晴按日照判断
// 毛毛雨的代码常出现在日照十来个小时的日子：降雨概率不到 40% 的毛毛雨不算雨天
export const rainy = (x: { code?: number; pr?: number }) => (x.code ?? 0) >= 61 || ((x.code ?? 0) >= 51 && (x.pr ?? 50) >= 40);
export const sunny = (x: { code?: number; sh: number; pr?: number }) => !rainy(x) && x.sh >= 7;
export const beaufort = (kmh: number) => { const i = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89].findIndex((x) => kmh < x); return i < 0 ? 10 : i; };
export const kind = (x: { code?: number; sh: number; pr?: number }) => (rainy(x) ? ((x.code ?? 0) >= 95 ? "storm" : x.sh >= 7 ? "partly" : "rain") : x.sh >= 7 ? "sun" : x.sh >= 4 ? "partly" : "cloud");

export const todayCN = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const cache = new Map<string, Promise<Day[]>>();
const coast = new Set(["三亚","万宁","陵水","海口","北海","珠海","深圳","香港","澳门","泉州","潮汕"]);
async function get(url: string) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(9500) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

export function loadWeather(lat: number, lng: number, hist: Day[], name: string): Promise<Day[]> {
  const today = todayCN();
  const past = (Date.parse(today) - Date.parse(DAYS[0])) / 864e5;
  if (past < -15 || past > 92) return Promise.resolve(hist);
  const key = `${lat},${lng},${today},${Math.floor(Date.now() / 36e5)}`;
  if (!cache.has(key)) cache.set(key, (async () => {
    const q = `latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}&timezone=Asia%2FShanghai&forecast_days=16`;
    const [f, m] = await Promise.all([
      get(`https://api.open-meteo.com/v1/forecast?${q}&past_days=${Math.max(0,past)}&daily=weather_code,temperature_2m_max,temperature_2m_min,sunshine_duration,relative_humidity_2m_mean,wind_speed_10m_max,precipitation_probability_max`),
      coast.has(name) && today <= DAYS.at(-1)! ? get(`https://marine-api.open-meteo.com/v1/marine?${q}&daily=wave_height_max&hourly=sea_surface_temperature`) : null,
    ]);
    const out = new Map(hist.map((day) => [day.d, day]));
    const a = f?.daily;
    a?.time?.forEach((d: string, i: number) => {
      if (!DAYS.includes(d)) return;
      const [code,hi,lo,sh,hu,wind] = [a.weather_code,a.temperature_2m_max,a.temperature_2m_min,a.sunshine_duration,a.relative_humidity_2m_mean,a.wind_speed_10m_max].map((x) => x?.[i]);
      if (![code,hi,lo,sh,hu,wind].every(Number.isFinite)) return;
      out.set(d, { d, src: d < today ? "p" : "f", code, hi, lo, sh: sh / 3600, hu, wind, pr: a.precipitation_probability_max?.[i] ?? undefined });
    });
    m?.daily?.time?.forEach((d: string, i: number) => {
      const x = out.get(d), v = m.daily.wave_height_max?.[i];
      if (x?.src === "f" && Number.isFinite(v)) x.wave = v;
    });
    m?.hourly?.time?.forEach((t: string, i: number) => {
      const x = out.get(t.slice(0, 10)), v = m.hourly.sea_surface_temperature?.[i];
      if (x?.src === "f" && t.endsWith("14:00") && Number.isFinite(v)) x.sst = v;
    });
    if (!a) cache.delete(key);
    return DAYS.map((d) => out.get(d)).filter((x): x is Day => !!x);
  })());
  return cache.get(key)!;
}

export function useWeather(center: [number, number], tick: number, hist: Day[] = [], name = "") {
  const [days, setDays] = useState<Day[]>(hist);
  useEffect(() => {
    let active = true;
    if (tick) cache.clear();
    loadWeather(center[1], center[0], hist, name).then((xs) => { if (active) setDays(xs); });
    return () => { active = false; };
  }, [center, tick, hist, name]);
  return days;
}
