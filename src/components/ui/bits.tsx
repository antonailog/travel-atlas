import { previewPhoto } from "@/lib/photos";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog, Popover, Tooltip } from "radix-ui";
import { Heart, X, ChevronLeft, ChevronRight, ArrowUpRight, NotebookPen } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { isFav, toggleFav, useFavs, type Fav } from "@/lib/favs";
import { addMark, useMarks } from "@/lib/notes";
import { useRoute } from "@/lib/route";

/* 触屏点按展开说明，鼠标保留悬停。 */
export function Tip({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  if (matchMedia("(pointer: coarse)").matches) {
    return (
      <Popover.Root>
        <Popover.Trigger type="button" aria-label={text} className={cn("guide-tip ml-1 inline-grid size-6 shrink-0 place-items-center rounded-full border border-faint text-xs font-bold text-mute", className)}>!</Popover.Trigger>
        <Popover.Portal>
          <Popover.Content sideOffset={8} collisionPadding={12} className="z-[300] max-w-[min(320px,88vw)] rounded-xl bg-ink px-4 py-3 text-sm leading-relaxed text-white shadow-lg">
            {text}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  }
  return (
    <Tooltip.Provider delayDuration={120}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button type="button" aria-label={text} className={cn("ml-1.5 inline-grid size-[17px] place-items-center rounded-full border-[1.5px] border-faint text-[11px] font-bold leading-none text-faint align-[2px] hover:border-ink hover:text-ink", className)}>!</button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content sideOffset={6} className="z-[300] max-w-[340px] rounded-xl bg-ink px-3 py-2 text-[12.5px] leading-relaxed text-white shadow-xl data-[state=delayed-open]:animate-in">
            {text}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

/* 悬停出一行小字的通用提示 */
export function Hint({ text, children }: { text: string; children: ReactNode }) {
  return (
    <Tooltip.Provider delayDuration={150}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content sideOffset={6} className="z-[300] max-w-[300px] rounded-lg bg-ink px-2.5 py-1.5 text-[12px] leading-relaxed text-white shadow-lg">{text}</Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}

/* 跳回原帖：一个小图标，悬停写出是哪儿。全站不用「文字 + 箭头」的链接 */
export function SourceIcon({ href, label, className }: { href?: string | null; label?: string; className?: string }) {
  if (!href) return null;
  return (
    <Hint text={label || "打开原帖"}>
      <a href={href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} aria-label={label || "打开原帖"}
        className={cn("inline-grid size-7 shrink-0 place-items-center rounded-full text-faint transition hover:bg-black/[.06] hover:text-ink", className)}>
        <ArrowUpRight className="size-4" strokeWidth={2.2} />
      </a>
    </Hint>
  );
}

/* 收藏按钮：弹一下；收藏时把图「飞」进右边收藏栏 */
export function HeartButton({ item, size = "md", className, label = true }: { item: Fav; size?: "sm" | "md"; className?: string; label?: boolean }) {
  useFavs();
  const on = isFav(item.id);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <motion.button
      ref={ref}
      type="button"
      whileTap={{ scale: 0.86 }}
      animate={on ? { scale: [1, 1.22, 1] } : { scale: 1 }}
      transition={{ type: "spring", stiffness: 520, damping: 14 }}
      onClick={(e) => {
        e.stopPropagation();
        const card = ref.current?.closest("[data-fav-src]") as HTMLElement | null;
        const added = toggleFav(item, (card ?? ref.current!)?.getBoundingClientRect());
        toast(added ? `收进了「我的收藏」` : "从收藏里拿掉了", { description: item.name, duration: 1600 });
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold shadow-sm transition-colors",
        size === "sm" ? "size-8" : label ? "h-9 px-3.5 text-[13.5px]" : "size-9",
        on ? "bg-heart text-white" : "bg-white/95 text-ink ring-1 ring-black/5 hover:text-heart",
        className,
      )}
      aria-pressed={on}
      aria-label={on ? "取消收藏" : "收藏"}
    >
      <Heart className={cn(size === "sm" ? "size-4" : "size-[17px]")} fill={on ? "currentColor" : "none"} strokeWidth={2.2} />
      {label && size !== "sm" && (on ? "已收藏" : "收藏")}
    </motion.button>
  );
}

/* 分区：滚到眼前时渐入。整块能划线写备注（data-note 是块名），标题旁的笔能给整块写一句 */
export function Section({ id, title, sub, tip, right, children, className }: { id?: string; title: string; sub?: ReactNode; tip?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <motion.section
      id={id}
      data-note={title}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -60px 0px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn("scroll-mt-20 rounded-[22px] bg-paper p-7", className)}
    >
      <div className="section-title mb-5 flex flex-wrap items-end gap-x-3 gap-y-2">
        <h2 className="text-[22px] font-extrabold tracking-wide">{title}</h2>
        {sub && <span className="pb-0.5 text-[14px] text-faint">{sub}</span>}
        {tip && <Tip text={tip} className="mb-1" />}
        <BlockNote mod={title} />
        {right && <div className="ml-auto">{right}</div>}
      </div>
      {children}
    </motion.section>
  );
}

/* 给整块写一句备注（比如「天气这块：12-29 以后看晴天再定」）。块里已经有备注时，笔变蓝、带条数 */
function BlockNote({ mod }: { mod: string }) {
  const route = useRoute(), marks = useMarks();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  if (!route.startsWith("/d/")) return null;
  const dest = route.slice(3), n = marks.filter((m) => m.dest === dest && m.mod === mod && m.kind === "备注").length;
  const save = () => {
    const t = text.trim();
    if (!t) return;
    addMark({ dest, kind: "备注", quote: "", pre: "", post: "", mod, where: mod, note: t });
    setText(""); setOpen(false);
    toast("记下了", { description: `${mod} · 整块` });
  };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Hint text={`给「${mod}」整块写一句备注`}>
        <Popover.Trigger asChild>
          <button type="button" aria-label={`给「${mod}」整块写备注`}
            className={cn("mb-0.5 inline-flex h-7 items-center gap-1 rounded-full px-1.5 text-[12px] font-bold transition-colors", n ? "bg-sky-50 text-sky-700 hover:bg-sky-100" : "text-faint hover:bg-soft hover:text-ink")}>
            <NotebookPen className="size-4" />{n > 0 && <span className="num">{n}</span>}
          </button>
        </Popover.Trigger>
      </Hint>
      <Popover.Portal>
        <Popover.Content data-note-ui side="bottom" align="start" sideOffset={6} onCloseAutoFocus={(e) => e.preventDefault()} className="z-[60] w-[340px] rounded-2xl bg-white p-3 shadow-[0_16px_40px_rgba(0,0,0,.14)] ring-1 ring-black/5 outline-none">
          <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-bold text-mute"><NotebookPen className="size-3.5" />{mod} · 整块</div>
          <textarea autoFocus rows={3} value={text} onChange={(e) => setText(e.target.value.slice(0, 500))} placeholder="对这一块的想法，回车存下"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } }}
            className="w-full resize-none rounded-xl bg-soft px-3 py-2.5 text-[14px] leading-relaxed outline-none placeholder:text-faint" />
          <div className="mt-2 flex justify-end">
            <button type="button" onClick={save} disabled={!text.trim()} className="h-8 rounded-full bg-ink px-4 text-[13px] font-bold text-white transition-opacity disabled:opacity-30">存下</button>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/* 大图浏览：左右键翻，Esc 关 */
export function Lightbox({ list, index, onClose }: { list: { src: string; cap?: string }[]; index: number | null; onClose: () => void }) {
  const [i, setI] = useState(index ?? 0);
  useEffect(() => { if (index != null) setI(index); }, [index]);
  useEffect(() => {
    if (index == null) return;
    const on = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") setI((x) => (x - 1 + list.length) % list.length); if (e.key === "ArrowRight") setI((x) => (x + 1) % list.length); };
    addEventListener("keydown", on); return () => removeEventListener("keydown", on);
  }, [index, list.length]);
  const cur = list[i];
  return (
    <Dialog.Root open={index != null} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-0 z-[201] grid place-items-center outline-none" aria-describedby={undefined}
          onClick={(e) => { e.stopPropagation(); if (!(e.target as Element).closest("img, button")) onClose(); }}>   {/* 点图片和按钮以外的地方就退出；不往外冒，免得把画廊也关了 */}
          <Dialog.Title className="sr-only">大图</Dialog.Title>
          <AnimatePresence mode="wait">
            {cur && (
              <motion.figure key={cur.src} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.22 }} className="m-0 flex max-w-[86vw] flex-col items-center gap-3">
                <img src={cur.src} className="max-h-[80vh] max-w-[86vw] rounded-2xl object-contain" />
                {cur.cap && <figcaption className="max-w-[70vw] text-center text-[13.5px] text-white/80">{cur.cap}</figcaption>}
              </motion.figure>
            )}
          </AnimatePresence>
          <div className="absolute top-5 left-1/2 -translate-x-1/2 rounded-full bg-white/15 px-3 py-1 text-[13px] text-white num">{i + 1} / {list.length}</div>
          <button onClick={() => setI((x) => (x - 1 + list.length) % list.length)} className="absolute left-6 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronLeft /></button>
          <button onClick={() => setI((x) => (x + 1) % list.length)} className="absolute right-6 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ChevronRight /></button>
          <Dialog.Close className="absolute right-6 top-5 grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><X /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* 图集画廊：整屏铺开全部照片（瀑布流），往下滚就能扫完，点一张放大看 */
export function Gallery({ list, open, onClose, title }: { list: { src: string; cap?: string }[]; open: boolean; onClose: () => void; title: string }) {
  const [lb, setLb] = useState<number | null>(null);
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[190] bg-bg" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[191] overflow-y-auto outline-none"
          onClick={(e) => { if (!(e.target as Element).closest("img, button")) onClose(); }}>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
            <div className="sticky top-0 z-10 flex items-center gap-3 bg-bg/90 px-10 py-4 backdrop-blur">
              <Dialog.Title className="text-[20px] font-extrabold">{title}</Dialog.Title>
              <span className="text-[14px] text-faint num">{list.length} 张</span>
              <Dialog.Close className="ml-auto grid size-10 place-items-center rounded-full bg-paper shadow-sm ring-1 ring-black/5 hover:bg-soft" aria-label="关上图集"><X className="size-5" /></Dialog.Close>
            </div>
            <div className="mx-auto max-w-[1360px] columns-4 gap-3 px-10 pb-12">
              {list.map((x, i) => (
                <button key={x.src} type="button" onClick={() => setLb(i)} className="group mb-3 block w-full break-inside-avoid overflow-hidden rounded-2xl bg-slate-200 text-left">
                  <img src={previewPhoto(x.src)} decoding="async" loading="lazy" className="w-full transition-transform duration-500 group-hover:scale-[1.03]" />
                  {x.cap && <div className="bg-paper px-3 py-2 text-[13px] text-mute">{x.cap}</div>}
                </button>
              ))}
            </div>
          </motion.div>
          <Lightbox list={list} index={lb} onClose={() => setLb(null)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* 弹层自己管理开关，避免播放时重新挂载概览正文，丢掉原来的滚动锚点。 */
export function VideoModal({ v, children }: { v: { kind?: string; platform?: string; id: string; href?: string }; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const scrollTop = useRef(0);
  const isB = (v.kind ?? v.platform) === "B站";
  const id = v.id.replace(/^v/, "");
  const src = isB ? `https://player.bilibili.com/player.html?bvid=${id}&autoplay=1&danmaku=0&high_quality=1` : `https://open.douyin.com/player/video?vid=${id}&autoplay=1`;
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild ref={trigger} onClick={() => { scrollTop.current = window.scrollY; }}>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-0 z-[201] grid place-items-center outline-none" aria-describedby={undefined}
          onOpenAutoFocus={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).focus({ preventScroll: true }); }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (!trigger.current?.isConnected) return;
            trigger.current.focus({ preventScroll: true });
            if (window.scrollY !== scrollTop.current) window.scrollTo({ top: scrollTop.current, behavior: "instant" });
          }}
          onClick={(e) => { e.stopPropagation(); if (!(e.target as Element).closest("iframe, a, button")) setOpen(false); }}>
          <Dialog.Title className="sr-only">播放视频</Dialog.Title>
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 24 }}>
            <iframe src={src} allow="autoplay; fullscreen" allowFullScreen referrerPolicy="unsafe-url"
              className={cn("rounded-2xl bg-black", isB ? "h-[540px] w-[960px]" : "h-[min(86vh,820px)] aspect-[9/20]")} />
          </motion.div>
          <Hint text={`在${isB ? "B 站" : "抖音"}打开`}>
            <a href={v.href || (isB ? `https://www.bilibili.com/video/${id}` : `https://www.douyin.com/video/${id}`)} target="_blank" rel="noopener noreferrer" aria-label="在原平台打开"
              className="absolute right-20 top-5 grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><ArrowUpRight /></a>
          </Hint>
          <Dialog.Close aria-label="关闭视频" className="absolute right-6 top-5 grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><X /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/* 飞进收藏栏的小图 */
export function FlyLayer() {
  const [flies, setFlies] = useState<{ id: number; img: string; from: DOMRect; to: DOMRect }[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const { img, from } = (e as CustomEvent).detail;
      const target = document.getElementById("fav-target")?.getBoundingClientRect();
      if (!target) return;
      const id = Date.now() + Math.random();
      setFlies((f) => [...f, { id, img, from, to: target }]);
      setTimeout(() => setFlies((f) => f.filter((x) => x.id !== id)), 900);
    };
    addEventListener("fav-fly", on); return () => removeEventListener("fav-fly", on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-0 z-[150]">
      {flies.map((f) => {
        const s = Math.min(1, 140 / Math.max(f.from.width, 1));
        return (
          <motion.img key={f.id} src={f.img}
            initial={{ x: f.from.left + f.from.width / 2 - 60, y: f.from.top + f.from.height / 2 - 45, width: 120, height: 90, opacity: 0.95, scale: s * 1.2, borderRadius: 14 }}
            animate={{ x: f.to.left + f.to.width / 2 - 20, y: f.to.top + f.to.height / 2 - 15, width: 40, height: 30, opacity: 0.35, scale: 1, borderRadius: 8 }}
            transition={{ duration: 0.75, ease: [0.5, 0, 0.2, 1] }}
            className="absolute left-0 top-0 object-cover shadow-xl" />
        );
      })}
    </div>
  );
}
