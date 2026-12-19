import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getDest, loaded, SITE } from "@/lib/data";
import { go, markSeen } from "@/lib/route";
import { openItem } from "@/lib/ui";
import { Hero, Quick } from "@/components/sections/HeroQuick";
import { Weather } from "@/components/sections/Weather";
import { Overview } from "@/components/sections/Overview";
import { MapSection } from "@/components/sections/MapSection";
import { Reviews, Videos, Photos } from "@/components/sections/Media";
import { Recs, Judge } from "@/components/sections/RecsJudge";
import { Landmarks } from "@/components/sections/Landmarks";
import { Picks } from "@/components/sections/Picks";
import { ItemDetail } from "@/components/sections/ItemDetail";
import { JudgeAI } from "@/components/sections/JudgeAI";

// 做了核心地标的目的地（12-16 起，先是三亚）：首图 → 速览 → 出行期天气 → 概览 → 核心地标 → 为你推荐 → 出行判断
// 其余目的地照旧：首图 → 速览 → 出行期天气 → 概览 → 景点地图 → 真实评价 → 短视频 → 真实返图 → 为你推荐 → 出行判断
export function DestPage({ k }: { k: string }) {
  const [d, setDest] = useState(() => loaded.get(k));
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    openItem(null);
    getDest(k).then((page) => {
      if (!active) return;
      markSeen(k);
      setDest(page);
      document.title = k + " · 十二月旅行指南";
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; document.title = "十二月旅行指南"; };
  }, [k]);
  useEffect(() => { if (d) window.dispatchEvent(new CustomEvent("guide-ready", { detail: k })); }, [d, k]);
  if (error) return <div className="p-10">暂时无法打开该目的地。<button onClick={() => location.reload()}>重新加载</button> · <button onClick={() => go("/")}>全部目的地</button></div>;
  if (!d) return <div className="p-10 text-mute" role="status">正在打开{k}…</div>;
  const keys = SITE.home.map((x) => x.key), i = keys.indexOf(k);
  const prev = keys[(i - 1 + keys.length) % keys.length], next = keys[(i + 1) % keys.length];
  const v5 = !!(d.landmarks && d.items && d.rv);
  return (
    <div className={"compare-dest space-y-5 px-8 py-7"}>
      <button onClick={() => go("/")} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-mute hover:text-ink"><ArrowLeft className="size-4" />全部目的地</button>
      <Hero d={d} />
      <Quick d={d} />
      <Weather center={d.center} name={d.key} hist={d.hist} />
      {d.overview && <Overview key={k} city={k} story={d.mapStory} revised={!!d.itemMeta?.住宿对照} md={d.overview} assets={d.assets} />}
      {v5 ? (
        <>
          <Landmarks d={d} />
          <Picks d={d} />
          {d.judgeMd ? <JudgeAI d={d} /> : <Judge d={d} />}
          <ItemDetail d={d} />
        </>
      ) : (
        <>
          <MapSection d={d} />
          <Reviews d={d} />
          <Videos d={d} />
          <Photos d={d} />
          <Recs d={d} />
          <Judge d={d} />
        </>
      )}
      <div className="flex items-center justify-between pt-2">
        <button onClick={() => go("/d/" + prev)} className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 font-semibold"><ArrowLeft className="size-4" />{prev}</button>
        <button onClick={() => go("/d/" + next)} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 font-semibold text-white">下一个：{next}<ArrowRight className="size-4" /></button>
      </div>
    </div>
  );
}
