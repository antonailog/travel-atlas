import { previewPhoto } from "@/lib/photos";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Sun, Heart, Eye, Sparkles } from "lucide-react";
import { SITE, type Card } from "@/lib/data";
import { useFavs } from "@/lib/favs";
import { guideLink, seen } from "@/lib/route";
import { SlidingTabs } from "@/components/ui/sliding-tabs";
import { Hint } from "@/components/ui/bits";
import { cn } from "@/lib/utils";

const REGIONS = ["全部", "海南", "潮汕", "广府", "广西", "福建", "云南", "港澳"];

function DestCard({ c, sun, hi, n, i, visited }: { c: Card; sun?: number; hi?: number; n: number; i: number; visited: boolean }) {
  return (
    <motion.a layout initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 260, damping: 26, delay: i * 0.025 }} whileHover={{ y: -5 }}
      {...guideLink("/d/" + c.key)} className={cn("group overflow-hidden rounded-[20px] bg-paper text-left shadow-[0_1px_2px_rgba(0,0,0,.04)] hover:shadow-[0_16px_36px_rgba(0,0,0,.1)]", c.deep && "ring-2 ring-amber-400/80")}>
      <div className="relative aspect-[3/4] overflow-hidden bg-slate-200">
        <img alt={c.key} src={previewPhoto(c.card)} decoding="async" loading={i < 4 ? "eager" : "lazy"} fetchPriority={i < 4 ? "high" : "low"} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {sun != null && <span className="inline-flex h-7 items-center gap-1 rounded-full bg-white/95 px-2.5 text-[12.5px] font-bold shadow-sm num"><Sun className="size-3.5 text-amber-500" strokeWidth={2.5} />往年约晴 {sun} 天 · 白天 {hi}°</span>}
        </div>
        {n > 0 && <span className="absolute right-3 top-3 inline-flex h-7 items-center gap-1 rounded-full bg-heart px-2.5 text-[12.5px] font-bold text-white shadow num"><Heart className="size-3.5" fill="currentColor" />{n}</span>}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent" />
        <div className="absolute bottom-3 left-3.5 flex items-center gap-1.5 text-white">
          <span className="text-[22px] font-black [text-shadow:0_1px_10px_rgba(0,0,0,.4)]">{c.key}</span>
          {c.deep && (
            <Hint text="深挖过：核心地标地图、每处的真实评价总结、实查房价的推荐和出行判断都有">
              <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-2 py-0.5 text-[11.5px] font-bold text-white shadow-[0_2px_8px_rgba(245,158,11,.45)]"><Sparkles className="size-3" strokeWidth={2.5} />深度版</span>
            </Hint>
          )}
        </div>
      </div>
      <div className="p-3.5">
        <div className="line-clamp-2 min-h-[42px] text-[14px] leading-relaxed text-mute">{c.hook}</div>
        <div className="mt-2 flex items-center gap-2 text-[12.5px] text-faint"><span>{c.prov}</span>·<span className="num">建议 {c.dmin === c.dmax ? c.dmin : `${c.dmin}–${c.dmax}`} 天</span>{visited && <span className="ml-auto inline-flex items-center gap-1"><Eye className="size-3.5" />看过</span>}</div>
      </div>
    </motion.a>
  );
}

export function Home() {
  const favs = useFavs();
  const [tab, setTab] = useState(0);
  const [sort, setSort] = useState<"default" | "sun">("default");
  const sv = seen();
  const stat = (k: string): {sun?:number;hi?:number} => sort === "sun" ? SITE.sun[k] : {};
  let list = SITE.home.filter((c) => tab === 0 || c.region === REGIONS[tab]);
  if (sort === "sun") list = [...list].sort((a, b) => (stat(b.key).sun ?? 0) - (stat(a.key).sun ?? 0));
  return (
    <div className="home space-y-5 px-8 py-7">
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <h1 className="mr-2 text-[22px] font-extrabold"><span className="sr-only">十二月旅行指南 · </span>{SITE.home.length} 个目的地</h1>
        <SlidingTabs value={tab} onChange={setTab} tabs={REGIONS.map((r) => <span key={r}>{r}</span>)} />
        <button title="按近十年十二月的平均晴天数排序" aria-pressed={sort === "sun"} onClick={() => setSort((s) => (s === "sun" ? "default" : "sun"))} className={cn("ml-auto inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold ring-1", sort === "sun" ? "bg-amber-400 text-white ring-amber-400" : "bg-paper ring-line")}>
          <Sun className="size-4" />晴天多的排前面
        </button>
      </div>
      <motion.div layout className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((c, i) => <DestCard key={c.key} c={c} i={i} {...stat(c.key)} n={favs.filter((f) => f.dest === c.key).length} visited={sv.includes(c.key)} />)}
        </AnimatePresence>
      </motion.div>
      <p className="pb-2 text-[14px] leading-6 text-mute">
        选好目的地后，可以在地图上对照景点与住处的位置。晴天数来自往年十二月的统计，出发前请再确认天气和房价。
        <a className="ml-2 underline underline-offset-4" href="https://github.com/antonailog/travel-atlas">在 GitHub 查看地区分布与源码</a>
      </p>
    </div>
  );
}
