// 页面上的划线层：选中文字浮出「收藏 / 备注」，存过的画淡色底、鼠标停上去看写了什么。整页只挂一个。
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Heart, NotebookPen, CornerDownLeft } from "lucide-react";
import { toast } from "sonner";
import { addMark, dropMark, editMark, fromSelection, locate, overlaps, putBack, useMarks, when, type Draft, type Mark } from "@/lib/notes";
import { useRoute } from "@/lib/route";
import { cn } from "@/lib/utils";

const HL = "highlights" in CSS;
const PH = { 收藏: "可选：为什么有用，回车收下", 备注: "写下想法：哪里不对、要核实、别的，回车存下" } as const;
const short = (s: string, n = 28) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n) + "…" : t; };

export function NoteLayer() {
  const route = useRoute(), marks = useMarks();
  const dest = route.startsWith("/d/") ? route.slice(3) : null;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [mode, setMode] = useState<null | Mark["kind"]>(null);
  const [text, setText] = useState("");
  const [edit, setEdit] = useState<Mark | null>(null);
  const [tip, setTip] = useState<{ m: Mark; r: DOMRect } | null>(null);
  const [, setTick] = useState(0);
  const painted = useRef<{ m: Mark; r: Range }[]>([]);
  const live = useRef({ marks, dest });
  live.current = { marks, dest };
  const close = () => { setDraft(null); setMode(null); setText(""); setEdit(null); };

  // 把这一页存过的画出来；页面内容一变（换地标、换页签、打开详情）就重找一遍
  useEffect(() => {
    if (!HL) return;
    let t = 0;
    const paint = () => {
      const fav = new Highlight(), memo = new Highlight(), list: { m: Mark; r: Range }[] = [], cache = new Map<Node, string>();
      for (const m of live.current.marks) {
        if (m.dest !== live.current.dest || !m.quote) continue;
        const r = locate(m, cache);
        if (r) { (m.kind === "收藏" ? fav : memo).add(r); list.push({ m, r }); }
      }
      CSS.highlights.set("note-fav", fav); CSS.highlights.set("note-memo", memo); painted.current = list;
    };
    const skip = (n: Node) => !!(n.nodeType === 1 ? (n as Element) : n.parentElement)?.closest(".amap-container, [data-note-ui], [data-sonner-toaster]");
    const mo = new MutationObserver((rs) => { if (rs.every((r) => skip(r.target))) return; clearTimeout(t); t = window.setTimeout(paint, 150); });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    paint();
    return () => { mo.disconnect(); clearTimeout(t); };
  }, [marks, dest]);

  // 选完松开鼠标：在块里就浮出按钮；点到别处就收起
  useEffect(() => {
    const up = (e: MouseEvent) => {
      if ((e.target as Element)?.closest?.("[data-note-ui]")) return;
      setTimeout(() => {
        const d = live.current.dest ? fromSelection() : null;
        setMode(null); setText(""); setEdit(null); setDraft(d);
      }, 0);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    // 在可点的卡片里拖选文字，松手时别把卡片打开
    const click = (e: MouseEvent) => {
      const s = getSelection(), t = e.target as Element;
      if (!s || s.isCollapsed || !s.anchorNode || t?.closest?.("[data-note-ui]")) return;
      if (t.contains(s.anchorNode)) { e.stopPropagation(); e.preventDefault(); }
    };
    const scroll = () => setTick((x) => x + 1);
    document.addEventListener("mouseup", up); document.addEventListener("keydown", key); document.addEventListener("click", click, true);
    addEventListener("scroll", scroll, true);
    return () => { document.removeEventListener("mouseup", up); document.removeEventListener("keydown", key); document.removeEventListener("click", click, true); removeEventListener("scroll", scroll, true); };
  }, []);
  useEffect(close, [route]);

  // 选着的那段，输入框抢走焦点以后也留一层底色
  useEffect(() => {
    if (!HL) return;
    if (draft) CSS.highlights.set("note-pending", new Highlight(draft.range)); else CSS.highlights.delete("note-pending");
  }, [draft]);

  // 鼠标停在划过的字上：浮一张小条，写着是收藏还是备注、写了什么
  useEffect(() => {
    let raf = 0, cur: string | null = null;
    const move = (e: MouseEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        let hit: { m: Mark; r: DOMRect } | null = null;
        for (const p of painted.current) {
          const rect = [...p.r.getClientRects()].find((b) => e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom);
          if (rect) { hit = { m: p.m, r: rect }; break; }
        }
        const id = hit ? hit.m.id + Math.round(hit.r.top) : null;
        if (id !== cur) { cur = id; setTip(hit); }
      });
    };
    addEventListener("mousemove", move); return () => { removeEventListener("mousemove", move); cancelAnimationFrame(raf); };
  }, []);

  const hits = draft ? painted.current.filter((p) => overlaps(draft.range, p.r)).map((p) => p.m) : [];
  const favHit = hits.find((m) => m.kind === "收藏"), memoHit = hits.find((m) => m.kind === "备注");
  function open(k: Mark["kind"]) {
    if (k === "备注" && memoHit) { setEdit(memoHit); setText(memoHit.note); }
    setMode(k);
  }
  function unfav(m: Mark) {
    dropMark(m.id); close(); getSelection()?.removeAllRanges();
    toast("拿掉了这段收藏", { description: short(m.quote), action: { label: "撤销", onClick: () => putBack(m) } });
  }
  function save() {
    if (!draft || !mode || !dest) return;
    const note = text.trim();
    if (edit) {
      if (note) { editMark(edit.id, note); toast("改好了", { description: edit.where }); }
      else { dropMark(edit.id); toast("删掉了这条备注", { action: { label: "撤销", onClick: () => putBack(edit) } }); }
    } else {
      if (mode === "备注" && !note) return;
      const { range, host, ...d } = draft;
      addMark({ ...d, dest, kind: mode, note });
      toast(mode === "收藏" ? "收进了「我的收藏」" : "记下了", { description: mode === "收藏" ? `摘录 · ${short(d.quote)}` : d.where });
    }
    close(); getSelection()?.removeAllRanges();
  }

  // 浮条放在选中那段的正上方；太靠顶（被顶栏挡）就放到下面。选在详情弹窗里的，挂进弹窗（弹窗会把焦点和点击都圈在里面）
  let bar = null;
  if (draft) {
    const r = draft.range.getBoundingClientRect(), base = draft.host?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth };
    const below = r.top < 130, half = Math.min(mode ? 225 : 95, base.width / 2 - 8);   // 浮条半宽：没展开约 190，展开带输入框约 450；左右不出边（弹窗会裁掉）
    const cx = Math.max(half + 8, Math.min(base.width - half - 8, r.left - base.left + r.width / 2));
    bar = createPortal(
      <div data-note-ui data-note-bar onMouseDown={(e) => { if (!(e.target as Element).closest("input")) e.preventDefault(); }}
        style={{ position: draft.host ? "absolute" : "fixed", left: cx, top: (below ? r.bottom + 10 : r.top - 10) - base.top }}
        className={cn("z-[400] -translate-x-1/2", !below && "-translate-y-full")}>
        <motion.div initial={{ opacity: 0, y: below ? -4 : 4, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.16 }}
          className="flex items-center gap-0.5 whitespace-nowrap rounded-full bg-ink p-1 text-[13.5px] font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,.25)]">
          {!mode ? (
            <>
              <button type="button" onClick={() => (favHit ? unfav(favHit) : open("收藏"))} aria-pressed={!!favHit}
                className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 hover:bg-white/15">
                <Heart className={cn("size-4", favHit && "text-heart")} fill={favHit ? "currentColor" : "none"} />{favHit ? "已收藏" : "收藏"}
              </button>
              <i className="h-4 w-px bg-white/20" />
              <button type="button" onClick={() => open("备注")} className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 hover:bg-white/15">
                <NotebookPen className={cn("size-4", memoHit && "text-sky-300")} />{memoHit ? "改备注" : "备注"}
              </button>
            </>
          ) : (
            <>
              <span className={cn("ml-1 inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12.5px]", mode === "收藏" ? "bg-heart" : "bg-sky-600")}>
                {mode === "收藏" ? <Heart className="size-3.5" fill="currentColor" /> : <NotebookPen className="size-3.5" />}{edit ? "改备注" : mode}
              </span>
              <input autoFocus value={text} onChange={(e) => setText(e.target.value.slice(0, 500))} placeholder={edit ? "改好回车；清空回车就删掉" : PH[mode]}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } else if (e.key === "Escape") { e.preventDefault(); close(); } }}
                className="h-8 w-[300px] bg-transparent px-2 text-[13.5px] font-normal outline-none placeholder:text-white/45" />
              <button type="button" onClick={save} disabled={mode === "备注" && !edit && !text.trim()} aria-label="存下"
                className="grid size-8 place-items-center rounded-full bg-white text-ink transition-opacity disabled:opacity-30"><CornerDownLeft className="size-4" /></button>
            </>
          )}
        </motion.div>
      </div>,
      draft.host ?? document.body,
    );
  }

  return (
    <>
      {bar}
      {tip && !draft && createPortal(
        <div data-note-ui className="pointer-events-none fixed z-[400] max-w-[300px] -translate-y-full rounded-xl bg-ink px-3 py-2 text-[12.5px] leading-relaxed text-white shadow-xl"
          style={{ left: Math.min(tip.r.left, innerWidth - 320), top: tip.r.top - 8 }}>
          <div className="flex items-center gap-1.5 text-[11.5px] text-white/60">
            <span className={cn("rounded px-1.5 font-bold text-white", tip.m.kind === "收藏" ? "bg-heart" : "bg-sky-600")}>{tip.m.kind}</span><span className="num">{when(tip.m.t)}</span>
          </div>
          {tip.m.note && <div className="mt-1 whitespace-pre-wrap">{tip.m.note}</div>}
        </div>,
        document.body,
      )}
    </>
  );
}
