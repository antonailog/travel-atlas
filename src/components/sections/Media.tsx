import { previewPhoto } from "@/lib/photos";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart, Play, MessageCircleQuestion, BadgeCheck } from "lucide-react";
import { Section, Lightbox, VideoModal, SourceIcon } from "@/components/ui/bits";
import { SlidingTabs } from "@/components/ui/sliding-tabs";
import { fmt, type Dest, type Review } from "@/lib/data";
import { cn } from "@/lib/utils";

export const TYPES = [
  { t: "赞", c: "#15803d", bg: "#ecfdf3" }, { t: "中立", c: "#64748b", bg: "#f1f5f9" }, { t: "提醒", c: "#c2740c", bg: "#fff7e6" },
  { t: "踩", c: "#dc2626", bg: "#fef2f2" }, { t: "坑", c: "#7c3aed", bg: "#f5f3ff" },
];
const TC = Object.fromEntries(TYPES.map((x) => [x.t, x]));
const PLAT: Record<string, string> = { 小红书: "bg-rose-50 text-rose-600", B站: "bg-sky-50 text-sky-600", 抖音: "bg-slate-100 text-slate-700", 知乎: "bg-blue-50 text-blue-700" };
const clean = (s: string) => s.replace(/\[[^\]]{1,8}\]/g, "").trim();

function Bubble({ r }: { r: Review }) {
  const T = TC[r.类型] ?? TC["中立"];
  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
      className="mb-3.5 break-inside-avoid rounded-[18px] rounded-tl-md bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,.05)] ring-1 ring-black/[.04]">
      <div className="mb-2 flex items-center gap-2">
        <span className="inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-bold" style={{ color: T.c, background: T.bg }}>
          <i className="size-1.5 rounded-full" style={{ background: T.c }} />{r.类型}
        </span>
        {r.话题 && <span className="text-[12px] text-faint">#{r.话题}</span>}
        {r.是作者回答 && <span className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-sky-600"><BadgeCheck className="size-3.5" />作者回答</span>}
        <SourceIcon href={r.链接} label={`打开原帖（${r.平台}）`} className="-my-1 ml-auto -mr-1" />
      </div>
      {r.问 && <div className="mb-2 flex gap-1.5 rounded-xl bg-soft px-3 py-2 text-[13.5px] text-mute"><MessageCircleQuestion className="mt-0.5 size-4 shrink-0" />{clean(r.问)}</div>}
      <p className="text-[14.5px] leading-[1.7]">{clean(r.原话)}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[12px] text-faint">
        {r.点赞 > 0 && <span className="inline-flex items-center gap-1 font-semibold text-ink num"><Heart className="size-3.5" fill="currentColor" />{fmt(r.点赞)}</span>}
        <span className={cn("rounded-md px-1.5 py-0.5 font-semibold", PLAT[r.平台] ?? "bg-soft")}>{r.平台}</span>
        <span className="line-clamp-1 max-w-[260px]">{r.帖子}</span>
        {r.时间 && <span className="num">{r.时间}</span>}
      </div>
    </motion.div>
  );
}

export function Reviews({ d }: { d: Dest }) {
  const [tab, setTab] = useState(0);
  const cnt = useMemo(() => Object.fromEntries(TYPES.map(({ t }) => [t, d.reviews.filter((r) => r.类型 === t).length])), [d.reviews]);
  const types = TYPES.filter(({ t }) => cnt[t]);
  const cur = tab === 0 ? null : types[tab - 1]?.t;
  const list = cur ? d.reviews.filter((r) => r.类型 === cur) : d.reviews;
  return (
    <Section id="s-reviews" title="真实评价" sub={`${d.reviews.length} 条评论区和笔记原话`}
      tip={d.reviewsAI ? "评论区原话由 AI 逐条读过、分了类型；问答把提问和回答放在一起。只去掉了表情代码，没有改写。" : "这一页的类型是按关键词临时分的，下一步由 AI 逐条读过再分。"}
      right={
        <div className="flex h-2 w-[220px] overflow-hidden rounded-full bg-soft">
          {TYPES.map(({ t, c }) => <motion.i key={t} initial={{ width: 0 }} whileInView={{ width: `${(cnt[t] / d.reviews.length) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.8 }} style={{ background: c }} />)}
        </div>
      }>
      <div className="mb-4">
        <SlidingTabs value={tab} onChange={setTab}
          tabs={[<span key="all">全部 <b className="num">{d.reviews.length}</b></span>, ...types.map(({ t, c }) => <span key={t} className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full" style={{ background: c }} />{t} <b className="num">{cnt[t]}</b></span>)]} />
      </div>
      <div className="relative">
        <div className="no-bar h-[560px] overflow-y-auto rounded-2xl bg-soft p-4">
          <div className="columns-2 gap-3.5">
            <AnimatePresence mode="popLayout">{list.map((r) => <Bubble key={r.原话 + r.问} r={r} />)}</AnimatePresence>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 rounded-b-2xl bg-gradient-to-t from-soft to-transparent" />
      </div>
    </Section>
  );
}

export function Videos({ d }: { d: Dest }) {
  return (
    <Section id="s-videos" title="短视频" sub={`${d.vids.length} 条，点开在页面里播`}>
      <div className="no-bar -mx-7 flex gap-3.5 overflow-x-auto px-7 pb-1">
        {d.vids.map((x) => (
          <VideoModal key={x.id} v={x}>
            <motion.button whileHover={{ y: -4 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="group w-[172px] shrink-0 text-left">
              <div className="relative h-[306px] w-[172px] overflow-hidden rounded-2xl bg-slate-800">
                {x.cover ? <img src={previewPhoto(x.cover)} decoding="async" alt="" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" /> : <div className="size-full bg-slate-700" aria-label="视频暂无封面" />}
                <span className="absolute inset-0 grid place-items-center"><span className="grid size-12 place-items-center rounded-full bg-white/85 text-ink opacity-90 shadow-lg transition group-hover:scale-110"><Play className="ml-0.5 size-5" fill="currentColor" /></span></span>
                <span className="absolute right-2 top-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[11.5px] font-semibold text-white">{x.kind}</span>
                <span className="absolute bottom-2 left-2.5 text-[12.5px] font-semibold text-white [text-shadow:0_1px_6px_rgba(0,0,0,.6)] num">{x.likes ? `♥ ${fmt(x.likes)}` : x.plays ? `▶ ${fmt(x.plays)}` : ""}</span>
              </div>
              <div className="mt-2 line-clamp-2 text-[13px] leading-snug">{x.title}</div>
            </motion.button>
          </VideoModal>
        ))}
      </div>
    </Section>
  );
}

export function Photos({ d }: { d: Dest }) {
  const [lb, setLb] = useState<number | null>(null);
  const [n, setN] = useState(18);
  const list = d.photos.map((src) => ({ src }));
  return (
    <Section id="s-photos" title="真实返图" sub="抖音图集里大家拍的">
      <div className="grid grid-cols-6 gap-2">
        {d.photos.slice(0, n).map((p, i) => (
          <motion.figure key={p} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} onClick={() => setLb(i)}
            className="group m-0 aspect-square cursor-zoom-in overflow-hidden rounded-xl bg-slate-200">
            <img src={previewPhoto(p)} decoding="async" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.07]" />
          </motion.figure>
        ))}
      </div>
      {n < d.photos.length && <button onClick={() => setN((x) => x + 24)} className="mt-4 h-10 rounded-full bg-soft px-5 text-[14px] font-semibold hover:bg-slate-100">再看 24 张（共 {d.photos.length} 张）</button>}
      <Lightbox list={list} index={lb} onClose={() => setLb(null)} />
    </Section>
  );
}
