import { previewPhoto } from "@/lib/photos";
import { MapLinks } from "./MapLinks";
// 为你推荐：固定页签「通用、吃、住、逛、玩」；左边卡片、右边一直停着的地图。
// 鼠标移到哪张卡，地图上那个点就亮、写出离最近几个地标多远；点「定位」地图飞过去；鼠标在地图上时滚轮缩放。
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { MapPin, Sparkles, BookOpen, ChevronDown, Ban, BedDouble, X, LocateFixed, Utensils, Compass, Waves } from "lucide-react";
import { HeartButton, Hint, Section, Tip } from "@/components/ui/bits";
import { SlidingTabs } from "@/components/ui/sliding-tabs";
import type { Dest, Item } from "@/lib/data";
import { km, kmText, labelLayout, loadAmap, photoMarker, poiMarker } from "@/lib/amap";
import { openItem } from "@/lib/ui";
import { useNoteExpand, useNoteGoto } from "@/lib/notes";
import { itemName } from "@/lib/favs";
import { cn } from "@/lib/utils";

export const CATS = ["通用", "吃", "住", "逛", "玩"] as const;

export function Picks({ d }: { d: Dest }) {
  const items = d.items!, meta = d.itemMeta!, L = d.landmarks!;
  const [tab, setTab] = useState(0);
  const [tier, setTier] = useState("全部");
  const [only, setOnly] = useState(false);
  const [area, setArea] = useState<string | null>(null);      // 按地标再筛一层
  const [hot, setHot] = useState<number | null>(null);         // 鼠标停着的（预览）
  const [lock, setLockS] = useState<number | null>(null);      // 点了定位的（锁住，鼠标划过别的卡不顶掉）
  const lockRef = useRef<number | null>(null);
  const setLock = (v: number | null) => { lockRef.current = v; setLockS(v); };
  const cat = CATS[tab];
  const full = !!meta.住宿对照;
  const good = full ? items : items.filter((x) => x.推荐), no = full ? [] : items.filter((x) => !x.推荐 && x.分类 === cat);
  const inCat = useMemo(() => cat === "通用" ? [] : good.filter((x) => x.分类 === cat && (!only || x.精选) && (tier === "全部" || x.分层 === tier)), [cat, only, items, tier, full]);
  const areas = useMemo(() => {
    const m = new Map<string, number>();
    inCat.forEach((x) => m.set(x.地标, (m.get(x.地标) ?? 0) + 1));
    const order = L.list.map((y) => y.name);
    return [...m.entries()].sort((a, b) => (a[0] === "全城" ? 1 : b[0] === "全城" ? -1 : order.indexOf(a[0]) - order.indexOf(b[0])));
  }, [inCat]);
  const list = useMemo(() => inCat.filter((x) => !area || x.地标 === area).sort((a, b) => +b.精选 - +a.精选 || +b.推荐 - +a.推荐 || +(a.分层 === "有条件推荐") - +(b.分层 === "有条件推荐") || +!!b.图[0] - +!!a.图[0]), [inCat, area]);   // 精选在前；同一档里有图的在前
  const nPick = good.filter((x) => x.精选 && x.分类 === cat).length;
  const general = cat === "通用";

  // 右边地图
  const box = useRef<HTMLDivElement>(null), map = useRef<any>(null);
  const lms = useRef<{ el: HTMLElement; loc: [number, number]; name: string; mk: any }[]>([]);
  const dots = useRef<Record<number, { mk: any; el: HTMLElement }>>({});
  const poi = useRef<any>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);   // 地图建好以后再按当前页签补一次点（加载慢时页签可能已经换过）
  const relayout = () => { if (map.current) labelLayout(map.current, lms.current); };
  const nearMap = useInView(box, { once: true, margin: "600px 0px" });
  useEffect(() => {
    if (!nearMap) return;
    let dead = false;
    loadAmap().then((ok) => {
      if (dead || !box.current) return;
      if (!ok) { setFailed(true); return; }
      const A = window.AMap;
      const m = new A.Map(box.current, { zoom: 10, center: d.center, mapStyle: "amap://styles/whitesmoke", scrollWheel: true });
      m.addControl(new A.ToolBar({ position: { top: "12px", right: "12px" } }));
      L.list.filter((x) => x.loc).forEach((x, i) => {
        const el = photoMarker(x.name, x.photos[0]); el.classList.add("dim");
        const mk = new A.Marker({ position: x.loc, content: el, anchor: "bottom-center", zIndex: 100 - i, bubble: true });
        m.add(mk); lms.current.push({ el, loc: x.loc!, name: x.name, mk });
      });
      m.on("moveend", relayout); m.on("zoomend", relayout);
      map.current = m; setReady(true);
    });
    return () => { dead = true; map.current?.destroy(); map.current = null; lms.current = []; dots.current = {}; poi.current = null; setReady(false); };
  }, [d.key, nearMap]);
  function fit() {
    const m = map.current; if (!m) return;
    const xs = Object.entries(dots.current).filter(([i]) => { const x = items.find((y) => y.i === +i); return x?.loc && km(x.loc, d.center) <= 40; }).map(([, x]) => x.mk);   // 陵水、保亭这些远处的点照样画，但不拿来撑视野
    const near = lms.current.filter((x) => !L.list.find((y) => y.name === x.name)?.sub.includes("距")).map((x) => x.mk);
    m.setFitView(xs.length ? xs : near, false, [50, 50, 50, 50]);
    setTimeout(relayout, 60);
  }
  function fillDots() {
    const m = map.current; if (!m) return;
    const A = window.AMap;
    Object.values(dots.current).forEach((x) => m.remove(x.mk)); dots.current = {};
    if (poi.current) { m.remove(poi.current); poi.current = null; }
    list.filter((x) => x.loc).forEach((x) => {
      const el = document.createElement("div"); el.className = "rdot"; el.title = x.简称 ?? x.名字;
      el.addEventListener("mouseenter", () => preview(x.i));
      const mk = new A.Marker({ position: x.loc, content: el, anchor: "center", zIndex: 300 });
      mk.on("click", () => openItem(x.i)); m.add(mk); dots.current[x.i] = { mk, el };
    });
  }
  useEffect(() => {
    setHot(null); setLock(null);
  }, [list, general]);
  useEffect(() => {
    if (!map.current) return;
    lms.current.forEach((x) => { x.el.classList.toggle("dim", !general); x.el.classList.remove("near"); });
    const t = setTimeout(() => { map.current?.resize?.(); fillDots(); if (lockRef.current != null) locate(lockRef.current); else fit(); }, 60);   // 地图刚从藏着变成露出来时，先量尺寸再框
    return () => clearTimeout(t);
  }, [list, general, ready]);
  useEffect(() => { setArea(null); }, [cat, only]);

  function mark(i: number | null) {
    const m = map.current; if (!m) return;
    Object.entries(dots.current).forEach(([k, x]) => x.el.classList.toggle("on", +k === i));
    if (poi.current) { m.remove(poi.current); poi.current = null; }
    const x = items.find((y) => y.i === i);
    if (!x?.loc) return null;
    poi.current = new window.AMap.Marker({ position: x.loc, content: poiMarker(x.简称 ?? x.名字), anchor: "bottom-center", zIndex: 500 });
    m.add(poi.current);
    return x;
  }
  function preview(i: number) {      // 鼠标停着：亮出来；不在视野里就平移过去；锁住别的时不动
    if (lockRef.current != null) return;
    setHot(i);
    const x = mark(i), m = map.current;
    if (x?.loc && m && !m.getBounds().contains(x.loc)) m.panTo(x.loc);
  }
  function locate(i: number) {       // 点了定位：锁住，飞过去，框上最近的几个地标
    if (window.innerWidth < 1180) requestAnimationFrame(() => {
      box.current?.closest(".pick-map")?.scrollIntoView({ behavior: "instant", block: "center" });
    });
    setLock(i); setHot(i);
    const x = mark(i), m = map.current;
    if (!x?.loc || !m) return;
    const near = nearest(x).map(([n]) => lms.current.find((y) => y.name === n.name)).filter((y): y is (typeof lms.current)[number] => !!y);
    lms.current.forEach((y) => y.el.classList.toggle("near", near.includes(y)));
    m.setFitView([poi.current, ...near.map((y) => y.mk)], false, [80, 80, 80, 80]);
  }
  function unlock() { setLock(null); setHot(null); mark(null); lms.current.forEach((y) => y.el.classList.remove("near")); fit(); }
  const nearest = (x: Item) => L.list.filter((y) => y.loc && y.name !== x.地标).map((y) => [y, km(x.loc!, y.loc!)] as const).sort((a, b) => a[1] - b[1]).slice(0, 2);

  // 别的块要定位某一项：切到它的页签、卡片滚到眼前、地图飞过去
  useEffect(() => {
    const on = (e: Event) => {
      const i = (e as CustomEvent).detail as number, x = items.find((y) => y.i === i);
      if (!x) return;
      setOnly(false); setTier("全部"); setArea(null); setTab(CATS.indexOf(x.分类 as (typeof CATS)[number]));
      setTimeout(() => {   // 没放进推荐的没有卡片：滚到这一块开头，右边地图上看它
        const card = document.getElementById(`item-${i}`);
        (card ?? document.getElementById("s-recs"))?.scrollIntoView({ behavior: "smooth", block: card ? "center" : "start" }); locate(i);
      }, 420);
    };
    addEventListener("item-locate", on); return () => removeEventListener("item-locate", on);
  }, [items]);
  useNoteGoto("为你推荐", (m) => { const t = CATS.indexOf(m.sub as (typeof CATS)[number]); if (t >= 0) { setOnly(false); setTier("全部"); setArea(null); setTab(t); } });   // 从备注跳回来：切回写备注时的页签

  const cur = lock ?? hot, hx = items.find((y) => y.i === cur);
  const air = L.ref.loc && hx?.loc ? km(hx.loc, L.ref.loc) : null;
  return (
    <Section id="s-recs" title="为你推荐" sub={full ? `共 ${items.length} 项，含备选和暂不建议的去处` : `${good.length} 项，附价格、评价和出处`}
      tip={full ? "点开卡片看原话、价格和来源。酒店按双人一间的含税价比较，不同日期可能对应不同房型。精选优先看，有条件推荐请留意天气、交通和房型。" : `点开卡片看详情、原帖和地图位置；鼠标移到卡片上，右边地图亮出它在哪。来自深度调研的 ${items.length} 项，每项的评价和来源可在详情里查看。推荐理由由 Gemini 辅助整理。酒店价是 ${meta.查价日} 在 Trip.com 查到的挂牌价，含税价和房型见详情。不同日期可能展示不同房型。`}>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <SlidingTabs value={tab} onChange={(v) => { setTab(v); setOnly(false); setTier("全部"); }}
          tabs={CATS.map((c) => (
            <Hint key={c} text={meta.分类说明[c] || c}>
              <span>{c} <b className="num">{c === "通用" ? meta.通用.length : good.filter((x) => x.分类 === c).length}</b></span>
            </Hint>
          ))} />
        {!full && meta.精选.保留 && !general && nPick > 0 && (
          <>
            <button type="button" onClick={() => setOnly((v) => !v)} aria-pressed={only}
              className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold ring-1 transition-colors", only ? "bg-amber-400 text-white ring-amber-400" : "bg-white text-ink ring-black/10 hover:bg-soft")}>
              <Sparkles className="size-4" />只看精选 <span className="num opacity-80">{nPick}</span>
            </button>
            <Tip text={meta.精选.说明} className="-ml-1.5" />
          </>
        )}
      </div>
      {cat === "住" && full && <Lodging d={d} />}
      {full && !general && (
        <div role="group" aria-label="推荐程度" className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12.5px] font-semibold text-faint">怎么选</span>
          {["全部", "精选", "推荐", "有条件推荐", "不太推荐"].map((t) => {
            const n = items.filter((x) => x.分类 === cat && (t === "全部" || x.分层 === t)).length;
            return n > 0 && (
              <button key={t} type="button" aria-pressed={tier === t} onClick={() => { setArea(null); setTier(t); }}
                className={cn("h-7 rounded-full px-3 text-[12.5px] font-semibold transition-colors", tier === t ? "bg-ink text-white" : "bg-soft text-mute hover:text-ink")}>
                {t} <span className="num opacity-70">{n}</span>
              </button>
            );
          })}
          <Tip text={meta.精选.说明} />
        </div>
      )}
      {!general && areas.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12.5px] font-semibold text-faint">在哪片</span>
          {[[null, inCat.length] as const, ...areas].map(([a, n]) => (
            <button key={a ?? "全部"} type="button" onClick={() => setArea(a)}
              className={cn("h-7 rounded-full px-3 text-[12.5px] font-semibold transition-colors", area === a ? "bg-ink text-white" : "bg-soft text-mute hover:text-ink")}>
              {a == null ? "全部" : a === "全城" ? full ? "其他片区" : `${d.key}以外和全城` : a} <span className="num opacity-70">{n}</span>
            </button>
          ))}
        </div>
      )}

      <div className={cn("grid items-start gap-5", general ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_minmax(380px,34%)]")}>
        <div data-note-sub={cat} data-note-label={cat}>
          {general ? <General d={d} /> : (
            <motion.div layout className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
              <AnimatePresence mode="popLayout">
                {list.map((x, k) => <Card key={x.i} x={x} d={d} k={k} on={cur === x.i} onHover={() => preview(x.i)} onLocate={() => locate(x.i)} />)}
              </AnimatePresence>
            </motion.div>
          )}
          {!general && no.length > 0 && <NotPicked list={no} />}
        </div>
        <div className={cn("pick-map sticky top-[76px]", general && "hidden")}>
          <div className={cn("mb-2 flex min-h-[44px] items-center gap-2 rounded-2xl px-3.5 py-2 text-[13px] transition-colors", hx ? "bg-rose-50 text-rose-800" : "bg-soft text-mute")}>
            <MapPin className="size-4 shrink-0" />
            {hx ? (
              <span className="flex-1">
                <b className="text-ink">{hx.简称 ?? hx.名字}</b>
                {hx.地标 !== "全城" && <> · 位于{hx.地标}</>}
                {hx.loc ? <>{nearest(hx).map(([y, dd]) => ` · 离${y.name} ${kmText(dd)}`).join("")}{air != null && ` · 离${L.ref.name} ${kmText(air)}`}（直线）</> : " · 没有坐标"}
              </span>
            ) : <span className="flex-1">地图上 <b className="num text-ink">{list.filter((x) => x.loc).length}</b> 处<Tip text="点卡片上的定位图标，地图会标出地点和附近地标。点地图上的蓝点可查看详情。" /></span>}
            {lock != null && list.some((x) => x.i === lock) && <button type="button" className="back-to-pick shrink-0 rounded-full bg-white px-3 py-2 font-semibold" onClick={() => {
              document.getElementById(`item-${lock}`)?.scrollIntoView({ behavior: "instant", block: "center" });
            }}>回到卡片</button>}
            {lock != null && <Hint text="不锁这一家了，地图回到全部"><button type="button" onClick={unlock} aria-label="取消定位" className="grid size-6 shrink-0 place-items-center rounded-full hover:bg-rose-100"><X className="size-4" /></button></Hint>}
          </div>
          <div className="relative">
            <div ref={box} data-guide-map="" className={cn("relative isolate z-0 overflow-hidden rounded-2xl bg-slate-100", failed ? "h-36" : "h-[calc(100vh-150px)] min-h-[440px]")}>
              {failed && <MapLinks name={hx?.loc ? hx.全名 : d.key} loc={hx?.loc ?? d.center} />}
            </div>
            <button hidden={failed} type="button" onClick={unlock} className="absolute left-3 top-3 z-10 inline-flex h-8 items-center gap-1.5 rounded-full bg-white/95 px-3 text-[12.5px] font-semibold shadow-md ring-1 ring-black/5 hover:bg-white">
              <LocateFixed className="size-3.5" />看全部
            </button>
          </div>
        </div>
      </div>
    </Section>
  );
}

function Lodging({ d }: { d: Dest }) {
  const meta = d.itemMeta!, groups = meta.住宿对照!;
  const [zone, setZone] = useState(0);
  const hotels = groups[zone].编号.map((i) => d.items![i]);
  const dates = hotels[0].价格表.map((p) => p.日期);
  const [date, setDate] = useState(dates[1] ?? dates[0]);
  const rate = (x: Item) => x.价格.find((p) => p.项目.slice(5, 10) === date);
  const ref = rate(hotels[0]);
  const base = hotels[0].简称?.includes("全季") && !ref?.项目.includes("双人价待核") ? ref?.金额含税 : undefined;
  const chip = (active: boolean) => cn("rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors", active ? "bg-ink text-white" : "bg-white hover:bg-slate-100 text-mute");
  return (
    <div className="mb-6 rounded-[20px] bg-soft p-4 sm:p-5" data-note-sub="住" data-note-label="住">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="text-[18px] font-extrabold">同片区比价</h3>
        <span className="text-[13px] text-mute">两位成人 · 一间一晚 · 人民币含税 · Trip.com {meta.查价日} 查</span>
      </div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="住宿片区">
        {groups.map((g, i) => <button key={g.片区} type="button" aria-pressed={i === zone} className={chip(i === zone)} onClick={() => setZone(i)}>{g.片区}</button>)}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="入住日">
        {dates.map((s) => <button key={s} type="button" aria-pressed={date === s} className={chip(date === s)} onClick={() => setDate(s)}>{s}{s === "12-31" && " 跨年"}</button>)}
      </div>
      <div className="overflow-hidden rounded-xl bg-white px-3">
        <table aria-label="两人一间含税房价" className="w-full text-left text-[13px]">
          <thead className="text-mute"><tr>
            <th className="py-2.5">点店名看详情</th><th className="px-1 text-right">含税价</th>
            {base != null && <th className="px-2 text-right">比{hotels[0].简称}</th>}
            <th className="pl-3">当日最低价房型</th>
          </tr></thead>
          <tbody>{hotels.map((x) => {
            const p = rate(x), price = p?.金额含税;
            const delta = price != null && base != null && !p?.项目.includes("双人价待核") ? price - base : null;
            return (
              <tr key={x.i} className="border-t border-line hover:bg-sky-50/60">
                <td className="py-2">
                  <button type="button" className="text-left font-bold underline decoration-slate-300 underline-offset-4 hover:decoration-ink" title={x.全名} onClick={() => openItem(x.i)}>{x.简称}</button>
                  {!x.推荐 && <span className="ml-1.5 text-xs text-mute">{x.分层}</span>}
                </td>
                <td className="num px-1 text-right font-bold">{price == null ? "待核" : "¥" + price.toLocaleString()}</td>
                {base != null && <td className={cn("num px-2 text-right", delta != null && delta < 0 ? "text-emerald-700 font-bold" : "text-mute")}>
                  {x.i === hotels[0].i ? "参照" : delta == null ? "—" : delta === 0 ? "同价" : (delta < 0 ? "省 " : "多 ") + Math.abs(delta) + " 元"}
                </td>}
                <td className="py-1.5 pl-3 text-mute">{p?.项目.split("房型：")[1] ?? "待核实"}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
      <p className="mt-2.5 text-[12.5px] leading-relaxed text-mute">房型会随日期变化。先看床型、窗户和禁烟，再核实早饭与退改。下方筛选只影响卡片和地图。</p>
    </div>
  );
}

function Card({ x, d, k, on, onHover, onLocate }: { x: Item; d: Dest; k: number; on: boolean; onHover: () => void; onLocate: () => void }) {
  // 卡片上放三天：第一个平日（周一到周四，周末和有活动的日子常贵好几倍）、跨年前一天、跨年夜（三亚是 12-22、12-30、12-31）；没查跨年的放前三天
  const pt = x.价格表, ny = pt.findIndex((p) => p.日期 === "12-31");
  const wd = (md: string) => new Date(Date.UTC(md.startsWith("12") ? 2026 : 2027, +md.slice(0, 2) - 1, +md.slice(3))).getUTCDay();
  const base = pt.find((p) => wd(p.日期) >= 1 && wd(p.日期) <= 4) ?? pt[0];
  const prices = ny < 0 ? pt.slice(0, 3) : [...new Set([base, pt[ny - 1], pt[ny]])].filter(Boolean).sort((a, b) => pt.indexOf(a) - pt.indexOf(b));
  return (
    <motion.article id={`item-${x.i}`} data-fav-src layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 260, damping: 26, delay: (k % 6) * 0.03 }} onPointerEnter={(event) => { if (event.pointerType === "mouse") onHover(); }} onClick={() => openItem(x.i)}
      className={cn("group flex cursor-pointer flex-col overflow-hidden rounded-[20px] bg-white transition-shadow",
        on ? "shadow-[0_0_0_2px_#111318,0_14px_34px_rgba(0,0,0,.08)]" : "shadow-[0_0_0_1px_rgba(0,0,0,.06)] hover:shadow-[0_0_0_1px_rgba(0,0,0,.06),0_14px_34px_rgba(0,0,0,.08)]")}>
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-200">
        {x.图[0] ? <img src={previewPhoto(x.图[0])} decoding="async" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          : (() => { const I = NOIMG[x.分类] ?? Compass; return <div className="grid size-full place-items-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400"><I className="size-12" strokeWidth={1.4} /></div>; })()}   {/* 没有合格的图（截图、博主照都筛掉了）就放分类图标，不留空白 */}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-bold shadow-sm">{x.分类}</span>
          {x.分层 && !x.精选 && <span className={cn("rounded-full px-2.5 py-1 text-[12px] font-bold shadow-sm", !x.推荐 ? "bg-rose-50 text-rose-800" : x.分层 === "推荐" ? "bg-white/95 text-ink" : "bg-amber-50 text-amber-900")}>{x.分层}</span>}
          {x.精选 && <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[12px] font-bold text-white shadow-sm"><Sparkles className="size-3" />精选</span>}
        </div>
        <div className="absolute right-3 top-3"><HeartButton size="sm" item={{ id: `${d.key}-i-${x.全名}`, dest: d.key, kind: x.分类, name: itemName(d, x), img: x.图[0] }} /></div>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <h3 className="text-[16.5px] font-extrabold leading-snug">{x.简称 ? x.全名 : itemName(d, x)}</h3>
          <div className="mt-0.5 flex items-center gap-1 text-[12.5px] text-faint"><MapPin className="size-3.5" />{x.地标 !== "全城" ? x.地标 : x.片区.replace(/（.*$/, "")}</div>
        </div>
        <p className="line-clamp-2 text-[14px] leading-relaxed text-mute">{x.分层 && !x.推荐 ? x.不推荐的理由 : x.一句话}</p>
        {prices.length > 0 && (
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-soft p-1.5">
            {prices.map((p) => (
              <div key={p.日期} className={cn("rounded-xl px-2 py-1.5 text-center", p.日期 === "12-31" ? "bg-rose-50" : "bg-white")}>
                <div className="text-[11.5px] text-faint num">{p.日期}{p.日期 === "12-31" ? " 跨年" : ""}</div>
                <div className={cn("text-[14px] font-extrabold num", p.价 === "订不到" && "text-t-bad")}>{p.价}</div>
              </div>
            ))}
          </div>
        )}
        {x.亮点.length > 0 && <div className="flex flex-wrap gap-1">{x.亮点.map((g) => <span key={g} className="rounded-full bg-sky-50 px-2 py-0.5 text-[12px] font-semibold text-sky-700">{g}</span>)}</div>}
        <div className="mt-auto flex items-center gap-1.5 pt-1">
          {x.携程 && (
            <Hint text="在携程打开这家酒店">
              <a href={x.携程} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#e8f1ff] px-3 text-[13px] font-bold text-[#1d4ed8] hover:bg-[#dbe9ff]"><BedDouble className="size-4" />携程</a>
            </Hint>
          )}
          {x.loc && (
            <Hint text="在右边地图上看它在哪">
              <button type="button" onClick={(e) => { e.stopPropagation(); onLocate(); }} aria-label="定位" className="grid size-8 place-items-center rounded-full bg-soft text-ink hover:bg-slate-200/70"><MapPin className="size-4" /></button>
            </Hint>
          )}
          <span className="ml-auto text-[12px] text-faint num">{x.评价.length} 条评价</span>
        </div>
      </div>
    </motion.article>
  );
}

function General({ d }: { d: Dest }) {
  return (
    <div className="grid grid-cols-3 gap-4">
      {d.itemMeta!.通用.map((g, k) => (
        <motion.div key={g.标题} data-fav-src initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.04 }}
          className="flex flex-col rounded-[20px] bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,.06)]">
          <div className="flex items-start gap-2">
            <h3 className="text-[16.5px] font-extrabold leading-snug">{g.标题}</h3>
            <div className="ml-auto"><HeartButton size="sm" item={{ id: `${d.key}-g-${g.标题}`, dest: d.key, kind: "通用", name: g.标题 }} /></div>
          </div>
          <p className="mt-1.5 text-[14px] leading-relaxed text-mute">{g.一句话}</p>
          <ul className="mt-3 space-y-1.5">
            {g.要点.map((t) => <li key={t} className="flex gap-2 text-[14px] leading-[1.7]"><span className="mt-[10px] size-1 shrink-0 rounded-full bg-ink" />{t}</li>)}
          </ul>
          {g.依据 && <div className="mt-auto flex items-center gap-1.5 pt-3 text-[12px] text-faint"><BookOpen className="size-3.5" />出自深度调研：{g.依据}</div>}
        </motion.div>
      ))}
    </div>
  );
}

const NOIMG: Record<string, typeof Compass> = { 吃: Utensils, 住: BedDouble, 逛: Compass, 玩: Waves };

function NotPicked({ list }: { list: Item[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useNoteExpand(ref, () => setOpen(true));
  return (
    <div ref={ref} className="mt-5 rounded-2xl bg-soft">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-2 px-4 py-3 text-[14px] font-semibold text-mute">
        <Ban className="size-4" />没放进推荐的 <span className="num">{list.length}</span> 项<ChevronDown className={cn("ml-auto size-4 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-4">
            {list.map((x) => (
              <li key={x.i} className="flex gap-3 border-t border-black/5 py-2.5 text-[13.5px]">
                <button type="button" onClick={() => openItem(x.i)} className="shrink-0 font-semibold hover:underline">{x.名字}</button>
                <span className="text-mute">{x.不推荐的理由}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
