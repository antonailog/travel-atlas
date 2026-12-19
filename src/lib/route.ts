import type { MouseEvent } from "react";
import { useSyncExternalStore } from "react";
import { SITE } from "./data";
import { metadata } from "./guide";
import { storage } from "./storage";

const { home } = SITE;
const { root, publicUrl, cover } = document.documentElement.dataset;
const slug = () => location.pathname.replace(/\/(?:index\.html)?$/, "").split("/").pop();
// 构建后的相对路径由静态页给出，开发服务器则从路径推断。只在第一次载入时确定根目录。
const entry = slug();
const base = new URL(root ?? (home.some(c => c.slug === entry) ? "../" : "./"), location.href);
function current() {
  const segment = slug();
  const path = location.pathname.replace(/index\.html$/, "");
  return path === base.pathname ? undefined : home.find(c => c.slug === segment);
}
const cardFor = (path: string) => home.find(c => "/d/" + c.key === path);
function href(path: string) {
  const c = cardFor(path);
  return new URL(c ? c.slug + "/" : path === "/fav" ? "#/fav" : "./", base).href;
}

export function currentRoute() {
  if (location.hash === "#/fav") return "/fav";
  const c = current();
  return c ? "/d/" + c.key : "/";
}

function sync() {
  if (location.hash.startsWith("#/")) {
    let path;
    try { path = decodeURIComponent(location.hash.slice(1)); } catch { path = "/"; }
    const target = new URL(href(path));
    target.search = location.search;
    if (target.href !== location.href) history.replaceState(history.state, "", target);
  }
  const { title, meta, schema, url } = metadata(home, current(), publicUrl, cover);
  document.title = title;
  for (const [key, value] of Object.entries(meta)) {
    const tag = document.head.querySelector<HTMLMetaElement>(`meta[name="${key}"], meta[property="${key}"]`);
    if (tag) tag.content = value;
  }
  const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (canonical) canonical.href = url;
  const data = document.getElementById("guide-data");
  if (data) data.textContent = JSON.stringify(schema);
  dispatchEvent(new Event("guide-route"));
}
sync();
addEventListener("hashchange", sync);
addEventListener("popstate", sync);

function subscribe(f: () => void) {
  addEventListener("guide-route", f);
  return () => removeEventListener("guide-route", f);
}
export function useRoute() {
  return useSyncExternalStore(subscribe, currentRoute);
}
export function go(path: string) {
  if (path === currentRoute()) return;
  history.pushState(null, "", href(path));
  sync();
}

// 普通点击保留过渡动画。复制链接、中键和新标签页使用浏览器原生行为。
export function guideLink(path: string) {
  return { href: href(path), onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(path);
  }};
}

const SEEN = "december-guide:v1:看过";
export const seen = (): string[] => { try { const x = JSON.parse(storage.getItem(SEEN) || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };
export const markSeen = (k: string) => { const s = seen(); if (!s.includes(k)) storage.setItem(SEEN, JSON.stringify([...s, k])); };
