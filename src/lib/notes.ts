import { storage } from "./storage";
// 选中一段文字收藏或写备注（点「收藏」或「备注」就地出一行输入框，回车存、Esc 收起）。
// 存在这个浏览器里。页面上靠「原文 + 前后几个字 + 在哪一块」重新找到那段，用浏览器的高亮接口画淡色底，不改页面的 DOM。
// 能划的地方：带 data-note="块名" 的元素里；块里会换内容的（核心地标选了哪处、推荐在哪个页签、详情是哪一项）再用 data-note-sub 标出来。
import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { go } from "@/lib/route";
import { openItem } from "@/lib/ui";
import { MOVED, load } from "@/lib/favs";

export type Mark = {
  id: string; dest: string; kind: "收藏" | "备注";
  quote: string; pre: string; post: string;   // 划的原文和前后各 24 个字；整块写的备注没有原文
  mod: string; sub?: string; where: string;   // 在哪一块；where 是给人看的「核心地标 · 亚龙湾」
  note: string; t: number;
};
const KEY = "december-guide:v1:备注";
const moved = (m: Mark) => (MOVED[m.dest] ? { ...m, dest: MOVED[m.dest] } : m);   // 汕头、潮州合成了潮汕；老版页面没有分状态，换地方就找得回原文
let marks: Mark[] = load<Mark>(KEY).map(moved);
const subs = new Set<() => void>();
const emit = () => { storage.setItem(KEY, JSON.stringify(marks)); subs.forEach((f) => f()); };
addEventListener("storage", (e) => { if (e.key === KEY) { marks = load<Mark>(KEY); subs.forEach((f) => f()); } });   // 另一个标签页改了，这边跟着换
export const useMarks = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => marks);
export function addMark(m: Omit<Mark, "id" | "t">) {
  const x = { ...m, id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now() };
  marks = [...marks, x]; emit(); return x;
}
export function editMark(id: string, note: string) { marks = marks.map((m) => (m.id === id ? { ...m, note } : m)); emit(); }
export function dropMark(id: string) { marks = marks.filter((m) => m.id !== id); emit(); }
export function putBack(m: Mark) { if (!marks.some((x) => x.id === m.id)) { marks = [...marks, m]; emit(); } }
// 按北京时间写（这台电脑是美西时区，直接取本地时间会差 16 小时）
const BJ = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const when = (t: number) => { const g = Object.fromEntries(BJ.formatToParts(t).map((x) => [x.type, x.value])); return `${g.month}-${g.day} ${g.hour}:${g.minute}`; };

const PAD = 24;
const textOf = (root: Node) => { const r = document.createRange(); r.selectNodeContents(root); return r.toString(); };
const sel = (k: string, v: string) => `[${k}="${CSS.escape(v)}"]`;

/** 这条备注所在的那一块（块里分了状态的，就是那个状态的内容）；这会儿不在页面上就是 null */
export function rootOf(m: { mod: string; sub?: string }) {
  const box = document.querySelector<HTMLElement>(sel("data-note", m.mod));
  if (!box || m.sub == null) return box;
  const q = sel("data-note-sub", m.sub);
  return box.matches(q) ? box : box.querySelector<HTMLElement>(q);
}

// 块里第 a 到第 b 个字，变回一个 Range
function rangeAt(root: Node, a: number, b: number) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), r = document.createRange();
  let pos = 0, n: Node | null, started = false;
  while ((n = w.nextNode())) {
    const len = (n as Text).data.length;
    if (!started && a < pos + len) { r.setStart(n, a - pos); started = true; }
    if (started && b <= pos + len) { r.setEnd(n, b - pos); return r; }
    pos += len;
  }
  return null;
}
const back = (a: string, b: string) => { let k = 0; while (k < a.length && k < b.length && a[a.length - 1 - k] === b[b.length - 1 - k]) k++; return k; };
const fwd = (a: string, b: string) => { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };

/** 在页面上找回这段原文：同一句出现几次时，挑前后文对得最多的那处 */
export function locate(m: Mark, cache?: Map<Node, string>) {
  if (!m.quote) return null;
  const root = rootOf(m);
  if (!root) return null;
  let all = cache?.get(root);
  if (all == null) { all = textOf(root); cache?.set(root, all); }
  let best = -1, score = -1;
  for (let i = all.indexOf(m.quote); i >= 0; i = all.indexOf(m.quote, i + 1)) {
    const s = back(all.slice(Math.max(0, i - PAD), i), m.pre) + fwd(all.slice(i + m.quote.length, i + m.quote.length + PAD), m.post);
    if (s > score) { score = s; best = i; }
  }
  return best < 0 ? null : rangeAt(root, best, best + m.quote.length);
}

export type Draft = Omit<Mark, "id" | "t" | "dest" | "kind" | "note"> & { range: Range; host: HTMLElement | null };
/** 把当前选中的文字变成一条待存的记录；没选、选在块外面、跨了两块，都不算 */
export function fromSelection(): Draft | null {
  const s = getSelection();
  if (!s || s.isCollapsed || !s.rangeCount) return null;
  const range = s.getRangeAt(0), quote = range.toString();
  if (quote.trim().length < 2) return null;
  const c = range.commonAncestorContainer, el = c.nodeType === 1 ? (c as Element) : c.parentElement;
  if (!el || el.closest("input, textarea, [data-note-ui]")) return null;
  const box = el.closest<HTMLElement>("[data-note]");
  if (!box) return null;
  const subEl = el.closest<HTMLElement>("[data-note-sub]"), inSub = !!subEl && box.contains(subEl);
  const root = inSub ? subEl! : box;
  const before = document.createRange(); before.setStart(root, 0); before.setEnd(range.startContainer, range.startOffset);
  const a = before.toString().length, all = textOf(root);
  return {
    range: range.cloneRange(), quote, pre: all.slice(Math.max(0, a - PAD), a), post: all.slice(a + quote.length, a + quote.length + PAD),
    mod: box.dataset.note!, sub: inSub ? subEl!.dataset.noteSub : undefined,
    where: [box.dataset.note, inSub ? subEl!.dataset.noteLabel : ""].filter(Boolean).join(" · "),
    host: el.closest<HTMLElement>('[role="dialog"]'),
  };
}

/** 两段 Range 有没有重叠 */
export function overlaps(a: Range, b: Range) {
  try { return a.compareBoundaryPoints(Range.END_TO_START, b) < 0 && a.compareBoundaryPoints(Range.START_TO_END, b) > 0; } catch { return false; }
}

function flash(r: Range) {
  if (!("highlights" in CSS)) return;
  const on = () => CSS.highlights.set("note-flash", new Highlight(r)), off = () => CSS.highlights.delete("note-flash");
  on(); setTimeout(off, 350); setTimeout(on, 600); setTimeout(off, 1900);
}
function flashBox(el: HTMLElement) { el.classList.remove("note-flash-box"); void el.offsetWidth; el.classList.add("note-flash-box"); setTimeout(() => el.classList.remove("note-flash-box"), 1800); }

// 找到原文就滚过去闪一下；被折起来了先让那块展开再找；还是没有就带到那一块
function land(m: Mark, retry: boolean) {
  const r = locate(m);
  if (r) { r.startContainer.parentElement?.scrollIntoView({ behavior: "smooth", block: "center" }); flash(r); return; }
  if (m.quote && retry) { dispatchEvent(new CustomEvent("note-expand", { detail: m.mod })); setTimeout(() => land(m, false), 400); return; }
  const box = rootOf(m) ?? document.querySelector<HTMLElement>(sel("data-note", m.mod));
  if (!box) return;
  box.scrollIntoView({ behavior: "smooth", block: m.quote ? "center" : "start" }); flashBox(box);
}

/** 从边栏点一条：回到那一页、那一块、那个状态，原文闪一下 */
export function gotoMark(m: Mark) {
  const run = () => {
    if (m.mod === "推荐详情" && m.sub) openItem(+m.sub);
    else dispatchEvent(new CustomEvent("note-goto", { detail: m }));
    setTimeout(() => land(m, true), 650);
  };
  if (decodeURIComponent(location.hash.slice(1)) === "/d/" + m.dest) run();
  else { go("/d/" + m.dest); setTimeout(run, 900); }
}

/** 块里有折起来的内容（评价的「展开更多」、没放进推荐的），找原文时让它展开 */
export function useNoteExpand(ref: RefObject<HTMLElement | null>, open: () => void) {
  useEffect(() => {
    const on = (e: Event) => { if (ref.current?.closest(sel("data-note", (e as CustomEvent).detail))) open(); };
    addEventListener("note-expand", on); return () => removeEventListener("note-expand", on);
  }, []);
}
/** 块里会换内容的，听这个回到写备注时的状态 */
export function useNoteGoto(mod: string, restore: (m: Mark) => void) {
  useEffect(() => {
    const on = (e: Event) => { const m = (e as CustomEvent).detail as Mark; if (m.mod === mod) restore(m); };
    addEventListener("note-goto", on); return () => removeEventListener("note-goto", on);
  });
}
