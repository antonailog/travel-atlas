import { previewPhoto } from "@/lib/photos";
// 概览：Gemini 读完收集到的所有素材后写的 Markdown。图写成 ![说明](图:编号)，视频写成 [说明](视频:编号)，这里换成真图和播放卡。
import { useMemo, useState, Children, isValidElement, type ReactNode } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkCjkFriendly from "remark-cjk-friendly";
import { ArrowDown, Play } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { Section, Lightbox, VideoModal, SourceIcon } from "@/components/ui/bits";
import { cn } from "@/lib/utils";
import { useNoteGoto } from "@/lib/notes";
import type { Asset, Dest } from "@/lib/data";
import { MapStory } from "./MapStory";

// 连着的几张图并成一段，好排成一行
const dec = (u: unknown) => { try { return decodeURIComponent(String(u ?? "")); } catch { return String(u ?? ""); } };
const groupImages = (md: string) => md.replace(/(!\[[^\]]*\]\(图:[^)]+\))\s*\n\s*\n(?=!\[[^\]]*\]\(图:)/g, "$1 ");

export function Overview({ city, story, md, assets, revised }: { city: string; story?: Dest["mapStory"]; revised?: boolean; md: string; assets: Record<string, Asset> }) {
  const [lb, setLb] = useState<number | null>(null);
  const [open, setOpen] = useState(false);   // 概览很长：先露开头，想看全再展开
  useNoteGoto("概览", () => setOpen(true));   // 从备注跳回来：原文可能在折起来的后半段
  const imgs = useMemo(() => [...md.matchAll(/!\[([^\]]*)\]\(图:([^)]+)\)/g)].map((m) => ({ id: m[2], cap: m[1], src: (assets[m[2]] as any)?.src })).filter((x) => x.src), [md, assets]);
  const text = useMemo(() => groupImages(md), [md]);

  // p 收到的孩子是还没渲染的 img、a 元素，按地址前缀认出是不是图和视频
  const isMedia = (c: ReactNode) => isValidElement(c) && (dec((c.props as any).src).startsWith("图:") || dec((c.props as any).href).startsWith("视频:"));
  const tip = revised ? "概览根据当地调研、住宿挂牌价、评论和影像整理，具体来源和查询日期见各项详情。" : "原攻略由 Gemini 根据当地调研、评论和影像素材起草，具体来源见推荐项详情。";
  const skipMaps = () => {
    setOpen(true);
    requestAnimationFrame(() => {
      const guide = document.getElementById("overview-guide");
      guide?.focus({ preventScroll: true });
      guide?.scrollIntoView();
    });
  };
  return (
    <Section id="s-overview" title="概览" sub={story ? <>{Object.keys(story.sizes).length} 张高德地图<span className="hidden sm:inline">，点图放大看原图</span></> : "3 分钟摸清城市格局、玩法和避坑底线"}
      tip={(story ? "地图为高德 2D 截图，地标另加标注。Gemini 读图起草，逐图校订。区界仅辅助认路，路线和班次出发前再查。" : "") + tip}
      right={story && <button type="button" onClick={skipMaps} className="inline-flex items-center gap-1 text-sm font-semibold text-[#075a54] hover:underline">直接看攻略<ArrowDown className="size-4" /></button>}>
      <div className={cn("relative", !story && !open && "max-h-[1500px] overflow-hidden")}>
      {story && <MapStory city={city} story={story} preview={!open} />}
      <article id="overview-guide" tabIndex={-1} hidden={!!story && !open}
        className={cn("prose-ov mx-auto scroll-mt-20 focus:outline-none", story ? "mt-10 max-w-[840px] border-t border-line pt-5" : "max-w-[780px]")}>
        <Markdown
          remarkPlugins={[remarkGfm, remarkCjkFriendly]}
          urlTransform={(u) => u}
          components={{
            p: ({ children }) => {
              const kids = Children.toArray(children).filter((c) => !(typeof c === "string" && !c.trim()));
              if (kids.length && kids.every(isMedia)) return <div className={kids.length > 1 ? "my-4 grid grid-cols-2 gap-3" : "my-4"}>{kids}</div>;
              return <p>{children}</p>;
            },
            img: ({ src, alt }) => {
              const id = dec(src).replace(/^图:/, ""), a = assets[id] as any, i = imgs.findIndex((x) => x.id === id);
              if (!a?.src) return null;
              return (
                <figure data-media={true} className="group m-0 cursor-zoom-in overflow-hidden rounded-2xl bg-soft" onClick={() => setLb(i)}>
                  <img src={previewPhoto(a.src)} decoding="async" alt={alt} loading="lazy" className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  {alt && <figcaption className="px-3 py-2 text-[13px] leading-snug text-mute">{alt}</figcaption>}
                </figure>
              );
            },
            a: ({ href, children }) => {
              if (!dec(href).startsWith("视频:")) return <span>{children}<SourceIcon href={/^https?:\/\//.test(href ?? "") ? href : null} label="打开来源" className="-my-1 align-middle" /></span>;   // 只放网页链接
              const id = dec(href).slice(3), a = assets[id] as any;
              if (!a) return null;
              return (
                <VideoModal v={{ platform: a.platform, id }}>
                  <button data-media={true} type="button"
                    className="group my-3 flex w-full items-center gap-4 rounded-2xl bg-soft p-2.5 text-left transition hover:bg-slate-100">
                    <span className="relative h-[92px] w-[132px] shrink-0 overflow-hidden rounded-xl bg-slate-800">
                      {a.cover && <img src={previewPhoto(a.cover)} decoding="async" loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />}
                      <span className="absolute inset-0 grid place-items-center bg-black/20"><span className="grid size-9 place-items-center rounded-full bg-white/90 text-ink"><Play className="ml-0.5 size-4" fill="currentColor" /></span></span>
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold leading-snug">{children}</span>
                      <span className="mt-1 block text-[12.5px] text-faint">{a.platform}</span>
                    </span>
                  </button>
                </VideoModal>
              );
            },
          }}
        >
          {text}
        </Markdown>
      </article>
      {!story && !open && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-paper to-transparent" />}
      </div>
      <div className="mt-5 flex justify-center">
        <button type="button" aria-expanded={open} onClick={() => { setOpen((v) => !v); if (open) document.getElementById("s-overview")?.scrollIntoView({ behavior: "smooth" }); }}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-soft px-5 text-[14px] font-semibold hover:bg-slate-200/70">
          {open ? "收起概览" : "展开全部概览"}<ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      <Lightbox list={imgs} index={lb} onClose={() => setLb(null)} />
    </Section>
  );
}
