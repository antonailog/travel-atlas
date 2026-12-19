import { previewPhoto } from "@/lib/photos";
// 推荐项详情弹窗。
// 上面一大四小的图集；左栏是适合/不适合、详细情况、要小心、真人评价、来源；右栏停着价格表、什么时候订、花多久。
// 酒店价格表照组件库「表格 / ssych-holdings-table」的做法：等宽数字右对齐、格子里一条占比横条，跨年那天标红。
import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Dialog } from "radix-ui";
import { X, MapPin, Sparkles, BedDouble, Check, Minus, CalendarCheck, Clock, Images, ChevronDown } from "lucide-react";
import { HeartButton, Hint, Lightbox, SourceIcon } from "@/components/ui/bits";
import { ReviewBlock } from "@/components/sections/ReviewKit";
import type { Dest, Item } from "@/lib/data";
import { locateItem, openItem, useOpenItem } from "@/lib/ui";
import { itemName } from "@/lib/favs";
import { cn } from "@/lib/utils";

// 图集一大带几小，按张数排满：1 张通栏；2 张对半；3 张左大右两小；4 张左大、右上两小、右下一张横的；5 张以上左大右四小
const GRID: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3 grid-rows-2", 4: "grid-cols-4 grid-rows-2", 5: "grid-cols-4 grid-rows-2" };
const CELL: Record<number, string[]> = { 3: ["col-span-2 row-span-2"], 4: ["col-span-2 row-span-2", "", "", "col-span-2"], 5: ["col-span-2 row-span-2"] };
// 按「；」拆条，括号里的分号不拆
function splitOut(t: string) {
  const out: string[] = []; let depth = 0, cur = "";
  for (const ch of t) {
    if ("（(「“".includes(ch)) depth++;
    if ("）)」”".includes(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === "；" || ch === ";")) { if (cur.trim()) out.push(cur.trim()); cur = ""; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const DEF: Record<string, string> = { 适合: "适合谁", 不适合: "不适合的地方", 详情: "详细情况", 价格: "价格", 预订: "什么时候订", 耗时: "花多久", 坑: "要小心", 评价: "真人评价", 来源: "来源" };
const WK = "日一二三四五六";

export function ItemDetail({ d }: { d: Dest }) {
  const i = useOpenItem();
  const x = i == null ? null : d.items?.find((y) => y.i === i) ?? null;
  return (
    <Dialog.Root open={!!x} onOpenChange={(o) => !o && openItem(null)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[120] bg-black/45 backdrop-blur-[2px]" />
        <Dialog.Content aria-describedby={undefined}
          onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus(); }}   // 焦点不落到带提示的按钮上（提示会自己冒出来盖住关闭）
          onEscapeKeyDown={(e) => { if (document.querySelector("[data-note-bar]")) e.preventDefault(); }}   // 正在划线写备注时，Esc 先收起浮条
          onPointerDownOutside={(e) => { if ((e.target as Element)?.closest?.("[data-sonner-toaster]")) e.preventDefault(); }}   // 点提示条上的「撤销」不算点弹窗外面
          className="fixed left-1/2 top-1/2 z-[121] w-[min(1100px,calc(100vw-64px))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[28px] bg-white shadow-2xl outline-none">
          <Dialog.Title className="sr-only">{x?.简称 ? x.全名 : x?.名字}</Dialog.Title>
          <div className="max-h-[90vh] overflow-y-auto">
            {x && <motion.div key={x.i} initial={{ opacity: 0, y: 16, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 28 }}><Body d={d} x={x} /></motion.div>}
          </div>
          <Dialog.Close className="absolute right-4 top-4 z-10 grid size-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur hover:bg-black/60" aria-label="关上"><X className="size-5" /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Body({ d, x }: { d: Dest; x: Item }) {
  const L = { ...DEF, ...(d.itemMeta?.详情小标题 ?? {}) };
  const [lb, setLb] = useState<number | null>(null);
  const imgs = x.图;
  const rv = d.rv!, list = x.评价.map((id) => rv[id]).filter(Boolean);
  return (
    <div data-note="推荐详情" data-note-sub={x.i} data-note-label={x.名字}>
      {imgs.length > 0 && (
        <div className={cn("relative grid h-[340px] gap-1", GRID[Math.min(imgs.length, 5)])}>
          {imgs.slice(0, 5).map((u, k) => (
            <button key={u} type="button" onClick={() => setLb(k)} className={cn("group overflow-hidden bg-slate-200", (CELL[Math.min(imgs.length, 5)] ?? [])[k])}>
              <img src={k === 0 ? u : previewPhoto(u)} decoding="async" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
            </button>
          ))}
          <button type="button" onClick={() => setLb(0)} className="absolute bottom-4 left-4 inline-flex h-8 items-center gap-1.5 rounded-full bg-white/95 px-3 text-[13px] font-semibold shadow"><Images className="size-4" />{imgs.length} 张</button>
        </div>
      )}
      <Lightbox list={imgs.map((src) => ({ src }))} index={lb} onClose={() => setLb(null)} />

      <div className="px-8 pb-9 pt-6">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-ink px-2.5 py-1 text-[12px] font-bold text-white">{x.分类}</span>
          {x.地标 !== "全城" && <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-1 text-[12px] font-semibold text-ink"><MapPin className="size-3.5" />{x.地标}</span>}
          {x.分层 && !x.精选 && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[12px] font-bold text-amber-900">{x.分层}</span>}
          {x.精选 && <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[12px] font-bold text-white"><Sparkles className="size-3" />精选</span>}
          {x.片区 && x.片区 !== x.地标 && <span className="text-[12.5px] text-faint">{x.片区}</span>}
        </div>
        <div className="mt-2.5 flex items-start gap-5">
          <div className="min-w-0">
            <h2 className="text-[26px] font-black leading-tight tracking-wide">{x.简称 ? x.全名 : itemName(d, x)}</h2>
            <p className="mt-1.5 text-[16px] leading-relaxed text-mute">{x.一句话}</p>
            {x.亮点.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{x.亮点.map((g) => <span key={g} className="rounded-full bg-sky-50 px-2.5 py-1 text-[12.5px] font-semibold text-sky-700">{g}</span>)}</div>}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2 pt-1">
            {x.携程 && (
              <Hint text="在携程打开这家酒店">
                <a href={x.携程} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#e8f1ff] px-3.5 text-[13.5px] font-bold text-[#1d4ed8] hover:bg-[#dbe9ff]"><BedDouble className="size-4" />携程</a>
              </Hint>
            )}
            {x.loc && (
              <Hint text="关上详情，在推荐右边的地图上看它在哪">
                <button type="button" onClick={() => locateItem(x.i)} aria-label="定位" className="grid size-9 place-items-center rounded-full bg-soft hover:bg-slate-200/70"><MapPin className="size-[18px]" /></button>
              </Hint>
            )}
            <HeartButton item={{ id: `${d.key}-i-${x.全名}`, dest: d.key, kind: x.分类, name: itemName(d, x), img: x.图[0] }} />
          </div>
        </div>

        <div className="mt-7 grid grid-cols-[minmax(0,1fr)_340px] items-start gap-8">
          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-3">
              <Fit good title={L.适合} text={x.理由} />
              <Fit title={L.不适合} text={x.不适合} />
            </div>

            {Object.keys(x.详情).length > 0 && (
              <Block title={L.详情}>
                <dl className="divide-y divide-line overflow-hidden rounded-2xl ring-1 ring-line">
                  {Object.entries(x.详情).map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 px-4 py-3.5">
                      <dt><span className="inline-block rounded-full bg-soft px-2.5 py-1 text-[12.5px] font-bold">{k}</span></dt>
                      <dd className="m-0"><ul className="space-y-1.5">{splitOut(v).map((t, j) => (
                        <li key={j} className="flex gap-2 text-[14.5px] leading-[1.75] text-[#1f2328]"><span className="mt-[11px] size-1 shrink-0 rounded-full bg-faint" /><span>{srcMuted(t)}</span></li>
                      ))}</ul></dd>
                    </div>
                  ))}
                </dl>
              </Block>
            )}

            {x.坑.length > 0 && (
              <Block title={L.坑} n={x.坑.length}>
                <ol className="space-y-2">
                  {x.坑.map((t, k) => (
                    <li key={k} className="flex gap-3 rounded-2xl bg-rose-50/70 px-4 py-3 text-[14.5px] leading-[1.75]">
                      <span className="mt-[3px] grid size-[22px] shrink-0 place-items-center rounded-full bg-white text-[12px] font-bold text-t-bad num">{k + 1}</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ol>
              </Block>
            )}

            {list.length > 0 && <ReviewBlock key={x.i} list={list} labels={d.landmarks?.labels} title={L.评价}
              tip="每条原话都标了来源平台。近期评论和高赞评论优先显示，点右上角的小箭头可回到出处。" />}

            {x.来源.length > 0 && (
              <Block title={L.来源} n={x.来源.length}>
                <ul className="divide-y divide-line overflow-hidden rounded-2xl ring-1 ring-line">
                  {x.来源.map((s) => (
                    <li key={s.标题 + s.链接} className="flex items-center gap-3 px-4 py-2.5 text-[13.5px]">
                      <span className="min-w-0 flex-1 leading-snug">{s.标题}</span>
                      {s.日期 && <span className="shrink-0 text-[12px] text-faint num">{s.日期}</span>}
                      <SourceIcon href={s.链接} label="打开来源" />
                    </li>
                  ))}
                </ul>
              </Block>
            )}
          </div>

          <aside className="sticky top-6 max-h-[calc(90vh-48px)] space-y-3 overflow-y-auto">
            <Prices x={x} title={L.价格} day={d.itemMeta?.查价日} />
            {x.预订 && <Note icon={CalendarCheck} title={L.预订} text={x.预订} tone="bg-amber-50 text-amber-900" />}
            {x.耗时 && <Note icon={Clock} title={L.耗时} text={x.耗时} tone="bg-soft text-ink" />}
          </aside>
        </div>
      </div>
    </div>
  );
}

// 调研稿在句子后面用括号写出处（平台、日期、「同上」），这里把它变成灰色小字，正文更好扫
const SRC = /（[^（）]*?(?:\d{4}-\d{2}|\d{4} 年|同上|Trip\.com|携程|小红书|B ?站|抖音|知乎|去哪儿|攻略|官网|点评|评论|住客|报道|新闻)[^（）]*?）/g;
function srcMuted(t: string) {
  const out: ReactNode[] = []; let last = 0;
  for (const m of t.matchAll(SRC)) { out.push(t.slice(last, m.index)); out.push(<span key={m.index} className="text-[12.5px] text-faint">{m[0]}</span>); last = m.index! + m[0].length; }
  out.push(t.slice(last));
  return out;
}

function Block({ title, n, children }: { title: string; n?: number; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline gap-2"><h4 className="text-[17px] font-extrabold">{title}</h4>{n != null && <span className="text-[13px] text-faint num">{n}</span>}</div>
      {children}
    </section>
  );
}

function Fit({ good, title, text }: { good?: boolean; title: string; text: string }) {
  if (!text) return null;
  const I = good ? Check : Minus;
  return (
    <div className={cn("rounded-2xl p-4", good ? "bg-emerald-50/80" : "bg-slate-100/80")}>
      <div className={cn("mb-2 flex items-center gap-1.5 text-[14px] font-extrabold", good ? "text-t-good" : "text-mute")}>
        <span className={cn("grid size-5 place-items-center rounded-full text-white", good ? "bg-t-good" : "bg-slate-400")}><I className="size-3" strokeWidth={3} /></span>{title}
      </div>
      <p className="text-[14px] leading-[1.8] text-[#1f2328]">{text}</p>
    </div>
  );
}

function Note({ icon: I, title, text, tone }: { icon: typeof Clock; title: string; text: string; tone: string }) {
  return (
    <div className={cn("rounded-2xl p-4", tone)}>
      <div className="mb-1.5 flex items-center gap-1.5 text-[13.5px] font-extrabold"><I className="size-4" />{title}</div>
      <p className="text-[13.5px] leading-[1.75]">{text}</p>
    </div>
  );
}

type Row = { md: string; wk: string; room: string; p: number | null; tax: number | null; link?: string | null; full: boolean };
function parse(x: Item) {
  const rows: Row[] = [], other: Item["价格"] = [];
  for (const p of x.价格) {
    const m = p.项目.match(/(\d{4})-(\d{2})-(\d{2})\s*入住/);
    if (!m) { other.push(p); continue; }
    const n = p.金额.match(/(\d[\d,]*)\s*元/), t = p.金额.match(/含税\s*([\d,]+)/);
    const full = /订不到|满房|售罄|无房/.test(p.项目 + p.金额) && !n;
    const room = (p.项目.match(/房型[：:]\s*(.+)$/)?.[1] ?? p.项目.replace(m[0], "")).trim();
    rows.push({ md: `${m[2]}-${m[3]}`, wk: WK[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()], room, p: n ? +n[1].replace(/,/g, "") : null, tax: p.金额含税 ?? (t ? +t[1].replace(/,/g, "") : null), link: p.链接, full });
  }
  return { rows, other };
}

function Prices({ x, title, day }: { x: Item; title: string; day?: string }) {
  const [more, setMore] = useState(false);
  if (!x.价格.length) return null;
  const { rows, other } = parse(x);
  const inclusive = rows.length > 0 && x.价格.every((p) => p.金额含税 != null);
  if (inclusive) rows.forEach((r) => { [r.p, r.tax] = [r.tax, r.p]; });
  const max = Math.max(...rows.map((r) => r.p ?? 0), 1);
  return (
    <div className="overflow-hidden rounded-2xl ring-1 ring-line">
      <div className="bg-soft px-4 py-2.5">
        <div className="text-[13.5px] font-extrabold">{rows.length ? title : "费用"}</div>
        {rows.length > 0 && <div className="mt-0.5 text-[12px] text-faint">Trip.com {day} 查 · 最低价房型 · {inclusive ? "含税" : "不含税"}</div>}
      </div>
      {rows.length > 0 && (
        <table className="w-full text-[13px]">
          <tbody>
            {rows.map((r) => (
              <tr key={r.md + r.room} className={cn("border-t border-line", r.md === "12-31" && "bg-rose-50/60")}>
                <td className="w-[64px] py-2.5 pl-4 align-top">
                  <div className="font-bold num">{r.md}</div>
                  <div className={cn("text-[11.5px]", r.md === "12-31" ? "font-semibold text-heart" : "text-faint")}>{r.md === "12-31" ? "跨年夜" : `周${r.wk}`}</div>
                </td>
                <td className="py-2.5 pr-2 align-top">
                  <Hint text={r.room}><div className={cn("text-[12.5px] text-mute", !inclusive && "line-clamp-1")}>{r.room}</div></Hint>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    {r.p != null && <motion.div initial={{ width: 0 }} animate={{ width: `${(r.p / max) * 100}%` }} transition={{ duration: 0.6 }} className={cn("h-full rounded-full", r.md === "12-31" ? "bg-heart" : "bg-ink/70")} />}
                  </div>
                </td>
                <td className="whitespace-nowrap py-2.5 text-right align-top">
                  {r.full ? <b className="text-t-bad">订不到</b> : r.p != null ? <><b className="text-[14.5px] num">¥{r.p.toLocaleString()}</b>{r.tax && <div className="text-[11.5px] text-faint num">{inclusive ? "税前" : "含税"} {r.tax.toLocaleString()}</div>}</> : "—"}
                </td>
                <td className="w-9 py-1.5 pr-2 text-right align-top"><SourceIcon href={r.link} label="打开这一天的查询页" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {other.length > 0 && rows.length > 0 && (
        <button type="button" onClick={() => setMore((v) => !v)} className="flex w-full items-center gap-1 border-t border-line px-4 py-2.5 text-[12.5px] font-semibold text-mute hover:text-ink">
          其余 <span className="num">{other.length}</span> 项费用参考<ChevronDown className={cn("ml-auto size-4 transition-transform", more && "rotate-180")} />
        </button>
      )}
      {other.length > 0 && (rows.length === 0 || more) && (
        <ul className={cn(rows.length > 0 && "border-t border-line")}>
          {other.map((p) => (
            <li key={p.项目 + p.金额} className="flex items-start gap-2 border-t border-line px-4 py-3 first:border-t-0">
              <div className="min-w-0 flex-1">
                <div className="text-[12px] leading-snug text-faint">{p.项目}</div>
                <div className="mt-0.5 text-[13px] font-semibold leading-snug">{p.金额}</div>
              </div>
              <SourceIcon href={p.链接} label="打开来源" className="-my-1" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
