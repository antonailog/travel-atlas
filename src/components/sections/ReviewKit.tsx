// 评价的几样零件：分布条、Gemini 的四类总结、原话气泡、原话列表。核心地标和推荐详情共用。
// 分布条的做法借组件库「评价 / ecomcn-review-summary」：每段横条本身就是筛选按钮。
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart, MessageCircleQuestion, X, Quote } from "lucide-react";
import { Hint, SourceIcon, Tip } from "@/components/ui/bits";
import { fmt, type Point, type RV } from "@/lib/data";
import { G4, G4C, g4, type G4K } from "@/lib/ui";
import { useNoteExpand } from "@/lib/notes";
import { cn } from "@/lib/utils";

const clean = (s: string) => (s || "").replace(/\[[^\]]{1,8}\]/g, "").trim();
// 原话的先后：点赞取对数，再看新旧——今年的加分、去年的加一点、三年前及更早的减分
const THIS = new Date().getFullYear();
const rank = (r: RV) => { const y = +(r.时间?.match(/20\d\d/)?.[0] ?? 0); return Math.log1p(r.点赞) + (!y ? 0 : y >= THIS ? 1.2 : y === THIS - 1 ? 0.5 : y <= THIS - 3 ? -1.2 : 0); };
const short = (s: string) => s.replace(/（.*?）|\(.*?\)/g, "").trim();
const PLAT: Record<string, string> = { 小红书: "bg-rose-50 text-rose-600", B站: "bg-sky-50 text-sky-600", 抖音: "bg-slate-100 text-slate-700", 知乎: "bg-blue-50 text-blue-700", "Trip.com": "bg-indigo-50 text-indigo-700", 携程: "bg-indigo-50 text-indigo-700" };

export function RvBubble({ r, compact }: { r: RV; compact?: boolean }) {
  const T = G4C[g4(r.类型)];
  const text = clean(r.原话), long = compact && text.length > 96;
  const [open, setOpen] = useState(false);
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}
      className="rounded-[18px] rounded-tl-md bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,.05)] ring-1 ring-black/[.05]">
      <div className="mb-2 flex items-center gap-2">
        <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-bold" style={{ color: T.c, background: T.bg }}>
          <i className="size-1.5 rounded-full" style={{ background: T.c }} />{r.类型}
        </span>
        {r.来自 && <span className="line-clamp-1 text-[12px] text-faint">说的是 {short(r.来自)}</span>}
        <SourceIcon href={r.链接} label={`打开原帖（${r.平台}）`} className="-my-1 ml-auto -mr-1" />
      </div>
      {r.问 && <div className="mb-2 flex gap-1.5 rounded-xl bg-soft px-3 py-2 text-[13px] text-mute"><MessageCircleQuestion className="mt-0.5 size-4 shrink-0" />{clean(r.问)}</div>}
      <p className={cn("text-[14.5px] leading-[1.7]", long && !open && "line-clamp-4")}>{text}</p>
      {long && <button type="button" onClick={() => setOpen((v) => !v)} className="mt-1 text-[12.5px] font-semibold text-mute hover:text-ink">{open ? "收起" : "展开全文"}</button>}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px] text-faint">
        {r.点赞 > 0 && <span className="inline-flex items-center gap-1 font-semibold text-ink num"><Heart className="size-3.5" fill="currentColor" />{fmt(r.点赞)}</span>}
        <span className={cn("rounded-md px-1.5 py-0.5 font-semibold", PLAT[r.平台] ?? "bg-soft text-mute")}>{r.平台}</span>
        {r.时间 && <span className="num">{r.时间}</span>}
        {r.帖子 && <span className="line-clamp-1 max-w-[280px]">《{r.帖子}》</span>}
      </div>
    </motion.div>
  );
}

export function Dist({ list, on, onPick, labels }: { list: RV[]; on?: G4K | null; onPick?: (k: G4K | null) => void; labels?: Record<string, string> }) {
  const cnt = useMemo(() => Object.fromEntries(G4.map(({ k }) => [k, list.filter((r) => g4(r.类型) === k).length])) as Record<G4K, number>, [list]);
  if (!list.length) return null;
  return (
    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-soft">
      {G4.filter(({ k }) => cnt[k]).map(({ k, c }) => (
        <motion.button key={k} type="button" aria-label={`只看${labels?.[k] || k}`} title={`只看「${labels?.[k] || k}」${cnt[k]} 条`} onClick={() => onPick?.(on === k ? null : k)}
          initial={{ width: 0 }} whileInView={{ width: `${(cnt[k] / list.length) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.7 }}
          className={cn("h-full cursor-pointer transition-opacity hover:opacity-80", on && on !== k && "opacity-25")} style={{ background: c }} />
      ))}
    </div>
  );
}

/** 一个地标（或一项推荐）的全部评价：总结在上，原话在下当索引。lookup 是整页的评论表，总结引到别处的评论也能找到 */
export function ReviewBlock({ list, sum, labels, lookup, title = "真实评价", tip }: { list: RV[]; sum?: Partial<Record<G4K, Point[]>> | null; labels?: Record<string, string>; lookup?: Record<string, RV>; title?: string; tip?: string }) {
  const all = useMemo(() => [...list].sort((a, b) => rank(b) - rank(a)), [list]);
  const [type, setType] = useState<G4K | null>(null);
  const [ev, setEv] = useState<Point | null>(null);
  const [n, setN] = useState(6);
  const box = useRef<HTMLDivElement>(null), root = useRef<HTMLDivElement>(null);
  useNoteExpand(root, () => { setEv(null); setType(null); setN(999); });   // 从备注跳回来，原话可能在「展开更多」里
  const cnt = Object.fromEntries(G4.map(({ k }) => [k, all.filter((r) => g4(r.类型) === k).length])) as Record<G4K, number>;
  const byId = (id: string) => all.find((r) => r.id === id) ?? lookup?.[id];
  const shown = ev ? ev.依据.map(byId).filter((r): r is RV => !!r) : type ? all.filter((r) => g4(r.类型) === type) : all;
  const lab = (k: G4K) => labels?.[k] || k;
  const pick = (k: G4K | null) => { setEv(null); setType(k); setN(6); };
  const byEvidence = (p: Point) => {
    if (ev === p) { setEv(null); setN(6); return; }
    setType(null); setEv(p); setN(99);
    setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 40);
  };
  if (!all.length) return null;
  return (
    <div ref={root}>
      <div className="mb-3 flex items-center gap-2">
        <h4 className="text-[17px] font-extrabold">{title}</h4><span className="text-[13px] text-faint num">{all.length} 条</span>
        {tip && <Tip text={tip} />}
      </div>
      <div className="h-3.5 py-0.5"><Dist list={all} on={type} onPick={pick} labels={labels} /></div>
      {sum && (
        <div className="mt-4 grid grid-cols-2 items-start gap-3">
          {G4.filter(({ k }) => sum[k]?.length).map(({ k, c, bg }) => (
            <div key={k} className="rounded-2xl p-4" style={{ background: bg }}>
              <div className="mb-2 flex items-center gap-2 text-[14.5px] font-extrabold" style={{ color: c }}>
                <i className="size-2 rounded-full" style={{ background: c }} />{lab(k)}<span className="text-[12.5px] font-semibold opacity-70 num">{cnt[k]} 条</span>
              </div>
              <ul className="space-y-2">
                {sum[k]!.map((p) => (
                  <li key={p.点} className={cn("flex gap-2 rounded-lg text-[14px] leading-[1.7] text-ink transition-colors", ev === p && "bg-white/70 ring-1 ring-black/10")}>
                    <span className="mt-[9px] size-1 shrink-0 rounded-full" style={{ background: c }} />
                    <span>{p.点}
                      {p.依据.length > 0 && (
                        <Hint text={ev === p ? "不按这条看了" : p.依据.length <= 2 ? `只有 ${p.依据.length} 条评论提到，证据少；点了只看这几条原话` : `只看这条依据的 ${p.依据.length} 条原话`}>
                          <button type="button" onClick={() => byEvidence(p)} aria-pressed={ev === p}
                            className={cn("ml-1.5 inline-flex h-5 translate-y-[-1px] items-center gap-0.5 rounded-full px-1.5 align-middle text-[11.5px] font-semibold ring-1 transition-colors",
                              ev === p ? "bg-ink text-white ring-ink" : p.依据.length <= 2 ? "bg-amber-50 text-amber-700 ring-amber-200 hover:text-amber-900" : "bg-white/80 text-mute ring-black/5 hover:text-ink")}>
                            <Quote className="size-3" />{p.依据.length}{p.依据.length <= 2 && <span className="ml-0.5 font-bold">少</span>}
                          </button>
                        </Hint>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      <div ref={box} className="scroll-mt-24 mt-5 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[13px] font-bold text-mute">原话</span>
        {[null, ...G4.map((x) => x.k)].filter((k) => !k || cnt[k]).map((k) => (
          <button key={k ?? "全部"} type="button" onClick={() => pick(k)}
            className={cn("h-7 rounded-full px-3 text-[12.5px] font-semibold transition-colors", !ev && type === k ? "bg-ink text-white" : "bg-soft text-mute hover:text-ink")}>
            {k ? lab(k) : "全部"} <span className="num opacity-70">{k ? cnt[k] : all.length}</span>
          </button>
        ))}
      </div>
      {ev && (
        <div className="mt-2 flex items-start gap-2 rounded-xl bg-ink px-3 py-2 text-[13px] text-white">
          <Quote className="mt-0.5 size-3.5 shrink-0 opacity-70" />
          <span className="flex-1">依据 {shown.length} 条：{ev.点}</span>
          <button type="button" onClick={() => { setEv(null); setN(6); }} className="grid size-5 shrink-0 place-items-center rounded-full hover:bg-white/20" aria-label="不按这条看"><X className="size-3.5" /></button>
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 items-start gap-3">
        <AnimatePresence mode="popLayout">{shown.slice(0, n).map((r) => <RvBubble key={r.id} r={r} compact />)}</AnimatePresence>
      </div>
      {shown.length > n && (
        <button type="button" onClick={() => setN((x) => x + 12)} className="mt-3 h-9 rounded-full bg-soft px-4 text-[13.5px] font-semibold text-ink hover:bg-slate-200/70">
          展开更多（还有 <span className="num">{shown.length - n}</span> 条）
        </button>
      )}
    </div>
  );
}
