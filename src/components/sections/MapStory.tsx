import { Children, isValidElement, useMemo, useState } from "react";
import { Maximize2 } from "lucide-react";
import Markdown from "react-markdown";
import remarkCjkFriendly from "remark-cjk-friendly";
import type { Dest } from "@/lib/data";
import { MapViewer, type ViewerMap } from "./MapViewer";

export function MapStory({ city, story, preview }: { city: string; story: NonNullable<Dest["mapStory"]>; preview: boolean }) {
  const [view, setView] = useState<ViewerMap | null>(null);

  // 弹窗切换和展开正文时保持原来的图片节点，关闭后焦点仍在刚才那张图。
  const article = useMemo(() => (
    <Markdown remarkPlugins={[remarkCjkFriendly]} components={{
      h1: ({ children }) => <h3>{children}</h3>,
      p: ({ children }) => {
        const nodes = Children.toArray(children);
        const first = nodes[0];
        return nodes.length === 1 && isValidElement<{src?: string}>(first) && first.props.src
          ? <figure>{children}</figure> : <p>{children}</p>;
      },
      img: ({ src, alt }) => {
        const file = decodeURIComponent(src || "");
        const size = story.sizes[file];
        if (!size) return null;
        const [width, height] = size;
        const name = file.replace(/\.png$/, "");
        const [url, clean] = story.files[file];
        return (
          <button type="button" aria-label={"放大看图，" + name} aria-haspopup="dialog"
            className="group relative block w-full cursor-zoom-in rounded-lg outline-1 outline-black/10 sm:rounded-xl"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const u = e.detail ? (e.clientX - r.left) / r.width : 0.5;
              const v = e.detail ? (e.clientY - r.top) / r.height : 0.5;
              setView({ city, name, width, height, u, v, alt: alt || name, src: url, clean });
            }}>
            <img alt={alt} src={url} width={width} height={height} loading="lazy" decoding="async" className="block h-auto w-full rounded-[inherit]" />
            <span className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-lg bg-white/95 text-[#163935] shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:top-3 sm:right-3 sm:size-9 sm:pointer-fine:opacity-0"><Maximize2 className="size-4" /></span>
          </button>
        );
      },
    }}>{story.md}</Markdown>
  ), [city, story]);
  return (
    <article className="map-story mx-auto max-w-[840px]" aria-label={city + "地图讲解"} data-preview={preview || undefined}>
      {article}
      {view && <MapViewer map={view} onClose={() => setView(null)} />}
    </article>
  );
}
