import { storage } from "./storage";
// 收藏：存在这个浏览器里。点 ♡ 时发一个「飞」的事件，收藏栏那头接住做动画。
import { useSyncExternalStore } from "react";
import { SITE, type Dest, type Item } from "@/lib/data";

export type Fav = { id: string; dest: string; kind: string; name: string; img?: string };
const KEY = "december-guide:v1:收藏";
export const load = <T,>(k: string): T[] => { try { const xs = JSON.parse(storage.getItem(k) || "[]"); return Array.isArray(xs) ? xs : []; } catch { return []; } };
// 推荐项 12-16 起按全名记（同名的几家分店不再撞成一个）；以前按短名记的换成全名：
// 短名只对得上一项的就是它；对得上几项的（林姐香味海鲜三家店），取其中唯一放进推荐的那家（只有推荐的卡上有 ♡）
const full = (f: Fav) => {
  const [d, n] = f.id.split("-i-"), xs = n ? (SITE.dests[d]?.items ?? []).filter((y) => y.名字 === n) : [];
  const ys = xs.length > 1 ? xs.filter((y) => y.推荐) : xs;
  return ys.length === 1 && ys[0].全名 !== n ? { ...f, id: `${d}-i-${ys[0].全名}`, name: xs.length > 1 ? ys[0].全名 : f.name } : f;
};
/** 收藏里显示的名字：同一页有同名的几家（分店）就用全名，免得边栏和清单里分不出来 */
export const itemName = (d: Dest, x: Item) => ((d.items ?? []).filter((y) => y.名字 === x.名字).length > 1 ? x.全名 : x.名字);
// 汕头、潮州 12-16 合成一页「潮汕」：那两页收的搬过去，景点按名字找合并后的编号（备注也照这个搬，见 notes.ts）
export const MOVED: Record<string, string> = { 汕头: "潮汕", 潮州: "潮汕" };
const move = (f: Fav): Fav => {
  const to = MOVED[f.dest];
  if (!to || !SITE.dests[to]) return f;
  const rest = f.id.slice(f.dest.length), p = /^-p\d+$/.test(rest) ? SITE.dests[to].places.find((x) => x.name === f.name) : null;
  return { ...f, dest: to, id: to + (p ? `-p${p.n}` : rest) };
};
// 同一地点只收一次。联名地标只和对应的主地点共用爱心，周边店铺、其他景点和独立活动各自保留。
// 仅在该地标关联的推荐中匹配全名、简称或核对过的别名，不按距离、包含关系或整片区域合并。
const aliases: Record<string, Record<string, string>> = {
  广州: {
    "广州塔": "登广州塔",
    "海心桥 · 二沙岛": "海心桥",
    "珠江新城 · 花城广场": "花城广场·海心沙亚运公园",
    "永庆坊 · 荔枝湾": "永庆坊·恩宁路骑楼街",
    "东山口 · 新河浦": "东山口·新河浦红砖洋楼区",
    "北京路": "北京路步行街·千年古道遗址",
    "上下九 · 第十甫": "上下九·第十甫步行街",
    "南越王博物院": "南越王博物院·王宫展区",
    "天字码头 · 珠江夜游": "珠江夜游",
    "白云山 · 麓湖": "白云山",
    "长隆": "广州长隆——可跳过",
  },
  顺德: {
    "华盖路": "华盖路步行街和金榜上街",
    "西山庙 · 华盖山栈道": "西山庙和华盖山栈道",
    "欢乐海岸 PLUS": "欢乐海岸PLUS",
    "长鹿农庄": "名气大但不适合：长鹿旅游休博园",
  },
  潮汕: {
    "小公园": "汕头小公园开埠区",
    "礐石景区": "礐石风景区",
    "潮博馆": "潮汕历史文化博览中心",
    "广济桥": "广济桥白天上桥",
    "牌坊街 · 古城": "潮州牌坊街",
    "长山尾 · 南澳大桥": "南澳大桥",
    "后宅 · 南澳环岛": "后宅镇和前江湾",
  },
  中山: {
    "兴中广场 · 幻彩摩天轮": "中山幻彩摩天轮",
    "市博物馆": "中山市博物馆",
    "詹园": "中山詹园",
    "孙中山故居": "孙中山故居纪念馆",
    "泉眼温泉": "中山泉眼温泉",
    "马鞍岛": "马鞍岛看深中通道",
    "雍陌村": "雍陌村岐澳古道与郑观应故居",
    "桥头稻田书房": "三乡镇桥头稻田香山书房",
  },
  珠海: {
    "情侣路 · 香炉湾": "情侣路",
    "野狸岛 · 日月贝": "珠海大剧院",
    "爱情邮局 · 海滨泳场": "爱情邮局",
    "港珠澳大桥": "港珠澳大桥游",
    "淇澳岛 · 白石街": "白石街",
    "横琴 · 长隆": "珠海长隆海洋王国",
    "斗门 · 御温泉": "珠海御温泉",
  },
  香港: {
    "太平山顶": "太平山顶：卢吉道、狮子亭和凌霄阁摩天台 428",
    "大澳": "大澳渔村",
    "昂坪 · 天坛大佛": "天坛大佛和宝莲寺",
    "龙脊 · 鹤咀": "龙脊",
    "西贡 · 麦理浩径": "西贡麦理浩径二段",
    "赤柱 · 浅水湾": "赤柱和浅水湾",
    "迪士尼乐园": "香港迪士尼：A Disney Christmas 和 12-31 跨年倒数",
    "海洋公园": "香港海洋公园：玩转冬日园",
  },
  三亚: {
    "三亚湾 · 椰梦长廊": "三亚湾椰梦长廊",
    "百福湾": "百福岛",
    "后海村": "后海",
    "天涯海角": "天涯海角游览区",
    "南山景区": "南山文化旅游区",
    "第一市场": "三亚第一农贸市场和周边海鲜加工店",
  },
  海口: {
    "海口湾 · 万绿园": "万绿园",
    "西海岸 · 假日海滩": "假日海滩",
    "云洞图书馆 · 世纪公园": "云洞图书馆",
    "天空之山": "天空之山驿站",
    "西秀海滩 · 观海台": "观海台—西秀海滩",
    "火山口公园": "雷琼海口火山群世界地质公园",
    "cdf 免税城": "cdf 海口国际免税城",
  },
  北海: {
    "银滩": "北海银滩景区",
    "冠头岭 · 流下村": "冠头岭",
    "金海湾红树林": "北海金海湾红树林生态旅游区",
    "珠海路老街": "北海老街",
    "国际客运港": "北海国际客运港",
    "海底世界": "北海海底世界",
    "海丝首港": "海丝首港景区",
    "鳄鱼山": "南湾鳄鱼山景区",
    "南湾街": "涠洲岛南湾街",
    "盛塘教堂 · 贝壳沙滩": "涠洲盛塘天主教堂",
    "金滩": "黄金北岸海上观光栈道与金滩",
    "下村滩涂": "下村滩涂观察",
    "贝雕博物馆": "北海贝雕博物馆",
  },
  南宁: {
    "朝阳广场 · 三街两巷": "邕州古城·三街两巷历史文化街区",
    "广西博物馆": "广西壮族自治区博物馆",
    "亭子码头": "南宁亭子码头",
    "方特东盟神画": "南宁方特东盟神画",
    "园博园": "南宁园博园",
    "九曲湾温泉": "九曲湾温泉度假村",
    "人民公园": "南宁市人民公园",
    "五象湖公园": "南宁市五象湖公园",
    "平西夜市": "平西老牌美食夜市",
    "民歌湖": "南宁民歌湖景区",
    "良凤江": "良凤江国家森林公园",
  },
  柳州: {
    "柳江音乐喷泉": "柳州音乐喷泉",
    "东门城楼": "柳州古城-东门城楼",
    "地王云顶": "柳州云顶观光",
    "工业博物馆": "柳州工业博物馆",
    "马鹿山奇石馆": "柳州奇石馆",
    "马鞍山": "马鞍山公园",
    "螺蛳粉小镇": "螺蛳粉特色小镇",
    "五星街": "五星小吃街",
    "白莲洞博物馆": "柳州白莲洞洞穴科学博物馆",
    "丹洲古镇": "丹洲景区",
  },
  桂林: {
    "象鼻山": "象鼻山景区",
    "两江四湖 · 日月双塔": "桂林两江四湖景区",
    "独秀峰 · 王城": "独秀峰王城景区",
    "逍遥楼 · 解放桥": "逍遥楼与解放桥",
    "磨盘山码头": "漓江磨盘山码头",
    "兴坪古镇 · 20元背景": "兴坪古镇",
    "相公山": "相公山景区",
    "福利古镇": "福利古镇看画扇",
    "遇龙河": "遇龙河竹筏漂游",
    "旧县村": "旧县村与老院子",
    "如意峰": "阳朔如意峰索道景区",
    "葡萄镇 · 千里江山图": "葡萄镇千里江山图观景区",
    "印象刘三姐": "《印象刘三姐》山水实景演出",
    "千古情": "桂林千古情景区",
  },
  西双版纳: {
    "告庄 · 星光夜市": "湄公河星光夜市",
    "曼听御花园 · 总佛寺": "曼听御花园",
    "勐泐大佛寺": "勐泐文化旅游区",
    "中科院热带植物园": "中国科学院西双版纳热带植物园",
    "原始森林公园": "西双版纳原始森林公园",
    "望天树": "望天树景区",
    "基诺山": "基诺山雨林徒步",
    "傣族园 · 橄榄坝": "西双版纳傣族园",
  },
  大理: {
    "洱海生态廊道": "洱海生态廊道短骑",
    "磻溪 S 弯": "磻溪村 S 弯",
    "崇圣寺三塔": "崇圣寺三塔文化旅游区",
    "小普陀": "小普陀岸边",
    "下关 · 洱海公园": "洱海公园",
    "大理州博物馆": "大理白族自治州博物馆",
  },
};
const places = new Map<string, string>();
for (const d of Object.values(SITE.dests)) {
  for (const lm of d.landmarks?.list ?? []) {
    const alias = aliases[d.key]?.[lm.name];
    const matches = (d.items ?? []).filter((x) => lm.recs.includes(x.i) &&
      (x.全名 === lm.name || x.名字 === lm.name || x.名字 === alias));
    // 不猜同名分店。龙北市场的吃、逛两张卡都是同一个菜市场。
    if (matches.length === 1 || (d.key === "潮汕" && lm.name === "龙北市场" && matches.every((x) => x.名字 === lm.name))) {
      for (const x of matches) places.set(`${d.key}-i-${x.全名}`, `${d.key}-lm-${lm.name}`);
    }
  }
}
const placeKey = (id: string) => places.get(id) ?? id;
function readFavs(migrate = false) {
  const raw = load<Fav>(KEY);
  const seen = new Set<string>();
  // 保留第一次收藏的入口、图和顺序，点回去仍能打开原来的卡片。备注独立保存。
  const unique = raw.map(move).map(full).filter((f) => {
    const key = placeKey(f.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (migrate && unique.length < raw.length) {
    try { storage.setItem(KEY, JSON.stringify(unique)); } catch { /* 存储不可写时，页面仍按去重结果展示 */ }
  }
  return unique;
}
let favs = readFavs(true);
const subs = new Set<() => void>();
const emit = () => { storage.setItem(KEY, JSON.stringify(favs)); subs.forEach((f) => f()); };
// 同时开着两个标签页时，那边改了这边跟着换，免得这边再存时把那边的冲掉
addEventListener("storage", (e) => { if (e.key === KEY) { favs = readFavs(); subs.forEach((f) => f()); } });

export function useFavs() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => favs);
}
export const isFav = (id: string) => favs.some((f) => placeKey(f.id) === placeKey(id));
export function toggleFav(item: Fav, from?: DOMRect) {
  if (isFav(item.id)) { clearFav(item.id); return false; }
  favs = [...favs, item]; emit();
  if (from && item.img) window.dispatchEvent(new CustomEvent("fav-fly", { detail: { img: item.img, from } }));
  return true;
}
export function clearFav(id: string) { favs = favs.filter((f) => placeKey(f.id) !== placeKey(id)); emit(); }

// 收藏按类别分组，和为你推荐的页签对上：地标、住、吃、逛、玩、通用。老版本收进来的按原来的类别换算
export const CATS = ["地标", "住", "吃", "逛", "玩", "通用"] as const;
export function favCat(kind: string): (typeof CATS)[number] {
  if (/地标|景点/.test(kind)) return "地标";
  if (kind === "住" || kind === "吃" || kind === "逛") return kind;
  if (/玩|浮潜|出海|海钓|冲浪|体验/.test(kind)) return "玩";
  return "通用";
}

// 右边栏开着哪一页：收藏、备注，或收起（""），记在这个浏览器里。以前只有收藏栏时收起过的，照旧收着
export type Side = "" | "收藏" | "备注";
const SIDE = "december-guide:v1:边栏";
let side = (storage.getItem(SIDE) ?? (matchMedia("(max-width: 1100px)").matches ? "" : "收藏")) as Side;
const ssubs = new Set<() => void>();
export const useSide = () => useSyncExternalStore((f) => { ssubs.add(f); return () => ssubs.delete(f); }, () => side);
export function setSide(v: Side) { side = v; storage.setItem(SIDE, v); ssubs.forEach((f) => f()); }
