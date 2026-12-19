import type { Card } from "./data";

// 主题和行程建议由首页卡片、速览和地标整理。未写短评的新目的地也可直接构建。
const plans: Record<string, [string, string]> = {
  guangzhou: ["早茶、沙面与珠江夜景", "喝完早茶，从永庆坊慢慢逛到沙面。另留一晚走海心桥，在江边看广州塔亮灯。"],
  shunde: ["大良老城美食与清晖园", "把清晖园、华盖路和金榜上街排在同一天，边走边试双皮奶。时间充裕再去容桂渔人码头。"],
  chaoshan: ["汕头小公园与潮州古城", "在汕头逛小公园、坐广场轮渡，再去潮州沿古城走到广济桥。两座城分开住，晚上可以就近找小吃。"],
  zhongshan: ["石岐骑楼与岐江夜景", "从孙文西路的骑楼逛到岐江公园，傍晚沿江散步。多留一天可以去詹园看岭南园林。"],
  kaiping: ["开平碉楼与赤坎古镇", "先到自力村看田野里的碉楼，再去立园看中西合璧的庭院。想慢慢拍照，可以把赤坎古镇留到第二天。"],
  zhuhai: ["情侣路、野狸岛与日月贝", "沿情侣路从香炉湾走向野狸岛，傍晚看日月贝。想俯瞰海岸线，可以把景山公园放在同一天。"],
  shenzhen: ["深圳湾海岸与南头古城", "把人才公园和深圳湾公园串成一条海边散步路线，另选一天逛南头古城和蛇口老街。"],
  "hong-kong": ["维港两岸与太平山顶", "九龙一侧从西九文化区走到尖沙咀，另一天留给中环和上环。能见度好时，再到太平山顶看维港。"],
  macao: ["大三巴与澳门老城步行线", "从议事亭前地沿老街走到大三巴牌坊，再登大炮台看城区。只有一天，先逛完半岛再决定是否去氹仔。"],
  sanya: ["亚龙湾、海棠湾与海岛度假", "想在沙滩散步可以住亚龙湾，打算去蜈支洲岛则先看海棠湾一带。上岛单留一天，出发前确认船班。"],
  wanning: ["日月湾冲浪与石梅湾看海", "在日月湾看冲浪，到石梅湾沿海散步，再留半天去兴隆喝咖啡、逛热带植物园。"],
  lingshui: ["清水湾与分界洲岛", "选清水湾慢慢看海，把新村港和南湾猴岛排在一起。想去分界洲岛，先看风浪和当天船班。"],
  haikou: ["骑楼老街与海口湾日落", "白天在骑楼老街找小吃，傍晚去世纪公园和云洞图书馆一带看海。多出半天再走西海岸。"],
  beihai: ["北海银滩与侨港风情街", "下午到银滩散步，晚饭去侨港风情街。想看老建筑，另留半天走珠海路老街。"],
  nanning: ["青秀山与三街两巷", "用半天逛青秀山，傍晚去南湖公园。另一天从广西博物馆逛到老城，在三街两巷找本地小吃。"],
  liuzhou: ["螺蛳粉、青云市场与柳江", "早上去青云市场，白天逛柳侯公园和柳州博物馆，入夜沿柳江散步。把几家想吃的螺蛳粉分到不同天。"],
  guilin: ["漓江山水与阳朔", "市区从象鼻山逛到两江四湖，再顺着漓江去阳朔。想看山水晨雾，可以在阳朔多住一晚。"],
  kunming: ["翠湖观鸥与滇池西山", "把翠湖公园、陆军讲武堂旧址和文林街串成半日步行线，另一天去海埂大坝看海鸥、登西山。"],
  xishuangbanna: ["景洪夜市与热带雨林", "住景洪可以从曼听御花园逛到总佛寺，傍晚去江边夜市。去热带雨林或植物园各留出整天。"],
  dali: ["洱海骑行与喜洲古镇", "沿洱海生态廊道从龙龛骑到才村，另一天游喜洲、看周城扎染。想去沙溪，可以单独留一晚。"],
  tengchong: ["和顺古镇与腾冲温泉", "以和顺古镇为落脚点，花一天逛老街，再去热海看地热景观。想泡温泉就给当天少排一个景点。"],
  yuanyang: ["多依树日出与坝达日落", "第一天下午到坝达看梯田日落，住在多依树附近，次日清晨看日出。遇到大雾，可以转去阿者科逛村寨。"],
  jianshui: ["建水古城与小火车", "从朱家花园走到建水文庙，晚上在古城吃烧豆腐。另留半天坐小火车，沿途看双龙桥和团山民居。"],
  mile: ["东风韵红砖建筑与湖泉温泉", "白天在东风韵逛红砖建筑群，傍晚去湖泉生态园散步、泡温泉。多留一天可以去太平湖森林小镇。"],
  jingmai: ["古茶林、翁基与糯干古寨", "先到遗产展示中心了解茶林和村寨的关系，再进山住一晚。第二天留给翁基、糯干古寨和古茶林。"],
  quanzhou: ["开元寺、西街与闽南海岸", "从开元寺出发，沿西街逛泉州古城。另留一天去蟳埔村或崇武古城，看看海边的闽南生活。"],
};

export function duration(c: Card) {
  return (c.dmin === c.dmax ? c.dmin : `${c.dmin}–${c.dmax}`) + " 天";
}

export function itinerary(c: Card) {
  return plans[c.slug]?.[1] ?? c.hook;
}

export const brand = "十二月旅行指南";
export const groups = (home: Card[]) => [...new Set(home.map(c => c.region))].map(region => ({
  region, cards: home.filter(c => c.region === region)
}));

// 静态页面和站内跳转共用同一份标题、摘要和结构化数据。未指定域名时链接保留相对路径。
export function metadata(home: Card[], c?: Card, base = "", cover?: string) {
  const title = c ? `${c.key}十二月旅行攻略｜${plans[c.slug]?.[0] ?? c.hook} · ${duration(c)}`
    : `${brand}｜南方 ${home.length} 个城市与目的地的冬季旅行攻略`;
  const description = c ? `12 月去${c.key}建议安排 ${duration(c)}。${itinerary(c)}查看景点地图、天气和住宿建议。`
    : `12 月去哪里旅行？按地区和往年晴天数比较南方 ${home.length} 个目的地，从广州早茶、三亚海滩到大理洱海，查建议天数、景点地图、天气和住宿。`;
  const path = (card?: Card) => (base || (c ? "../" : "./")) + (card ? card.slug + "/" : "");
  const image = c?.card ?? cover ?? home[0].card;
  const url = path(c);
  const meta = {
    description, "og:title": title, "og:description": description, "og:image": image,
    "og:image:alt": c ? c.key + "旅行风光" : brand, "og:site_name": brand, "og:type": "website",
    "og:locale": "zh_CN", ...(base ? { "og:url": url } : {}),
    "twitter:card": "summary_large_image", "twitter:title": title,
    "twitter:description": description, "twitter:image": image,
  };
  const schema = {
    "@context": "https://schema.org", "@type": c ? "WebPage" : "CollectionPage",
    name: title, description, url, image, inLanguage: "zh-CN",
    ...(c ? {
      about: { "@type": "TouristDestination", name: c.key, image, description: itinerary(c) },
      breadcrumb: { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: brand, item: path() },
        { "@type": "ListItem", position: 2, name: c.key, item: url },
      ] },
    } : {
      mainEntity: { "@type": "ItemList", numberOfItems: home.length, itemListElement: home.map((card, i) => ({
        "@type": "ListItem", position: i + 1, name: card.key, url: path(card),
      })) },
    }),
  };
  return { title, meta, schema, url };
}
