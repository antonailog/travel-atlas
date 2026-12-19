// 出行期天气。温度胶囊借的是 4341 组件库「图表 / suiss-bar-range-pills」的做法：
// 每天一根悬空胶囊跨在最低温到最高温之间，全图共用一条冷暖渐变（青 → 黄 → 橙），底下垫一条灰轨道。
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Sun, CloudSun, Cloud, CloudRain, CloudLightning, Droplets, Wind, Umbrella, Waves, Thermometer, CalendarClock, ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { Section, Tip } from "@/components/ui/bits";
import { todayCN, DAYS, useWeather, sunny, rainy, kind, beaufort, dayLab, type Day } from "@/lib/weather";
import { cn } from "@/lib/utils";

const ICON = {
  sun: { I: Sun, c: "text-amber-500" }, partly: { I: CloudSun, c: "text-amber-400" }, cloud: { I: Cloud, c: "text-slate-400" },
  rain: { I: CloudRain, c: "text-sky-500" }, storm: { I: CloudLightning, c: "text-violet-500" },
} as const;

function Pill({ icon: I, children, tone = "slate" }: { icon?: typeof Sun; children: React.ReactNode; tone?: "slate" | "sky" | "amber" }) {
  const t = { slate: "bg-slate-100 text-slate-600", sky: "bg-sky-50 text-sky-700", amber: "bg-amber-100/70 text-amber-800" }[tone];
  return <span className={cn("inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[12px] font-semibold num", t)}>{I && <I className="size-3.5" strokeWidth={2.4} />}{children}</span>;
}

function DayCard({ x, lo, hi, i }: { x: Day; lo: number; hi: number; i: number }) {
  const { md, wk } = dayLab(x.d);
  const k = kind(x), S = ICON[k], good = x.src === "f" && sunny(x);
  const span = Math.max(hi - lo, 1), H = 92;
  const top = ((hi - x.hi) / span) * H, h = Math.max(((x.hi - x.lo) / span) * H, 8);
  return (
    <motion.div
      data-day={x.d} data-source={x.src} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: (i % 7) * 0.025, duration: 0.35 }}
      className={cn("relative flex w-[132px] shrink-0 snap-start flex-col items-center rounded-2xl px-2 pb-3 pt-3",
        x.src === "h" ? "border-[1.5px] border-dashed border-line bg-white" : good ? "bg-gradient-to-b from-amber-50 to-white ring-1 ring-amber-200" : "bg-soft")}
    >
      {good && <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-white">晴</span>}
      {x.src !== "f" && <span className="absolute right-2 top-2 rounded-full bg-slate-100 px-1.5 text-[11px] font-semibold text-slate-500">{x.src === "p" ? "回顾" : "往年"}</span>}
      <div className="self-start pl-1 text-[13px] font-bold">{wk}<span className="ml-1 font-medium text-faint num">{md}</span></div>
      <S.I className={cn("my-2 size-9", x.src === "h" ? "text-slate-300" : S.c)} strokeWidth={1.8} />
      <div className="text-[15px] font-extrabold num">{Math.round(x.hi)}°</div>
      <div className="relative my-1 w-2.5 rounded-full bg-slate-100" style={{ height: H }}>
        <motion.div initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.025, type: "spring", stiffness: 160, damping: 20 }}
          className="absolute inset-x-0 origin-bottom rounded-full"
          style={{ top, height: h, background: `linear-gradient(to top, oklch(0.704 0.14 182.5), oklch(0.795 0.184 86) 55%, oklch(0.705 0.213 47.6))` }} />
      </div>
      <div className="text-[13px] font-semibold text-mute num">{Math.round(x.lo)}°</div>
      <div className="mt-2.5 grid w-full grid-cols-2 justify-items-center gap-1 [&>*:nth-child(5)]:col-span-2">
        <Pill icon={Sun} tone={x.sh >= 7 ? "amber" : "slate"}>{x.sh.toFixed(0)}h</Pill>
        <Pill icon={Wind}>{beaufort(x.wind)}级</Pill>
        <Pill icon={Droplets}>{Math.round(x.hu)}%</Pill>
        {x.src !== "h" ? <Pill icon={Umbrella} tone={(x.pr ?? 0) >= 40 ? "sky" : "slate"}>{x.pr != null ? x.pr + "%" : "—"}</Pill> : <Pill tone="amber">晴 {x.rate}%</Pill>}
        {x.sst != null && <Pill icon={Waves} tone="sky">{Math.round(x.sst)}°{x.wave != null && ` · ${x.wave.toFixed(1)}m`}</Pill>}
      </div>
    </motion.div>
  );
}

function Stat({ icon: I, big, label, tone }: { icon: typeof Sun; big: string; label: string; tone: string }) {
  return (
    <div className="weather-stat flex items-center gap-3 rounded-2xl bg-soft px-4 py-3">
      <span className={cn("grid size-10 place-items-center rounded-xl", tone)}><I className="size-5" strokeWidth={2.2} /></span>
      <div><div className="text-[20px] font-extrabold leading-tight num">{big}</div><div className="text-[12.5px] text-mute">{label}</div></div>
    </div>
  );
}

export function Weather({ center, name, hist }: { center: [number, number]; name: string; hist?: Day[] }) {
  const [tick, setTick] = useState(0);
  const days = useWeather(center, tick, hist, name);
  const strip = useRef<HTMLDivElement>(null);
  // 只约束日期带，页面其他区域仍能上下浏览。保留原生横向惯性、缩放与 Shift+滚轮。
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const horizontalOnly = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || !event.deltaY) return;
      if (Math.abs(event.deltaY) >= Math.abs(event.deltaX)) event.preventDefault();
    };
    el.addEventListener("wheel", horizontalOnly, { passive: false });
    return () => el.removeEventListener("wheel", horizontalOnly);
  }, [days.length > 0]);
  const today = todayCN();
  const jump = (day: string) => {
    const row = strip.current, target = row?.querySelector<HTMLElement>(`[data-day="${day}"]`);
    if (row && target) row.scrollTo({ left: target.offsetLeft - (row.firstElementChild as HTMLElement).offsetLeft, behavior: "smooth" });
  };
  const page = (dir: number) => strip.current?.scrollBy({ left: dir * 142 * 5, behavior: "smooth" });
  const f = (days ?? []).filter((x) => x.src === "f"), h = (days ?? []).filter((x) => x.src === "h");
  const lo = Math.min(...(days ?? []).map((x) => x.lo)), hi = Math.max(...(days ?? []).map((x) => x.hi));
  const sst = f.map((x) => x.sst).filter((x): x is number => x != null);
  const sun = f.filter(sunny).length, rain = f.filter(rainy).length;
  return (
    <Section id="s-weather" title="出行期天气" sub="2026 年 12 月 1 日至次年 1 月 10 日"
      tip="Open-Meteo 每日数据，按北京时间展示。晴天指按天气码和降水概率判断无明显降雨，且日照至少 7 小时。海滨目的地另列可用的海水温度和浪高。">
      {!days ? <div className="grid h-[330px] animate-pulse place-items-center rounded-2xl bg-soft text-[14px] text-faint">正在取天气预报…</div> : !days.length ? (
        <div className="grid h-[200px] place-items-center rounded-2xl bg-soft text-center text-[14px] text-mute">
          <div>天气这次没取到（Open-Meteo 没回应）<button onClick={() => setTick((t) => t + 1)} className="mx-auto mt-3 flex h-9 items-center gap-1.5 rounded-full bg-white px-4 font-semibold text-ink shadow-sm"><RotateCw className="size-4" />刷新</button></div>
        </div>
      ) : (
        <>
          {!f.length && today >= "2026-11-16" && today <= DAYS.at(-1)! && (
            <div className="mb-4 flex items-center gap-3 rounded-2xl bg-soft px-4 py-2.5 text-[13.5px] text-mute">
              暂时没有可用的预报，先看往年同期
              <button onClick={() => setTick((t) => t + 1)} className="ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 font-semibold text-ink shadow-sm"><RotateCw className="size-4" />刷新</button>
            </div>
          )}
          {f.length > 0 && <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={Sun} big={`${sun} / ${f.length} 天`} label="预报里是晴天" tone="bg-amber-100 text-amber-600" />
            <Stat icon={Thermometer} big={`${Math.round(Math.min(...f.map((x) => x.hi)))}–${Math.round(Math.max(...f.map((x) => x.hi)))}°`} label="白天最高温" tone="bg-orange-100 text-orange-600" />
            {sst.length ? <Stat icon={Waves} big={`${Math.round(Math.min(...sst))}–${Math.round(Math.max(...sst))}°`} label="海水温度" tone="bg-sky-100 text-sky-600" />
              : <Stat icon={Thermometer} big={`${Math.round(Math.min(...f.map((x) => x.lo)))}°`} label="最冷的早晚" tone="bg-sky-100 text-sky-600" />}
            <Stat icon={CloudRain} big={`${rain} 天`} label="可能下雨" tone="bg-slate-200 text-slate-600" />
          </div>}
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[13px]">
            {[[0,"上旬"],[10,"中旬"],[20,"下旬"],[31,"一月"],[DAYS.indexOf(today),"今天"]].map(([n,label]) =>
              +n >= 0 && <button type="button" key={label} className="rounded-full bg-soft px-3 py-1.5 font-semibold hover:bg-amber-100" onClick={() => jump(DAYS[+n])}>{label}</button>)}
            <a className="ml-auto text-mute underline" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
          </div>
          <div className="group/strip relative">
            <div ref={strip} aria-label="逐日天气，左右滑动查看" role="region" tabIndex={0}
              className="no-bar -mx-7 flex snap-x scroll-px-7 gap-2.5 overflow-x-auto overflow-y-hidden overscroll-x-contain px-7 py-1 [touch-action:pan-x_pinch-zoom]">
              {days.map((x, i) => <DayCard key={x.d} x={x} lo={lo} hi={hi} i={i} />)}
            </div>
            <div className="pointer-events-none absolute inset-y-0 -right-7 w-16 bg-gradient-to-l from-paper to-transparent" />
            <button onClick={() => page(-1)} aria-label="往前几天" className="absolute -left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white shadow-lg ring-1 ring-black/5 opacity-0 transition group-hover/strip:opacity-100"><ChevronLeft className="size-5" /></button>
            <button onClick={() => page(1)} aria-label="往后几天" className="absolute -right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white shadow-lg ring-1 ring-black/5 opacity-0 transition group-hover/strip:opacity-100"><ChevronRight className="size-5" /></button>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[12.5px] text-mute">
            <CalendarClock className="size-3.5 shrink-0" />
            <span>{name} · {days.some((x) => x.src === "p") && "回顾为过去日期的模型数据。"}{f.length > 0 && "预报统计仅含今天起的预报。"}{h.length > 0 && "往年为近十年同日平均，晴天百分比为历年占比。"}</span>
            <Tip text="十二月取 2016 至 2025 年，一月取紧接着的 2017 至 2026 年。无预报时显示同期参考。" />
          </div>
        </>
      )}
    </Section>
  );
}
