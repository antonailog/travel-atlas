// 跨块的小动作：核心地标里点「这片的推荐」打开推荐详情；详情里点「定位」让为你推荐右边的地图找到它。
import { useSyncExternalStore } from "react";

let open: number | null = null;
const subs = new Set<() => void>();
export const useOpenItem = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => open);
export function openItem(i: number | null) { open = i; subs.forEach((f) => f()); }
export function locateItem(i: number) {
  openItem(null);
  window.dispatchEvent(new CustomEvent("item-locate", { detail: i }));
}

// 评价按四类看：赞、中立、提醒，踩和坑合成一类
export const G4 = [
  { k: "赞", c: "#15803d", bg: "#ecfdf3" },
  { k: "中立", c: "#64748b", bg: "#f1f5f9" },
  { k: "提醒", c: "#c2740c", bg: "#fff7e6" },
  { k: "坑", c: "#7c3aed", bg: "#f5f3ff" },
] as const;
export type G4K = (typeof G4)[number]["k"];
export const g4 = (t: string): G4K => (t === "踩" || t === "坑" ? "坑" : t === "赞" || t === "提醒" ? t : "中立");
export const G4C = Object.fromEntries(G4.map((x) => [x.k, x])) as Record<G4K, (typeof G4)[number]>;
