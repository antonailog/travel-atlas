import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, X } from "lucide-react";

export type ViewerMap = {
  city: string; name: string; src: string; clean: string; alt: string;
  width: number; height: number; u: number; v: number;
};
type Point = { x: number; y: number };
type View = Point & { zoom: number; limit: number; scale: number; width: number; height: number };

// 小于窗口时居中，放大后平移到图的边缘为止。
function offset(start: number, size: number, viewport: number) {
  return size <= viewport ? (viewport - size) / 2 : Math.min(0, Math.max(viewport - size, start));
}
function position(e: { clientX: number; clientY: number }, stage: HTMLElement) {
  const rect = stage.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}
function gesture(points: Map<number, Point>) {
  const [a, b] = points.values();
  return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
    : { ...a, distance: 1 };
}

const control = "inline-flex min-h-[35px] min-w-8 cursor-pointer items-center justify-center rounded-lg border border-white/25 bg-white/5 px-2 hover:bg-white/15 disabled:cursor-default disabled:opacity-40 sm:px-2.5";

export function MapViewer({ map, onClose }: { map: ViewerMap; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null), stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>()), moved = useRef(false);
  const [raw, setRaw] = useState(false);
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1, scale: 1, limit: 4, width: 0, height: 0 });
  const src = raw ? map.clean : map.src;
  const local = new URL(src, location.href).origin !== location.origin;
  const { width, height, u, v } = map;

  // 单指拖动和双指缩放共用同一锚点。未传锚点时绕屏幕中心缩放。
  function move(factor: number, from?: Point, to = from) {
    setView(prev => {
      const zoom = Math.min(prev.limit, Math.max(1, prev.zoom * factor));
      const ratio = zoom / prev.zoom;
      const x = (to?.x ?? prev.width / 2) - ((from?.x ?? prev.width / 2) - prev.x) * ratio;
      const y = (to?.y ?? prev.height / 2) - ((from?.y ?? prev.height / 2) - prev.y) * ratio;
      return {
        ...prev, zoom,
        x: offset(x, width * prev.scale * zoom, prev.width),
        y: offset(y, height * prev.scale * zoom, prev.height),
      };
    });
  }

  useLayoutEffect(() => {
    const modal = dialog.current!, area = stage.current!;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modal.showModal();
    const resize = () => {
      const w = area.clientWidth, h = area.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(w / width, h / height);
      const zoom = w < 630 ? 2 : 1;
      setView({
        width: w, height: h, scale, zoom, limit: Math.max(4, 1.45 / scale),
        x: offset(w / 2 - u * width * scale * zoom, width * scale * zoom, w),
        y: offset(h / 2 - v * height * scale * zoom, height * scale * zoom, h),
      });
    };
    resize();
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      move(Math.exp(-Math.max(-150, Math.min(150, e.deltaY)) * .0026), position(e, area));
    };
    area.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("resize", resize);
    return () => {
      area.removeEventListener("wheel", wheel);
      window.removeEventListener("resize", resize);
      document.body.style.overflow = previousOverflow;
      modal.close();
    };
  }, [width, height, u, v]);

  return createPortal(
    <dialog ref={dialog} aria-label="高清地图" className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none flex-col overflow-hidden overscroll-contain bg-[#121d22] p-0 text-white open:flex"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onKeyDown={e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const delta = { x: e.key === "ArrowLeft" ? 100 : e.key === "ArrowRight" ? -100 : 0,
          y: e.key === "ArrowUp" ? 100 : e.key === "ArrowDown" ? -100 : 0 };
        if (delta.x || delta.y) move(1, { x: 0, y: 0 }, delta);
        else if (["+", "=", "-", "0"].includes(e.key)) move(e.key === "0" ? 0 : e.key === "-" ? 1 / 1.4 : 1.4);
        else return;
        e.preventDefault();
      }}>
      <nav aria-label="看图工具" className="flex flex-wrap items-center justify-between gap-1.5 bg-[#142227] p-2 text-[13px] min-[701px]:min-h-[58px] min-[701px]:gap-2.5 min-[701px]:px-4 min-[701px]:text-sm">
        <b className="mr-auto hidden max-w-[38%] truncate min-[701px]:block">{map.city}　/　{map.name}</b>
        <button className={control} aria-pressed={raw} onClick={() => setRaw(!raw)}>{raw ? "看讲解图" : "高德原图"}</button>
        <button className={control} aria-label="缩小" disabled={view.zoom <= 1} onClick={() => move(1 / 1.4)}><Minus size={16} /></button>
        <button className={control + " min-w-[54px] tabular-nums sm:min-w-[68px]"} aria-label="适应屏幕" title="适应屏幕" onClick={() => move(0)}>{Math.round(view.zoom * 100)}%</button>
        <button className={control} aria-label="放大" disabled={view.zoom >= view.limit} onClick={() => move(1.4)}><Plus size={16} /></button>
        {/* 在本地文件页，浏览器会忽略跨文件的 download 并直接离开文章。 */}
        {local
          ? <a className={control} href={src} target="_blank" rel="noopener" aria-label="另开图片" title="另开图片，可右键或长按保存">另开<span className="hidden min-[380px]:inline">图片</span></a>
          : <a className={control} href={src} download={map.city + "-" + map.name + (raw ? "-原图" : "") + ".webp"}>保存</a>}
        <button className={control} aria-label="关闭" onClick={onClose}><X size={16} /></button>
      </nav>
      <div ref={stage} className={"relative min-h-0 flex-1 touch-none overflow-hidden select-none active:cursor-grabbing " + (view.zoom > 1 ? "cursor-grab" : "cursor-zoom-in")}
        onPointerDown={e => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          moved.current = pointers.current.size > 0;
          pointers.current.set(e.pointerId, position(e, e.currentTarget));
        }}
        onPointerMove={e => {
          const points = pointers.current, last = points.get(e.pointerId);
          if (!last) return;
          const p = position(e, e.currentTarget);
          if (!moved.current && Math.hypot(p.x - last.x, p.y - last.y) < 4) return;
          moved.current = true;
          const before = gesture(points);
          points.set(e.pointerId, p);
          const after = gesture(points);
          move(after.distance / Math.max(.01, before.distance), before, after);
        }}
        onPointerUp={e => {
          if (pointers.current.delete(e.pointerId) && !moved.current && !pointers.current.size) {
            move(view.zoom === 1 ? 2 : 0, position(e, e.currentTarget));
          }
        }}
        onLostPointerCapture={e => pointers.current.delete(e.pointerId)}
        onPointerCancel={e => pointers.current.delete(e.pointerId)}>
        <img src={src} alt={raw ? map.name + "高德原图" : map.alt} width={width} height={height} draggable={false}
          className="pointer-events-none absolute top-0 left-0 h-auto max-w-none origin-top-left will-change-transform"
          style={{ transform: "translate(" + view.x + "px," + view.y + "px) scale(" + (view.scale * view.zoom) + ")" }} />
      </div>
    </dialog>, document.body,
  );
}
