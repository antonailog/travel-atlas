import { previewPhoto } from "@/lib/photos";
import { useState } from "react";
import { motion } from "motion/react";
import { Plane, CalendarDays, Users, TriangleAlert, Images, Clock, Wallet, Hotel, Waves, Sun, Thermometer, Umbrella, Ship, Fish, Utensils, Map as MapIcon, Mountain, Camera, Heart, Car, Sparkles } from "lucide-react";
import { Gallery, Lightbox, Tip } from "@/components/ui/bits";
import { SITE, type Dest } from "@/lib/data";
import { duration, itinerary } from "@/lib/guide";

export function Hero({ d }: { d: Dest }) {
  const [lb, setLb] = useState<number | null>(null);
  const [gallery, setGallery] = useState(false);   // 「全部 N 张照片」打开图集画廊；点首图的某一张直接放大那张
  const all = [...d.hero.map((h) => ({ src: h.src, cap: h.label })), ...d.photos.map((p) => ({ src: p }))].filter((x, i, a) => a.findIndex((y) => y.src === x.src) === i);   // 首图本身也在照片里，去重
  return (
    <>
      <div className="relative grid h-[460px] grid-cols-[2fr_1fr_1fr] grid-rows-2 gap-1.5 overflow-hidden rounded-[22px]">
        {d.hero.slice(0, 5).map((h, i) => (
          <motion.figure key={h.src} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.06, duration: 0.6 }}
            onClick={() => setLb(i)} className={"group relative m-0 cursor-zoom-in overflow-hidden bg-slate-200 " + (i === 0 ? "row-span-2" : "")}>
            <img alt={h.label || `${d.key}旅行实景 ${i + 1}`} src={i === 0 ? h.src : previewPhoto(h.src)} decoding="async" fetchPriority={i === 0 ? "high" : "auto"} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
            {h.label && <figcaption className="absolute bottom-2.5 left-3 text-[13px] font-semibold text-white [text-shadow:0_1px_8px_rgba(0,0,0,.55)]">{h.label}</figcaption>}
          </motion.figure>
        ))}
        <div className="pointer-events-none absolute bottom-7 left-8 text-white [text-shadow:0_2px_18px_rgba(0,0,0,.45)]">
          <div className="flex items-center gap-2 text-[14px] opacity-95">{d.prov}
          </div>
          <h1 className="text-[52px] font-black leading-tight tracking-[3px]">{d.key}<span className="sr-only">十二月旅行攻略</span></h1>
        </div>
        <button onClick={() => setGallery(true)} className="absolute bottom-4 right-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-4 text-[13.5px] font-semibold shadow">
          <Images className="size-4" />全部 {all.length} 张照片
        </button>
      </div>
      <Lightbox list={all} index={lb} onClose={() => setLb(null)} />
      <Gallery list={all} open={gallery} onClose={() => setGallery(false)} title={`${d.key}的照片`} />
    </>
  );
}

const ICONS = { 怎么到: Plane, 建议: CalendarDays, 人和价格: Users, 要注意: TriangleAlert } as const;
// Gemini 写速览时只能从这些里挑图标
const IC: Record<string, typeof Plane> = { plane: Plane, calendar: CalendarDays, clock: Clock, wallet: Wallet, hotel: Hotel, waves: Waves, sun: Sun, thermometer: Thermometer,
  umbrella: Umbrella, ship: Ship, fish: Fish, utensils: Utensils, map: MapIcon, mountain: Mountain, camera: Camera, heart: Heart, alert: TriangleAlert, users: Users, car: Car, sparkles: Sparkles };

function Plan({ city }: { city: string }) {
  const card = SITE.home.find(c => c.key === city);
  if (!card) return null;
  return (
    <p className="mt-5 border-t border-line pt-4 text-[15px] leading-7">
      <strong className="mr-2">行程参考 · {duration(card)}</strong>{itinerary(card)}
    </p>
  );
}

export function Quick({ d }: { d: Dest }) {
  if (d.quick2) {   // 12-16 起：条数和每条说什么由 Gemini 按这个地方定，不再固定四格
    const q = d.quick2, n = q.要点.length, cols = n <= 4 ? n : n <= 6 ? 3 : 4;
    return (
      <motion.div data-note="速览" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }} className="rounded-[22px] bg-paper p-7">
        <p className="max-w-[900px] text-[18px] font-medium leading-[1.8]">{q.一句话}</p>
        <div className="mt-5 grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
          {q.要点.map((p, i) => {
            const I = IC[p.图标 ?? ""] ?? Sparkles;
            return (
              <motion.div key={p.标签} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 + i * 0.05 }} className="rounded-2xl bg-soft px-4 py-3.5">
                <div className="flex items-center gap-2 text-[13px] font-semibold text-mute">
                  <span className="grid size-7 place-items-center rounded-lg bg-white text-ink shadow-sm"><I className="size-4" strokeWidth={2.2} /></span>{p.标签}{p.补充 && <Tip text={p.补充} />}
                </div>
                <div className="mt-2 text-[15px] font-semibold leading-snug">{p.内容}</div>
              </motion.div>
            );
          })}
        </div>
        <Plan city={d.key} />
      </motion.div>
    );
  }
  return (
    <motion.div data-note="速览" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.5 }} className="rounded-[22px] bg-paper p-7">
      <p className="max-w-[860px] text-[18px] font-medium leading-[1.8]">{d.lead}</p>
      {d.limit && <p className="mt-2 text-[14px] font-semibold text-t-bad">{d.limit}</p>}
      <div className="mt-5 grid grid-cols-4 gap-3">
        {d.quick.map((q) => {
          const I = ICONS[q.k as keyof typeof ICONS] ?? TriangleAlert;
          return (
            <div key={q.k} className="rounded-2xl bg-soft px-4 py-3.5">
              <div className="flex items-center gap-1.5 text-[12.5px] text-mute"><I className="size-4" strokeWidth={2.2} />{q.k}<Tip text={q.full} /></div>
              <div className="mt-1.5 text-[15px] font-semibold leading-snug">{q.v.replace(/（未核实）/g, "")}</div>
            </div>
          );
        })}
      </div>
      <Plan city={d.key} />
    </motion.div>
  );
}
