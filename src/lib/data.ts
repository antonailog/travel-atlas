import raw from "@/data/site.json";
import type { Day } from "@/lib/weather";

export type Card = { key: string; prov: string; region: string; hook: string; dmin: number; dmax: number; card: string; center: [number, number]; slug: string; deep?: boolean };
export type Place = { n: number; name: string; what: string; loc: [number, number] | null; photos: string[] };
export type Review = { 类型: string; 话题: string; 原话: string; 问: string | null; 点赞: number; 平台: string; 帖子: string; 链接: string; 时间: string; 是作者回答: boolean };
export type Vid = { kind: string; id: string; title: string; likes?: number; plays?: number; cover: string; href?: string };
export type Rec = {
  类别: string; 名字: string; 副题: string; 为什么: string; 花费: string; 耗时: string; 预订: string; 小心: string; 正文: string;
  花费短?: string | null; 预订短?: string; 片区?: string; 价格表?: { 日期: string; 价: string }[]; 标签?: string[]; 来源?: Record<string, number>; 精选?: boolean; 图: string[]; 地图: number[]; 视频: string[]; 原话: { 原话: string; 点赞: number; 平台: string; 链接: string }[]; 不推荐: boolean;
};
export type Asset = { type: "图"; src: string; cap: string } | { type: "视频"; platform: string; title: string; cover?: string };
// 第 5 轮（12-16）起：做了核心地标的目的地多出下面这些字段；没做的照旧用上面的老字段
export type RV = { id: string; 类型: string; 原话: string; 问: string | null; 点赞: number; 平台: string; 帖子: string | null; 链接: string | null; 时间: string | null; 地标: string; 来自: string | null };
export type Point = { 点: string; 依据: string[] };
export type Landmark = {
  name: string; group: string; sub: string; loc: [number, number] | null; what: string; photos: string[];
  reviews: string[]; vids: string[]; xhs: string[]; recs: number[]; 一句话: string; 介绍: string; 总结: Partial<Record<"赞" | "中立" | "提醒" | "坑", Point[]>> | null;
};
export type Item = {
  分层?: string; 简称?: string;
  i: number; 类别: string; 分类: string; 名字: string; 全名: string; 片区: string; 地标: string; loc: [number, number] | null;
  一句话: string; 亮点: string[]; 精选: boolean; 推荐: boolean; 不推荐的理由: string; 图: string[]; 价格表: { 日期: string; 价: string }[];
  理由: string; 不适合: string; 耗时: string; 预订: string; 详情: Record<string, string>; 坑: string[];
  价格: { 项目: string; 金额: string; 金额含税?: number; 链接?: string | null }[]; 来源: { 标题: string; 链接?: string | null; 日期?: string | null }[]; 评价: string[]; 携程: string | null;
};
export type GeneralCard = { 标题: string; 一句话: string; 要点: string[]; 依据: string };
export type ItemMeta = { 住宿对照?: { 片区: string; 编号: number[] }[]; 分类说明: Record<string, string>; 精选: { 保留: boolean; 说明: string }; 详情小标题: Record<string, string>; 通用: GeneralCard[]; 查价日?: string };
export type Quick2 = { 一句话: string; 要点: { 标签: string; 内容: string; 补充?: string; 图标?: string }[] };

export type Dest = {
  key: string; prov: string; region: string; lead: string; quick: { k: string; v: string; full: string }[]; center: [number, number];
  hero: { src: string; label: string }[]; photoCount: number; photos: string[]; places: Place[];
  mapStory?: { md: string; files: Record<string, [string, string]>; sizes: Record<string, [number, number]> };
  overview: string; assets: Record<string, Asset>; reviews: Review[]; reviewsAI: boolean; vids: Vid[];
  xhs: { title: string; likes: number; href: string }[]; recs: Rec[];
  judge: { 四项: Record<string, { 等级: string; 利: string; 弊: string }>; 介意: string[] }; limit: string;
  landmarks?: { list: Landmark[]; whole: Landmark; ref: { name: string; loc: [number, number] | null }; labels: Record<string, string> };
  rv?: Record<string, RV>; items?: Item[]; itemMeta?: ItemMeta; quick2?: Quick2; judgeMd?: string; hist?: Day[];
};

export const SITE = raw as unknown as { sun: Record<string, { sun: number; hi: number }>; home: Card[]; dests: Record<string, Dest> };
export const fmt = (n?: number) => (!n ? "" : n >= 10000 ? (n / 10000).toFixed(n >= 100000 ? 0 : 1) + " 万" : String(n));

// 首页只带卡片和收藏去重所需的索引。正文、图片目录和评价按目的地加载。
const sources = import.meta.glob<{ default: Dest }>("../data/cities/*.json");
export const loaded = new Map<string, Dest>();
export async function getDest(key: string) {
  const existing = loaded.get(key);
  if (existing) return existing;
  const card = SITE.home.find((c) => c.key === key);
  if (!card) throw Error("没有这个目的地");
  const { default: d } = await sources[`../data/cities/${card.slug}.json`]();
  loaded.set(key, d);
  return d;
}
