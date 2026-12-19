import { previewPhoto } from "@/lib/photos";
import { MapLinks } from "./MapLinks";
// 景点地图：高德 2D，带照片的圆点；点圆点或下面的小卡，地图飞过去、弹出实拍和收藏。
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { MapPin, X } from "lucide-react";
import { HeartButton, Section } from "@/components/ui/bits";
import type { Dest, Place } from "@/lib/data";
import { loadAmap, photoMarker } from "@/lib/amap";
import { cn } from "@/lib/utils";

export function MapSection({ d }: { d: Dest }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<any>(null), mks = useRef<Record<number, any>>({});
  const [sel, setSel] = useState<Place | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const pts = d.places.filter((p) => p.loc && !/机场|高铁站|火车站/.test(p.name));

  const nearMap = useInView(box, { once: true, margin: "600px 0px" });
  useEffect(() => {
    if (!nearMap) return;
    let dead = false;
    loadAmap().then((ok) => {
      if (dead || !box.current) return;
      if (!ok) return setFailed(true);
      const A = window.AMap;
      const m = new A.Map(box.current, { zoom: 10, center: pts[0]?.loc ?? d.center, mapStyle: "amap://styles/whitesmoke", scrollWheel: false });
      m.addControl(new A.ToolBar({ position: { top: "12px", right: "12px" } }));
      pts.forEach((p, i) => {
        const el = photoMarker(p.name.replace(/(旅游|文化)?(风景区|游览区|度假区|景区)$/, ""), p.photos[0]);
        const mk = new A.Marker({ position: p.loc, content: el, anchor: "bottom-center", zIndex: 200 - i });
        mk.on("click", () => setSel(p));
        m.add(mk); mks.current[p.n] = { mk, el, p };
      });
      // 名字按顺序摆，和已经摆上的名字、照片圆点重叠的先藏起来，放大或悬停再露
      const layout = () => {
        const placed: { l: number; r: number; t: number; b: number }[] = [];
        const hit = (a: { l: number; r: number; t: number; b: number }) => placed.some((q) => !(a.r < q.l || a.l > q.r || a.b < q.t || a.t > q.b));
        Object.values(mks.current).forEach(({ el, p }: any) => {
          const px = m.lngLatToContainer(p.loc), x = px.getX ? px.getX() : px.x, y = px.getY ? px.getY() : px.y;
          const w = (el.querySelector(".amk-lb")?.textContent?.length ?? 4) * 12.5 + 16;
          const lab = { l: x - w / 2, r: x + w / 2, t: y - 22, b: y };
          const ok = !hit(lab);
          el.classList.toggle("lbl", ok);
          if (ok) placed.push(lab);
          placed.push({ l: x - 25, r: x + 25, t: y - 74, b: y - 22 });
        });
      };
      m.on("moveend", layout); m.on("zoomend", layout);
      if (pts.length > 1) m.setFitView(Object.values(mks.current).map((x) => x.mk), true, [70, 70, 70, 70]);
      setTimeout(layout, 50);
      map.current = m; setReady(true);
    });
    return () => { dead = true; map.current?.destroy(); map.current = null; mks.current = {}; };
  }, [d.key, nearMap]);

  useEffect(() => {
    Object.entries(mks.current).forEach(([n, x]) => x.el.classList.toggle("on", sel?.n === +n));
    if (sel?.loc && map.current) map.current.setZoomAndCenter(Math.max(map.current.getZoom(), 11), sel.loc, false, 500);
  }, [sel, ready]);

  return (
    <Section id="s-map" title="景点地图" sub={`${pts.length} 处，点圆点看实拍，喜欢就收藏`}>
      <div className="relative">
        <div ref={box} data-guide-map="" style={failed ? { height: 180 } : undefined} className="relative isolate z-0 h-[480px] overflow-hidden rounded-2xl bg-slate-100">
          {failed && <MapLinks name={sel?.loc ? sel.name : d.key} loc={sel?.loc ?? d.center} />}
        </div>
        <AnimatePresence>
          {sel && (
            <motion.div key={sel.n} data-fav-src initial={{ opacity: 0, x: -16, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -10 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="absolute left-4 top-4 z-10 w-[300px] overflow-hidden rounded-2xl bg-white shadow-2xl">
              <div className="flex h-[130px] gap-0.5 bg-slate-200">{sel.photos.slice(0, 3).map((u) => <img key={u} src={previewPhoto(u)} decoding="async" className="min-w-0 flex-1 object-cover" />)}</div>
              <button onClick={() => setSel(null)} className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/50 text-white"><X className="size-4" /></button>
              <div className="p-4">
                <div className="text-[16px] font-bold">{sel.name}</div>
                <div className="mt-1 text-[13.5px] leading-relaxed text-mute">{sel.what}</div>
                <div className="mt-3"><HeartButton item={{ id: `${d.key}-p${sel.n}`, dest: d.key, kind: "景点", name: sel.name, img: sel.photos[0] }} /></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="no-bar -mx-7 mt-4 flex gap-3 overflow-x-auto px-7 pb-1">
        {pts.map((p) => (
          <motion.div key={p.n} data-fav-src whileHover={{ y: -3 }} onClick={() => setSel(p)}
            className={cn("flex w-[236px] shrink-0 cursor-pointer items-center gap-3 rounded-2xl p-2 ring-1 transition-colors", sel?.n === p.n ? "bg-white ring-ink" : "bg-soft ring-transparent hover:bg-slate-100")}>
            {p.photos[0] ? <img src={previewPhoto(p.photos[0])} decoding="async" loading="lazy" className="size-14 shrink-0 rounded-xl object-cover" /> : <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-slate-200"><MapPin className="size-5 text-faint" /></span>}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold">{p.name}</div>
              <div className="line-clamp-2 text-[12px] leading-snug text-mute">{p.what}</div>
            </div>
            <HeartButton size="sm" label={false} item={{ id: `${d.key}-p${p.n}`, dest: d.key, kind: "景点", name: p.name, img: p.photos[0] }} />
          </motion.div>
        ))}
      </div>
    </Section>
  );
}
