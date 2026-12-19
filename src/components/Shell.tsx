import { previewPhoto } from "@/lib/photos";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Popover } from "radix-ui";
import { List, Heart, X, ArrowRight, Copy, Check, PanelRightClose, MapPin, BedDouble, Utensils, Compass, Waves, BookOpen, NotebookPen, Pencil } from "lucide-react";
import { toast } from "sonner";
import { SITE } from "@/lib/data";
import { openItem } from "@/lib/ui";
import { CATS, clearFav, favCat, setSide, useFavs, useSide, type Fav } from "@/lib/favs";
import { dropMark, editMark, gotoMark, putBack, useMarks, when, type Mark } from "@/lib/notes";
import { Hint } from "@/components/ui/bits";
import { go, useRoute } from "@/lib/route";
import { cn } from "@/lib/utils";

// 菜单只列当前页面实际渲染的章节，轻量版和深度版各自保留原来的顺序。
function MobileMenu({ city }: { city: string }) {
  const [links, setLinks] = useState<{ id: string; title: string }[]>([]);
  function collect() {
    setLinks(Array.from(document.querySelectorAll<HTMLElement>("main section[id^='s-']"), (section) => ({
      id: section.id, title: section.querySelector("h2")?.textContent ?? "",
    })).filter((link) => link.title));
  }
  return (
    <Popover.Root onOpenChange={(open) => { if (open) collect(); }}>
      <Popover.Trigger className="guide-menu inline-flex h-10 items-center gap-1 rounded-full px-2 text-sm font-semibold" aria-label={city ? "章节目录" : "浏览清单"}>
        <List className="size-4" />{city ? "目录" : "清单"}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content aria-label="旅行指南导航" align="end" sideOffset={8} collisionPadding={12}
          className="guide-links z-[90] w-64 overflow-y-auto rounded-2xl bg-white p-3 text-sm shadow-xl ring-1 ring-black/10"
          onCloseAutoFocus={(event) => event.preventDefault()}>
          {city && <>
            <Popover.Close className="col-span-2 h-10 text-left font-bold" onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}>{city} · 回到开头 ↑</Popover.Close>
            <Popover.Close className="rounded-xl bg-soft px-1 py-3" onClick={() => {
              document.querySelector('main [data-note="速览"]')?.scrollIntoView({ behavior: "instant", block: "start" });
            }}>速览</Popover.Close>
            {links.map(({ id, title }) => <Popover.Close key={id} className="rounded-xl bg-soft px-1 py-3" onClick={() => {
              document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "instant" });
            }}>{title}</Popover.Close>)}
          </>}
          <Popover.Close className="inline-flex h-11 items-center justify-center gap-1 rounded-xl bg-rose-50" onClick={() => setSide("收藏")}><Heart className="size-4 text-heart" />收藏夹</Popover.Close>
          <Popover.Close className="inline-flex h-11 items-center justify-center gap-1 rounded-xl bg-sky-50" onClick={() => setSide("备注")}><NotebookPen className="size-4 text-sky-600" />备注</Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function TopBar() {
  const route = useRoute();
  const favs = useFavs(), marks = useMarks();
  const n = favs.length + marks.filter((m) => m.kind === "收藏").length;
  return (
    <header className="sticky top-0 z-50 flex h-[60px] items-center gap-4 border-b border-black/[.06] bg-white/85 px-6 backdrop-blur-xl">
      <button onClick={() => go("/")} className="text-[18px] font-black tracking-wider">十二月旅行指南</button>
      <span className="flex-1" />
      {route !== "/fav" && <MobileMenu key={route} city={route.startsWith("/d/") ? route.slice(3) : ""} />}
      <button aria-label="我的收藏" onClick={() => go("/fav")} className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-[14px] font-semibold text-ink ring-1 ring-black/10 hover:bg-soft">
        <Heart className="size-4 text-heart" fill="currentColor" /><span className="fav-label">我的收藏</span>
        <motion.span key={n} initial={{ scale: 1.5 }} animate={{ scale: 1 }} className="grid h-5 min-w-5 place-items-center rounded-full bg-heart px-1 text-[12px] text-white num">{n}</motion.span>
      </button>
    </header>
  );
}

const CAT_ICON = { 地标: MapPin, 住: BedDouble, 吃: Utensils, 逛: Compass, 玩: Waves, 通用: BookOpen } as const;
function openFav(f: Fav, here: boolean) {
  const act = () => {
    if (f.id.includes("-lm-")) window.dispatchEvent(new CustomEvent("landmark-select", { detail: f.id.split("-lm-")[1] }));
    else if (f.id.includes("-i-")) {   // 推荐项按全名记；更早按短名记的也认
      const n = f.id.split("-i-")[1], xs = SITE.dests[f.dest]?.items ?? [], x = xs.find((y) => y.全名 === n) ?? xs.find((y) => y.名字 === n);
      if (x) openItem(x.i);
    }
    else document.getElementById(/-p\d+$/.test(f.id) ? "s-map" : "s-recs")?.scrollIntoView({ behavior: "smooth" });   // 老版页面地图上收的景点回地图
  };
  if (here) act(); else {
    const whenReady = (e: Event) => {
      if ((e as CustomEvent).detail === f.dest) requestAnimationFrame(act);
    };
    window.addEventListener("guide-ready", whenReady, { once: true });
    go("/d/" + f.dest);
  }
}

const byCat = (xs: Fav[]) => CATS.map((c) => [c, xs.filter((f) => favCat(f.kind) === c)] as const).filter(([, ys]) => ys.length);
// 几个地方的先后：正在看的那处排最前，其余按首页的顺序
const order = (keys: string[], here: string | null) => {
  const home = SITE.home.map((x) => x.key), u = [...new Set(keys)];
  return u.sort((a, b) => (a === here ? -1 : b === here ? 1 : home.indexOf(a) - home.indexOf(b)));
};
// 备注按页面上的先后排，同一块里按写的先后
const MOD = ["速览", "出行期天气", "概览", "核心地标", "景点地图", "真实评价", "短视频", "真实返图", "为你推荐", "推荐详情", "出行判断"];
const byPage = (xs: Mark[]) => [...xs].sort((a, b) => MOD.indexOf(a.mod) - MOD.indexOf(b.mod) || a.t - b.t);
const flat = (s: string) => s.replace(/\s+/g, " ").trim();
function drop(m: Mark) {
  dropMark(m.id);
  toast(m.kind === "收藏" ? "拿掉了这段收藏" : "删掉了这条备注", { description: m.where, action: { label: "撤销", onClick: () => putBack(m) } });
}

// 右边栏：最右一条竖着两个按钮「收藏」「备注」，点哪个左边就展开哪个，共用同一片地方；再点一下收起
export function SidePanel() {
  const side = useSide(), favs = useFavs(), marks = useMarks(), route = useRoute();
  useEffect(() => {
    if (!side || !matchMedia("(max-width: 959px)").matches) return;
    function escape(event: KeyboardEvent) { if (event.key === "Escape") setSide(""); }
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("keydown", escape);
    };
  }, [side]);
  useEffect(() => {
    if (matchMedia("(max-width: 959px)").matches) setSide("");
  }, [route]);
  const last = useRef<"收藏" | "备注">(side || "收藏");
  if (side) last.current = side;
  const here = route.startsWith("/d/") ? route.slice(3) : null;
  const clips = marks.filter((m) => m.kind === "收藏"), memos = marks.filter((m) => m.kind === "备注");
  return (
    <>
    <motion.aside data-open={!!side} animate={{ width: side ? 360 : 60 }} transition={{ type: "spring", stiffness: 320, damping: 34 }}
      className="sticky top-[60px] h-[calc(100vh-60px)] overflow-hidden border-l border-black/[.06] bg-paper">
      <div inert={!side} className="absolute inset-y-0 right-[60px] flex w-[300px] flex-col">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={last.current} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="flex min-h-0 flex-1 flex-col">
            {last.current === "备注" ? <MemoList memos={memos} here={here} /> : <FavList favs={favs} clips={clips} here={here} />}
          </motion.div>
        </AnimatePresence>
      </div>
      <nav className="absolute inset-y-0 right-0 flex w-[60px] flex-col items-center gap-1.5 border-l border-black/[.06] bg-paper pt-4">
        <RailBtn k="收藏" on={side === "收藏"} n={favs.length + clips.length} />
        <RailBtn k="备注" on={side === "备注"} n={memos.length} />
      </nav>
    </motion.aside>
    {side && <button aria-label="收起侧栏" type="button" className="fixed inset-0 z-[47] bg-black/20 min-[960px]:hidden" onClick={() => setSide("")} />}
    </>
  );
}

function RailBtn({ k, on, n }: { k: "收藏" | "备注"; on: boolean; n: number }) {
  const fav = k === "收藏";
  return (
    <Hint text={on ? `收起${k}` : `看${k}`}>
      <button type="button" onClick={() => setSide(on ? "" : k)} aria-pressed={on} aria-label={on ? `收起${k}` : `看${k}`}
        className={cn("relative flex w-12 flex-col items-center gap-1 rounded-2xl py-2 transition-colors", on ? "bg-soft" : "hover:bg-soft")}>
        {on && <motion.i layoutId="rail-on" className="absolute -left-[6px] bottom-3 top-3 w-[3px] rounded-full bg-ink" />}
        <span id={fav ? "fav-target" : undefined} className={cn("grid size-9 place-items-center rounded-full", fav ? "bg-heart/10 text-heart" : "bg-sky-50 text-sky-600")}>
          {fav ? <Heart className="size-[18px]" fill="currentColor" /> : <NotebookPen className="size-[18px]" />}
        </span>
        <span className="text-[11.5px] font-semibold text-mute">{k}</span>
        <motion.b key={n} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={cn("text-[14px] leading-none num", fav ? "text-heart" : "text-sky-700")}>{n}</motion.b>
      </button>
    </Hint>
  );
}

function PanelHead({ k, n }: { k: "收藏" | "备注"; n: number }) {
  return (
    <div className="flex items-center gap-2 px-5 pb-3 pt-5">
      <b className="whitespace-nowrap text-[16px]">我的{k}</b>
      <motion.b key={n} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={cn("text-[16px] num", k === "收藏" ? "text-heart" : "text-sky-700")}>{n}</motion.b>
      <Hint text={`收起${k}`}>
        <button onClick={() => setSide("")} className="ml-auto grid size-8 place-items-center rounded-full text-faint hover:bg-soft hover:text-ink" aria-label={`收起${k}`}><PanelRightClose className="size-[18px]" /></button>
      </Hint>
    </div>
  );
}
function PanelFoot() {
  return (
    <div className="border-t border-black/[.06] p-4">
      <button onClick={() => go("/fav")} className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-ink text-[14.5px] font-bold text-white">整理清单<ArrowRight className="size-4" /></button>
    </div>
  );
}
const DestHead = ({ dest, n, unit }: { dest: string; n: number; unit: string }) => (
  <div className="flex items-center justify-between px-2 pb-1 pt-3 text-[13.5px] font-extrabold">{dest}<span className="font-normal text-faint num">{n} {unit}</span></div>
);
const SmallBtn = ({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} aria-label={label} className="grid size-7 place-items-center rounded-full text-faint hover:bg-white hover:text-ink">{children}</button>
);

function FavList({ favs, clips, here }: { favs: Fav[]; clips: Mark[]; here: string | null }) {
  const dests = order([...favs.map((f) => f.dest), ...clips.map((m) => m.dest)], here);
  return (
    <>
      <PanelHead k="收藏" n={favs.length + clips.length} />
      <div className="no-bar flex-1 overflow-y-auto px-3 pb-4">
        {!dests.length && <p className="px-3 pt-6 text-[13.5px] leading-relaxed text-faint">在核心地标和为你推荐里点 ♡，或者选中一段文字点「收藏」，都会收到这里。收藏只表示感兴趣，去不去之后排行程再定。</p>}
        {dests.map((dest) => {
          const xs = favs.filter((f) => f.dest === dest), cs = byPage(clips.filter((m) => m.dest === dest));
          return (
            <div key={dest}>
              <DestHead dest={dest} n={xs.length + cs.length} unit="项" />
              {byCat(xs).map(([c, ys]) => (
                <div key={c} className="mb-1">
                  <div className="px-2 pb-0.5 pt-1.5 text-[12px] font-semibold text-faint">{c} <span className="num">{ys.length}</span></div>
                  <AnimatePresence initial={false}>
                    {ys.map((f) => (
                      <motion.div key={f.id} layout initial={{ opacity: 0, x: 30, scale: 0.95 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 30, height: 0 }}
                        transition={{ type: "spring", stiffness: 380, damping: 30 }} onClick={() => openFav(f, here === f.dest)}
                        className="group flex cursor-pointer items-center gap-2.5 rounded-xl p-1.5 hover:bg-soft">
                        {f.img ? <img src={previewPhoto(f.img)} decoding="async" loading="lazy" className="size-10 shrink-0 rounded-lg object-cover" /> : (() => { const I = CAT_ICON[c]; return <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-soft text-mute"><I className="size-4" /></span>; })()}
                        <div className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{f.name}</div>
                        <span className="opacity-0 transition group-hover:opacity-100"><SmallBtn label="拿掉" onClick={() => clearFav(f.id)}><X className="size-4" /></SmallBtn></span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              ))}
              {cs.length > 0 && (
                <div className="mb-1">
                  <div className="px-2 pb-0.5 pt-1.5 text-[12px] font-semibold text-faint">摘录 <span className="num">{cs.length}</span></div>
                  {cs.map((m) => (
                    <div key={m.id} onClick={() => gotoMark(m)} className="group relative cursor-pointer rounded-xl px-2 py-2 hover:bg-soft">
                      <p className="line-clamp-3 border-l-[3px] border-amber-300 pl-2.5 pr-6 text-[13px] leading-relaxed">{flat(m.quote)}</p>
                      {m.note && <p className="mt-1 pl-3 text-[12.5px] leading-relaxed text-mute">{m.note}</p>}
                      <div className="mt-1 truncate pl-3 text-[11.5px] text-faint">{m.where}</div>
                      <span className="absolute right-1 top-1 opacity-0 transition group-hover:opacity-100"><SmallBtn label="拿掉" onClick={() => drop(m)}><X className="size-4" /></SmallBtn></span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <PanelFoot />
    </>
  );
}

function MemoList({ memos, here }: { memos: Mark[]; here: string | null }) {
  const dests = order(memos.map((m) => m.dest), here);
  return (
    <>
      <PanelHead k="备注" n={memos.length} />
      <div className="no-bar flex-1 overflow-y-auto px-3 pb-4">
        {!memos.length && <p className="px-3 pt-6 text-[13.5px] leading-relaxed text-faint">选中页面上任何一段文字点「备注」，或者点每块标题旁的笔给整块写一句，排行程时用得上。</p>}
        {dests.map((dest) => {
          const xs = byPage(memos.filter((m) => m.dest === dest));
          return <div key={dest}><DestHead dest={dest} n={xs.length} unit="条" />{xs.map((m) => <MemoRow key={m.id} m={m} />)}</div>;
        })}
      </div>
      <PanelFoot />
    </>
  );
}

function MemoRow({ m }: { m: Mark }) {
  const [ed, setEd] = useState(false);
  const [t, setT] = useState(m.note);
  const save = () => { const v = t.trim(); if (v && v !== m.note) editMark(m.id, v); setEd(false); };
  return (
    <div onClick={() => !ed && gotoMark(m)} className={cn("group relative rounded-xl px-2 py-2.5", !ed && "cursor-pointer hover:bg-soft")}>
      <div className="flex items-center gap-1.5 pr-14 text-[11.5px] text-faint"><span className="truncate font-semibold text-mute">{m.where}</span><span className="shrink-0 num">{when(m.t)}</span></div>
      {m.quote ? <p className="mt-1.5 line-clamp-2 border-l-[3px] border-sky-300 pl-2.5 text-[12.5px] leading-relaxed text-mute">{flat(m.quote)}</p>
        : <span className="mt-1.5 inline-block rounded-md bg-soft px-1.5 py-0.5 text-[11.5px] font-semibold text-mute">整块</span>}
      {ed ? (
        <textarea autoFocus rows={3} value={t} onChange={(e) => setT(e.target.value.slice(0, 500))} onClick={(e) => e.stopPropagation()} onBlur={save}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } else if (e.key === "Escape") { setT(m.note); setEd(false); } }}
          className="mt-1.5 w-full resize-none rounded-lg bg-white px-2.5 py-2 text-[13.5px] leading-relaxed outline-none ring-1 ring-sky-300" />
      ) : <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed">{m.note}</p>}
      {!ed && (
        <span className="absolute right-1 top-1 flex opacity-0 transition group-hover:opacity-100">
          <SmallBtn label="改这条" onClick={() => { setT(m.note); setEd(true); }}><Pencil className="size-3.5" /></SmallBtn>
          <SmallBtn label="删掉" onClick={() => drop(m)}><X className="size-4" /></SmallBtn>
        </span>
      )}
    </div>
  );
}

export function FavPage() {
  const favs = useFavs(), marks = useMarks();
  const clips = marks.filter((m) => m.kind === "收藏"), memos = marks.filter((m) => m.kind === "备注");
  const dests = order([...favs.map((f) => f.dest), ...marks.map((m) => m.dest)], null);
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (copied) { const t = setTimeout(() => setCopied(false), 1800); return () => clearTimeout(t); } }, [copied]);
  const text = dests.map((d) => {
    const cs = byPage(clips.filter((m) => m.dest === d)), ms = byPage(memos.filter((m) => m.dest === d));
    return [`${d}：`, ...byCat(favs.filter((f) => f.dest === d)).map(([c, ys]) => `  ${c}：${ys.map((f) => f.name).join("、")}`),
      ...(cs.length ? ["  摘录：", ...cs.map((m) => `    - 「${flat(m.quote)}」（${m.where}）${m.note ? `备注：${m.note}` : ""}`)] : []),
      ...(ms.length ? ["  备注：", ...ms.map((m) => `    - ${m.where}${m.quote ? `「${flat(m.quote)}」` : "（整块）"}：${m.note}`)] : []),
    ].join("\n");
  }).join("\n");
  return (
    <div className="guide-favs mx-auto max-w-[1180px] px-8 py-8">
      <div className="flex items-center gap-4 rounded-[22px] bg-paper p-7">
        <div>
          <h1 className="text-[28px] font-black">我的心动清单</h1>
          <p className="mt-1 text-[14px] text-mute">收藏了 <b className="text-ink num">{favs.length}</b> 项、摘了 <b className="text-ink num">{clips.length}</b> 段、写了 <b className="text-ink num">{memos.length}</b> 条备注，在 <b className="text-ink num">{dests.length}</b> 个地方。内容保存在当前浏览器，可复制清单后再排行程。</p>
        </div>
        <button onClick={() => navigator.clipboard?.writeText(`【十二月旅行指南 · 我的心动清单】\n${text}`).then(() => setCopied(true))}
          className={cn("ml-auto inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[14.5px] font-bold text-white transition-colors", copied ? "bg-t-good" : "bg-ink")}>
          {copied ? <><Check className="size-4" />已复制</> : <><Copy className="size-4" />复制清单</>}
        </button>
      </div>
      {dests.map((d, gi) => {
        const xs = favs.filter((f) => f.dest === d), cs = byPage(clips.filter((m) => m.dest === d)), ms = byPage(memos.filter((m) => m.dest === d));
        return (
          <motion.section key={d} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: gi * 0.06 }} className="mt-4 rounded-[22px] bg-paper p-6">
            <div className="mb-4 flex items-baseline gap-3"><button onClick={() => go("/d/" + d)} className="text-[20px] font-extrabold hover:underline">{d}</button>
              <span className="text-[13px] text-faint">{[...byCat(xs).map(([c, ys]) => `${c} ${ys.length}`), cs.length && `摘录 ${cs.length}`, ms.length && `备注 ${ms.length}`].filter(Boolean).join(" · ")}</span></div>
            {byCat(xs).map(([c, ys]) => (
              <div key={c} className="mt-3 first:mt-0">
                <div className="mb-2 text-[13px] font-bold text-mute">{c}</div>
                <div className="grid grid-cols-5 gap-3">
                  {ys.map((f) => (
                    <motion.div key={f.id} layout onClick={() => openFav(f, false)} className="group relative cursor-pointer overflow-hidden rounded-2xl bg-soft">
                      {f.img ? <img src={previewPhoto(f.img)} decoding="async" loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] bg-slate-200" />}
                      <div className="p-2.5"><div className="line-clamp-1 text-[13.5px] font-semibold">{f.name}</div></div>
                      <button onClick={(e) => { e.stopPropagation(); clearFav(f.id); }} className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/45 text-white opacity-0 transition group-hover:opacity-100"><X className="size-4" /></button>
                    </motion.div>
                  ))}
                </div>
              </div>
            ))}
            {cs.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 text-[13px] font-bold text-mute">摘录</div>
                <div className="grid grid-cols-2 gap-3">
                  {cs.map((m) => (
                    <div key={m.id} onClick={() => gotoMark(m)} className="group relative cursor-pointer rounded-2xl bg-amber-50/70 p-4 hover:bg-amber-50">
                      <p className="border-l-[3px] border-amber-300 pl-3 pr-6 text-[14px] leading-relaxed">{flat(m.quote)}</p>
                      {m.note && <p className="mt-2 pl-3.5 text-[13px] text-mute">备注：{m.note}</p>}
                      <div className="mt-2 pl-3.5 text-[12px] text-faint">{m.where}</div>
                      <span className="absolute right-2 top-2 opacity-0 transition group-hover:opacity-100"><SmallBtn label="拿掉" onClick={() => drop(m)}><X className="size-4" /></SmallBtn></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {ms.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 text-[13px] font-bold text-mute">备注</div>
                <div className="divide-y divide-line overflow-hidden rounded-2xl ring-1 ring-line">
                  {ms.map((m) => (
                    <div key={m.id} onClick={() => gotoMark(m)} className="group grid cursor-pointer grid-cols-[180px_minmax(0,1fr)_auto] items-start gap-4 px-4 py-3 hover:bg-soft">
                      <div className="text-[12.5px] font-semibold text-mute">{m.where}<div className="font-normal text-faint num">{when(m.t)}</div></div>
                      <div>
                        {m.quote ? <p className="line-clamp-2 border-l-[3px] border-sky-300 pl-2.5 text-[13px] text-mute">{flat(m.quote)}</p> : <span className="rounded-md bg-soft px-1.5 py-0.5 text-[12px] font-semibold text-mute">整块</span>}
                        <p className="mt-1.5 whitespace-pre-wrap text-[14px] leading-relaxed">{m.note}</p>
                      </div>
                      <span className="opacity-0 transition group-hover:opacity-100"><SmallBtn label="删掉" onClick={() => drop(m)}><X className="size-4" /></SmallBtn></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.section>
        );
      })}
      {!dests.length && <p className="mt-6 text-center text-mute">还没有收藏。去目的地页的核心地标和推荐里点 ♡，或者选中一段文字收藏、写备注。</p>}
    </div>
  );
}
