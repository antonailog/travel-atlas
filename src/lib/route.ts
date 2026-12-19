import { storage } from "./storage";
// 用地址里 # 后面的部分当路由：#/ 首页、#/d/三亚 目的地、#/fav 心动清单。
import { useSyncExternalStore } from "react";

const read = () => { try { return decodeURIComponent(location.hash.replace(/^#/, "")) || "/"; } catch { return "/"; } };   // 地址被改坏时回首页，不白屏
export function useRoute() {
  return useSyncExternalStore((f) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, read);
}
export function go(path: string) { location.hash = path; }

const SEEN = "december-guide:v1:看过";
export const seen = (): string[] => { try { const x = JSON.parse(storage.getItem(SEEN) || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };
export const markSeen = (k: string) => { const s = seen(); if (!s.includes(k)) storage.setItem(SEEN, JSON.stringify([...s, k])); };
