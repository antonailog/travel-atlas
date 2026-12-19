import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Wallet, Clock, CalendarCheck, TriangleAlert, Heart, ChevronLeft, ChevronRight, Check, Minus, ShieldAlert, MapPin, MessagesSquare, Sparkles, ImageOff } from "lucide-react";
import { HeartButton, Section, Tip } from "@/components/ui/bits";
import { SlidingTabs } from "@/components/ui/sliding-tabs";
import { fmt, type Dest, type Rec } from "@/lib/data";
import { cn } from "@/lib/utils";

const cut = (s: string, n: number, stop = /[（(。；;]/) => { const t = (s || "").split(stop)[0].trim(); return t.length <= n ? t : t.slice(0, n - 1) + "…"; };
const costShort = (s: string) => (/未查到|待补/.test(cut(s, 40)) ? "价格还没查到" : cut(s, 16));

function Pill({ icon: I, text, tone = "bg-soft text-ink" }: { icon: typeof Wallet; text: string; tone?: string }) {
  if (!text) return null;
  return <span className={cn("inline-flex h-7 max-w-full items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-semibold", tone)}><I className="size-3.5 shrink-0" strokeWidth={2.3} /><span className="truncate">{text}</span></span>;
}

function Photos({ list }: { list: string[] }) {
  const [i, setI] = useState(0);
  const n = list.length;
  return (
    <div className="group relative aspect-[4/3] overflow-hidden bg-slate-200">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.img key={list[i]} src={list[i]} loading="lazy" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="absolute inset-0 size-full object-cover" />
      </AnimatePresence>
      {n > 1 && (
        <>
          <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 gap-1">{list.map((_, j) => <i key={j} className={cn("h-1.5 rounded-full bg-white transition-all", j === i ? "w-4" : "w-1.5 opacity-60")} />)}</div>
          <button onClick={(e) => { e.stopPropagation(); setI((i - 1 + n) % n); }} className="absolute left-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 opacity-0 shadow transition group-hover:opacity-100"><ChevronLeft className="size-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); setI((i + 1) % n); }} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-white/90 opacity-0 shadow transition group-hover:opacity-100"><ChevronRight className="size-4" /></button>
        </>
      )}
    </div>
  );
}

function RecCard({ r, d, i }: { r: Rec; d: Dest; i: number }) {
  const top = r.原话[0];
  return (
    <motion.article data-fav-src layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 260, damping: 26, delay: (i % 6) * 0.03 }} whileHover={{ y: -4 }}
      className="flex flex-col overflow-hidden rounded-[20px] bg-white ring-1 ring-black/[.06] shadow-[0_1px_2px_rgba(0,0,0,.04)] hover:shadow-[0_14px_34px_rgba(0,0,0,.08)]">
      <div className="relative">
        {r.图.length ? <Photos list={r.图} /> : <div className="grid aspect-[4/3] place-items-center bg-gradient-to-br from-sky-100 to-amber-50 text-faint"><ImageOff className="size-7" /></div>}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-bold shadow-sm">{r.类别}</span>
        <div className="absolute right-3 top-3"><HeartButton item={{ id: `${d.key}-r-${r.名字}`, dest: d.key, kind: r.类别, name: r.名字, img: r.图[0] }} /></div>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div>
          <h3 className="text-[17px] font-extrabold leading-snug">{r.名字}</h3>
          {r.片区 && <div className="mt-0.5 flex items-center gap-1 text-[12.5px] text-faint"><MapPin className="size-3.5" />{r.片区}</div>}
          <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-mute">{r.为什么}</p>
        </div>
        {!!r.价格表?.length && (
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-soft p-1.5">
            {r.价格表.filter((p) => ["12-22", "12-31", "01-01", "01-02", "12-30", "01-04"].includes(p.日期)).slice(0, 3).map((p) => (
              <div key={p.日期} className={cn("rounded-xl px-2 py-1.5 text-center", p.日期 === "12-31" || p.日期 === "01-01" ? "bg-rose-50" : "bg-white")}>
                <div className="text-[11.5px] text-faint num">{p.日期}{p.日期 === "12-31" ? " 跨年" : ""}</div>
                <div className={cn("text-[14px] font-extrabold num", p.价 === "订不到" ? "text-t-bad" : "")}>{p.价}</div>
              </div>
            ))}
          </div>
        )}
        {!!r.标签?.length && <div className="flex flex-wrap gap-1">{r.标签.map((g) => <span key={g} className="rounded-full bg-sky-50 px-2 py-0.5 text-[12px] font-semibold text-sky-700">{g}</span>)}</div>}
        <div className="flex flex-wrap gap-1.5">
          {!r.价格表?.length && <Pill icon={Wallet} text={r.花费短 ?? costShort(r.花费)} />}
          <Pill icon={Clock} text={cut(r.耗时, 10)} />
          <Pill icon={CalendarCheck} text={r.预订短 ?? cut(r.预订, 9, /[，,（(。；]/)} tone={/^要|提前|早订|跨年/.test(r.预订短 ?? r.预订) ? "bg-amber-50 text-amber-800" : "bg-soft text-ink"} />
        </div>
        {top && (
          <div className="rounded-2xl rounded-tl-md bg-soft px-3 py-2 text-[13px] leading-relaxed">
            <span className="line-clamp-2">「{top.原话.replace(/\[[^\]]{1,8}\]/g, "")}」</span>
            <span className="mt-1 flex items-center gap-1 text-[11.5px] text-faint"><Heart className="size-3" fill="currentColor" />{fmt(top.点赞)} · {top.平台}</span>
          </div>
        )}
        {r.来源 && Object.keys(r.来源).length > 0 && (
          <div className="flex flex-wrap items-center gap-1 text-[11.5px] text-faint"><MessagesSquare className="size-3.5" />
            {Object.entries(r.来源).slice(0, 4).map(([k, n]) => <span key={k} className="rounded-md bg-soft px-1.5 py-0.5 font-semibold text-mute">{k} {n}</span>)}
          </div>
        )}
        {r.小心 && <div className="mt-auto flex items-start gap-1.5 text-[13px] leading-snug text-t-bad"><TriangleAlert className="mt-0.5 size-3.5 shrink-0" /><span className="line-clamp-1">{cut(r.小心, 30)}</span><Tip text={`${r.正文}\n\n花费：${r.花费}\n耗时：${r.耗时}\n提前订：${r.预订}\n要小心：${r.小心}`} className="ml-0 shrink-0" /></div>}
      </div>
    </motion.article>
  );
}

export function Recs({ d }: { d: Dest }) {
  const good = d.recs.filter((r) => !r.不推荐);
  const hasPick = good.some((r) => r.精选);
  const cats = [...new Set(good.map((r) => r.类别))];
  const [tab, setTab] = useState(0);
  const list = tab === 0 ? (hasPick ? good.filter((r) => r.精选) : good) : good.filter((r) => r.类别 === cats[tab - 1]);
  const no = d.recs.filter((r) => r.不推荐);
  return (
    <Section id="s-recs" title="为你推荐" sub="按吃、住、逛、玩分类查看"
      tip={hasPick ? "三亚这一页来自深度调研：酒店价格是 12-15 在 Trip.com 查的最低价房型实价（不同入住日，不含税，含税大约贵 16%），点评来自携程、Trip.com、B 站、小红书、去哪儿、抖音、知乎。卡片底下写了每一项的评价来自哪几个平台、各几条。精选是调研结论里点名的。" : "这一页的推荐还是 12-15 兴趣卡里的那几项（调研子 agent 读 B 站、小红书、知乎、网页整理的），还没按所有来源重新抽。"}>
      <div className="mb-5"><SlidingTabs value={tab} onChange={setTab} tabs={[hasPick ? <span key="a" className="inline-flex items-center gap-1"><Sparkles className="size-3.5" />精选 <b className="num">{good.filter((r) => r.精选).length}</b></span> : <span key="a">全部 <b className="num">{good.length}</b></span>, ...cats.map((c) => <span key={c}>{c} <b className="num">{good.filter((r) => r.类别 === c).length}</b></span>)]} /></div>
      <motion.div layout className="grid grid-cols-3 gap-4">
        <AnimatePresence mode="popLayout">{list.map((r, i) => <RecCard key={r.名字} r={r} d={d} i={i} />)}</AnimatePresence>
      </motion.div>
      {no.length > 0 && <p className="mt-5 text-[14px] text-mute">没推荐：{no.map((r) => r.副题 || r.名字).join("；")}<Tip text={no.map((r) => r.为什么).join("；")} /></p>}
    </Section>
  );
}

const LV: Record<string, string> = { 非常契合: "bg-emerald-600 text-white", 不错: "bg-emerald-100 text-emerald-800", 看怎么选: "bg-amber-100 text-amber-800", 偏弱: "bg-slate-200 text-slate-600" };

export function Judge({ d }: { d: Dest }) {
  const four = Object.entries(d.judge.四项);
  return (
    <Section id="s-judge" title="出行判断" sub="按兴趣和出行条件取舍">
      <div className="grid grid-cols-4 gap-3">
        {four.map(([k, v], i) => (
          <motion.div key={k} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }} className="rounded-2xl bg-soft p-4">
            <div className="flex items-center justify-between">
              <span className="text-[17px] font-extrabold">{k}</span>
              {v.等级 && <span className={cn("rounded-full px-2.5 py-1 text-[12.5px] font-bold", LV[v.等级] ?? "bg-slate-200")}>{v.等级}</span>}
            </div>
            {v.利 && <p className="mt-3 flex gap-1.5 text-[13.5px] leading-relaxed"><Check className="mt-0.5 size-4 shrink-0 text-t-good" strokeWidth={3} />{v.利}</p>}
            {v.弊 && <p className="mt-2 flex gap-1.5 text-[13.5px] leading-relaxed"><Minus className="mt-0.5 size-4 shrink-0 text-t-bad" strokeWidth={3} />{v.弊}</p>}
          </motion.div>
        ))}
      </div>
      {d.judge.介意.length > 0 && (
        <div className="mt-4 rounded-2xl bg-rose-50/70 p-4">
          <div className="mb-2 flex items-center gap-1.5 text-[14.5px] font-bold text-rose-700"><ShieldAlert className="size-4" />出发前留意</div>
          <ul className="grid gap-1.5">{d.judge.介意.map((x) => <li key={x} className="text-[14px] leading-relaxed">· {x}</li>)}</ul>
        </div>
      )}
    </Section>
  );
}
