import { previewPhoto } from "@/lib/photos";
import { MapLinks } from "./MapLinks";
// 核心地标：上面高德地图，下面按分组排好的地标标签；
// 点地图上的点或标签，下面渐入这个地标的内容，其余地标在地图上变淡。鼠标在地图上时滚轮缩放。
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Play, Sparkles, LocateFixed, ArrowUpRight } from "lucide-react";
import { HeartButton, Lightbox, Section, VideoModal } from "@/components/ui/bits";
import { ReviewBlock } from "@/components/sections/ReviewKit";
import { fmt, type Dest, type Landmark } from "@/lib/data";
import { labelLayout, loadAmap, photoMarker } from "@/lib/amap";
import { openItem } from "@/lib/ui";
import { useNoteGoto } from "@/lib/notes";
import { cn } from "@/lib/utils";

const ALL = "全城";

export function Landmarks({ d }: { d: Dest }) {
  const L = d.landmarks!;
  const [sel, setSel] = useState(ALL);
  const [hov, setHov] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null), mks = useRef<Record<string, { mk: any; el: HTMLElement; loc: [number, number]; name: string; ref?: boolean }>>({});
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const pts = L.list.filter((x) => x.loc);
  const groups = useMemo(() => [...new Set(L.list.map((x) => x.group))], [L]);
  const cityName = `${d.key}全城`;

  const relayout = () => { if (map.current) labelLayout(map.current, Object.values(mks.current)); };
  const fitCity = (anim = false) => {
    const near = Object.values(mks.current).filter((x) => !x.ref && !L.list.find((y) => y.name === x.name)?.sub.includes("距")).map((x) => x.mk);
    if (near.length && map.current) map.current.setFitView(near, !anim, [60, 60, 60, 60]);
  };

  const nearMap = useInView(box, { once: true, margin: "600px 0px" });
  useEffect(() => {
    if (!nearMap) return;
    let dead = false;
    loadAmap().then((ok) => {
      if (dead || !box.current) return;
      if (!ok) return setFailed(true);
      const A = window.AMap;
      const m = new A.Map(box.current, { zoom: 10, center: d.center, mapStyle: "amap://styles/whitesmoke", scrollWheel: true });
      m.addControl(new A.ToolBar({ position: { top: "12px", right: "12px" } }));
      pts.forEach((p, i) => {
        const el = photoMarker(p.name, p.photos[0]);
        const mk = new A.Marker({ position: p.loc, content: el, anchor: "bottom-center", zIndex: 200 - i });
        mk.on("click", () => pick(p.name, "map"));
        m.add(mk); mks.current[p.name] = { mk, el, loc: p.loc!, name: p.name };
      });
      if (L.ref.loc) {
        const el = photoMarker(L.ref.name, undefined, true);
        const mk = new A.Marker({ position: L.ref.loc, content: el, anchor: "bottom-center", zIndex: 50 });
        m.add(mk); mks.current[L.ref.name] = { mk, el, loc: L.ref.loc, name: L.ref.name, ref: true };
      }
      map.current = m; setReady(true);
      m.on("moveend", relayout); m.on("zoomend", relayout);
      fitCity(); setTimeout(relayout, 80);
    });
    return () => { dead = true; map.current?.destroy(); map.current = null; mks.current = {}; };
  }, [d.key, nearMap]);

  useEffect(() => {
    const on = (e: Event) => { const name = (e as CustomEvent).detail as string; if (L.list.some((x) => x.name === name)) { document.getElementById("s-landmarks")?.scrollIntoView({ behavior: "smooth" }); setTimeout(() => pick(name, "chip"), 450); } };
    addEventListener("landmark-select", on); return () => removeEventListener("landmark-select", on);
  }, [L]);
  useNoteGoto("核心地标", (m) => { if (m.sub === ALL || L.list.some((x) => x.name === m.sub)) pick(m.sub!, "chip"); });   // 从备注跳回来：先切到写备注时看的那处

  // 选中的亮、其余变淡；悬停标签时地图上那个点也跟着亮
  useEffect(() => {
    Object.entries(mks.current).forEach(([k, x]) => {
      x.el.classList.toggle("on", k === sel);
      x.el.classList.toggle("dim", sel !== ALL && k !== sel);
      x.el.classList.toggle("hov", k === hov);
    });
    relayout();
  }, [sel, hov, ready]);

  // 读者在地图加载过程中选了地标，地图就绪后补上定位。
  useEffect(() => {
    if (!ready || sel === ALL) return;
    const pt = L.list.find((x) => x.name === sel);
    if (pt?.loc) map.current?.setZoomAndCenter(12, pt.loc, true);
  }, [ready]);

  function pick(name: string, from: "map" | "chip") {
    setSel(name);
    const m = map.current, p = L.list.find((x) => x.name === name);
    if (m && from === "chip") { if (name === ALL) fitCity(true); else if (p?.loc) m.setZoomAndCenter(Math.max(m.getZoom(), 12), p.loc, false, 500); }
    if (from === "map") setTimeout(() => {   // 点地图上的点：下面的内容换掉以后，把内容开头带到屏幕三成处。点标签时页面不动
      const r = body.current?.getBoundingClientRect();
      if (r && r.top > innerHeight * 0.4) scrollBy({ top: r.top - innerHeight * 0.3, behavior: "smooth" });
    }, 60);
  }

  const cur = sel === ALL ? L.whole : L.list.find((x) => x.name === sel)!;
  return (
    <Section id="s-landmarks" title="核心地标" sub={`${L.list.length} 处的实拍、评价和视频`}
      tip={d.itemMeta?.住宿对照 ? "点地图或标签切换。跨片区的攻略放在全城，住宿和游玩按位置或行程归类。价格和开放情况见详情。" : "点地图上的点或下面的标签切换，看各处实拍、真实评价、视频和周边推荐。评论、视频、图文按里面提到的地名归到各个地标，没提具体地方的放在「全城」；推荐项按调研写的片区归。每个地标的介绍和评价总结是 Gemini 读完归到这里的全部评论后写的。"}>
      <div className="relative">
        <div ref={box} data-guide-map="" style={failed ? { height: 180 } : undefined} className="relative isolate z-0 h-[420px] overflow-hidden rounded-2xl bg-slate-100">
          {failed && <MapLinks name={cur?.loc ? cur.name : d.key} loc={cur?.loc ?? d.center} />}
        </div>
        <AnimatePresence>
          {sel !== ALL && (
            <motion.button type="button" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} onClick={() => pick(ALL, "chip")}
              className="absolute left-3 top-3 z-10 inline-flex h-9 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-[13px] font-semibold shadow-md ring-1 ring-black/5 hover:bg-white">
              <LocateFixed className="size-4" />回到{cityName}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {(() => {   // 分组排成左右两列，各排各的，先读完左列再读右列
        const rows = [<Row key="全城" label="全城"><Chip on={sel === ALL} onClick={() => pick(ALL, "chip")}>{cityName}</Chip></Row>,
          ...groups.map((g) => (
            <Row key={g} label={g}>
              {L.list.filter((x) => x.group === g).map((x) => (
                <Chip key={x.name} on={sel === x.name} onClick={() => pick(x.name, "chip")} onHover={(v) => setHov(v ? x.name : null)}>{x.name}</Chip>
              ))}
            </Row>
          ))];
        const half = Math.ceil(rows.length / 2);
        return <div className="mt-4 grid grid-cols-2 items-start gap-x-8"><div className="space-y-2.5">{rows.slice(0, half)}</div><div className="space-y-2.5">{rows.slice(half)}</div></div>;
      })()}

      <div ref={body} className="mt-6 scroll-mt-24 border-t border-line pt-6">
        <AnimatePresence mode="wait">
          <motion.div key={sel} data-note-sub={sel} data-note-label={sel === ALL ? cityName : sel} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}>
            <Body d={d} x={cur} title={sel === ALL ? cityName : sel} isAll={sel === ALL} />
          </motion.div>
        </AnimatePresence>
      </div>
    </Section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[72px_minmax(0,1fr)] items-baseline gap-2">
      <span className="text-[12.5px] font-semibold text-faint">{label}</span><div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ on, onClick, onHover, children }: { on: boolean; onClick: () => void; onHover?: (v: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} onMouseEnter={() => onHover?.(true)} onMouseLeave={() => onHover?.(false)}
      className={cn("h-8 rounded-full px-3.5 text-[13.5px] font-semibold transition-colors", on ? "bg-ink text-white" : "bg-soft text-[#374151] hover:bg-slate-200/70")}>
      {children}
    </button>
  );
}

function Body({ d, x, title, isAll }: { d: Dest; x: Landmark; title: string; isAll: boolean }) {
  const [lb, setLb] = useState<number | null>(null);
  const [pics, setPics] = useState(isAll ? 12 : 6);
  const rv = d.rv!, list = x.reviews.map((id) => rv[id]).filter(Boolean);
  const photos = isAll ? d.photos : x.photos;
  const vids = d.vids.filter((y) => x.vids.includes(y.id));
  const notes = d.xhs.filter((y) => x.xhs.includes(y.href));
  const items = (d.items ?? []).filter((y) => x.recs.includes(y.i) && (d.itemMeta?.住宿对照 || y.推荐));
  return (
    <div className="space-y-8">
      <div className="flex items-start gap-4">
        <div className="min-w-0">
          <h3 className="text-[26px] font-black tracking-wide">{title}</h3>
          <div className="mt-1 text-[14.5px] text-mute">{isAll ? x.sub || `讲整个${d.key}的` : [x.group, x.sub, x.一句话].filter(Boolean).join(" · ")}</div>
          {isAll && x.一句话 && <div className="mt-0.5 text-[14.5px] text-mute">{x.一句话}</div>}
        </div>
        {!isAll && <div className="ml-auto shrink-0"><HeartButton item={{ id: `${d.key}-lm-${x.name}`, dest: d.key, kind: "地标", name: x.name, img: x.photos[0] }} /></div>}
      </div>
      {x.介绍 && <p className="max-w-[900px] text-[16px] leading-[1.9] text-[#1f2328]">{x.介绍}</p>}

      {photos.length > 0 && (
        <div>
          <Head title="实拍图集" n={photos.length} />
          <div className="grid grid-cols-6 gap-2">
            {photos.slice(0, pics).map((p, i) => (
              <motion.figure key={p} initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => setLb(i)} className="group m-0 aspect-[4/3] cursor-zoom-in overflow-hidden rounded-xl bg-slate-200">
                <img src={previewPhoto(p)} decoding="async" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
              </motion.figure>
            ))}
          </div>
          {pics < photos.length && <button type="button" onClick={() => setPics((n) => n + 18)} className="mt-3 h-9 rounded-full bg-soft px-4 text-[13.5px] font-semibold hover:bg-slate-200/70">再看 {Math.min(18, photos.length - pics)} 张（共 {photos.length} 张）</button>}
          <Lightbox list={photos.map((src) => ({ src }))} index={lb} onClose={() => setLb(null)} />
        </div>
      )}

      <ReviewBlock key={x.name} list={list} sum={x.总结} labels={d.landmarks!.labels} lookup={rv}
        tip={d.itemMeta?.住宿对照 ? "点总结旁的小标记可看原话。下方箭头回到原帖，单条评价只代表该次经历。" : "上面是 Gemini 读完这些评论后按四类写的总结，每条后面的小标记是它依据的评论条数，点一下下面就只剩那几条；下面是评论原话，点赞多的和今年的排在前面，右上角的小箭头回到原帖。"} />

      {vids.length > 0 && (
        <div>
          <Head title="短视频" n={vids.length} />
          <div className="no-bar flex gap-3 overflow-x-auto pb-1">
            {vids.map((y) => (
              <VideoModal key={y.id} v={y}>
                <button type="button" className="group w-[150px] shrink-0 text-left">
                  <div className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-slate-800">
                    <img src={previewPhoto(y.cover)} decoding="async" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute inset-0 grid place-items-center"><span className="grid size-11 place-items-center rounded-full bg-white/85 shadow-lg transition group-hover:scale-110"><Play className="ml-0.5 size-5" fill="currentColor" /></span></span>
                    <span className="absolute right-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white">{y.kind}</span>
                    {!!(y.likes || y.plays) && <span className="absolute bottom-2 left-2.5 text-[12px] font-semibold text-white [text-shadow:0_1px_6px_rgba(0,0,0,.6)] num">{y.likes ? `♥ ${fmt(y.likes)}` : `▶ ${fmt(y.plays)}`}</span>}
                  </div>
                  <div className="mt-1.5 line-clamp-2 text-[13px] leading-snug">{y.title}</div>
                </button>
              </VideoModal>
            ))}
          </div>
        </div>
      )}

      {notes.length > 0 && (
        <div>
          <Head title="图文笔记" n={notes.length} />
          <div className="grid grid-cols-2 gap-2">
            {notes.map((y) => (
              <a key={y.href} href={y.href} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3 rounded-xl bg-soft px-3.5 py-2.5 transition-colors hover:bg-slate-200/60">
                <span className="rounded-md bg-rose-50 px-1.5 py-0.5 text-[11.5px] font-bold text-rose-600">小红书</span>
                <span className="line-clamp-1 flex-1 text-[14px]">{y.title}</span>
                <span className="text-[12px] text-faint num">♥ {fmt(y.likes)}</span>
                <ArrowUpRight className="size-4 text-faint group-hover:text-ink" />
              </a>
            ))}
          </div>
        </div>
      )}

      {items.length > 0 && (
        <div>
          <Head title={d.itemMeta?.住宿对照 ? "这一带的选择" : "这片的推荐"} n={items.length} />
          <div className="grid grid-cols-4 gap-2.5">
            {items.map((y) => (
              <button key={y.i} type="button" onClick={() => openItem(y.i)} className="group flex items-center gap-2.5 rounded-2xl bg-soft p-2 text-left transition-colors hover:bg-slate-200/60">
                {y.图[0] ? <img src={previewPhoto(y.图[0])} decoding="async" loading="lazy" className="size-14 shrink-0 rounded-xl object-cover" /> : <span className="size-14 shrink-0 rounded-xl bg-slate-200" />}
                <span className="min-w-0">
                  <b className="line-clamp-2 text-[13.5px] leading-snug">{y.简称 ?? y.名字}</b>
                  <span className="flex items-center gap-1 text-[12px] text-mute">{y.精选 && <Sparkles className="size-3 text-amber-500" />}{y.分类}{y.分层 && !y.精选 ? " · " + y.分层 : ""}{minPrice(y) ? ` · ¥${minPrice(y)}${y.分层 ? " 含税" : ""}起` : ""}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function minPrice(y: { 价格表: { 价: string }[] }) {   // 几个入住日里最便宜的那天
  const ns = y.价格表.map((p) => +p.价.replace(/[^\d]/g, "")).filter((n) => n > 0);
  return ns.length ? Math.min(...ns) : 0;
}

function Head({ title, n }: { title: string; n: number }) {
  return <div className="mb-3 flex items-baseline gap-2"><h4 className="text-[17px] font-extrabold">{title}</h4><span className="text-[13px] text-faint num">{n}</span></div>;
}
