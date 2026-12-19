// 出行判断（12-16 起）：Gemini 根据本页材料辅助整理，结构每个地方由它自己定。
// 文里的 [r12, r40] 变成小标记，点开看评论原话、能回原帖。
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkCjkFriendly from "remark-cjk-friendly";
import { Popover } from "radix-ui";
import { Quote } from "lucide-react";
import { Hint, Section } from "@/components/ui/bits";
import { openItem } from "@/lib/ui";
import { itemName } from "@/lib/favs";
import { RvBubble } from "@/components/sections/ReviewKit";
import type { Dest, RV } from "@/lib/data";

function Ref({ ids, rv }: { ids: string[]; rv: Record<string, RV> }) {
  const list = ids.map((id) => rv[id]).filter(Boolean);
  if (!list.length) return null;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="mx-0.5 inline-flex h-[22px] translate-y-[-2px] items-center gap-0.5 rounded-full bg-soft px-1.5 align-middle text-[11.5px] font-semibold text-mute ring-1 ring-black/5 hover:bg-ink hover:text-white" aria-label={`看 ${list.length} 条评论原话`}>
          <Quote className="size-3" />{list.length}
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="top" sideOffset={8} collisionPadding={{ top: 76, bottom: 16, left: 16, right: 16 }}
          className="z-[45] max-h-[min(52vh,var(--radix-popover-content-available-height))] w-[420px] space-y-2 overflow-y-auto rounded-2xl bg-soft p-3 shadow-2xl outline-none">
          {list.map((r) => <RvBubble key={r.id} r={r} />)}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function ItemChip({ name, onOpen }: { name: string; onOpen: () => void }) {
  return (
    <Hint text="打开这一项的详情">
      <button type="button" onClick={onOpen} className="mx-0.5 rounded-md bg-sky-50 px-1.5 py-0.5 font-semibold text-sky-800 transition-colors hover:bg-sky-100">{name}</button>
    </Hint>
  );
}

export function JudgeAI({ d }: { d: Dest }) {
  // 文里「名字」认成推荐项：全名都认；短名只在全页只有一项叫这个名字时认（同名分店不乱指）
  const byName = new Map<string, number>(), used = new Set<string>(), n = new Map<string, number>();
  (d.items ?? []).forEach((x) => n.set(x.名字, (n.get(x.名字) ?? 0) + 1));
  (d.items ?? []).forEach((x) => { byName.set(x.全名, x.i); if (n.get(x.名字) === 1) byName.set(x.名字, x.i); });
  const md = d.judgeMd!
    .replace(/\[\s*(r\d+(?:\s*[,，、]\s*r\d+)*)\s*\]/g, (_, ids: string) => `[${ids.replace(/\s/g, "")}](#ref)`)
    .replace(/「([^」\n]{2,40})」/g, (m, name: string) => {
      if (!byName.has(name) || used.has(name)) return byName.has(name) ? `「${name}」` : m;
      used.add(name); const it = d.items!.find((x) => x.i === byName.get(name))!;
      return `[${itemName(d, it)}](#item-${it.i})`;   // 显示短名（同名分店才用全名），不把调研里带括号注释的全名原样露出来
    });
  return (
    <Section id="s-judge" title="出行判断" sub="玩法建议、取舍和避坑提醒"
      tip={d.itemMeta?.住宿对照 ? "根据当地情况、实查房型和旅行者的经历整理。点小标记可看原话和出处。" : "Gemini 读完这一页的全部材料（深度调研、各地标的评论、推荐项）后写的；小标记点开是它依据的评论原话。"}>
      <div className="prose-judge max-w-[900px]">
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkCjkFriendly]} urlTransform={(u) => u}
          components={{ a: ({ href, children }) => href === "#ref" ? <Ref ids={String(children).split(/[,，、]/)} rv={d.rv!} />
            : href?.startsWith("#item-") ? <ItemChip name={String(children)} onOpen={() => openItem(+href.slice(6))} /> : <span>{children}</span> }}>
          {md}
        </ReactMarkdown>
      </div>
    </Section>
  );
}
