// 从公开索引重建 README 的地区分布图和目的地链接。无需字体文件或绘图库。
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const read = path => readFile(path, "utf8");
const { home } = JSON.parse(await read("src/data/site.json"));
const regions = [...Map.groupBy(home, c => c.region)].sort((a, b) => b[1].length - a[1].length);
const deep = home.filter(c => c.deep).length;
let mapCount = 0;
for (const { slug } of home) {
  const city = JSON.parse(await read(`src/data/cities/${slug}.json`));
  mapCount += Object.keys(city.mapStory?.sizes ?? {}).length;
}
const xml = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const ink = "#152F32", teal = "#11695E", sand = "#FBE8C4", gold = "#794817";
const width = Math.max(1088, 168 + Math.max(...regions.map(([, cards]) => cards.length)) * 114);
const height = 156 + regions.length * 61;
const label = (x, y, text, size, fill = ink, align = "start", weight = 600) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${align}">${xml(text)}</text>`;
const tile = (x, y, text, isDeep, w = 105) => `<rect x="${x}" y="${y}" width="${w}" height="47" rx="10" fill="${isDeep ? teal : sand}"/>
${label(x + w / 2, y + 32, text, String(text).length >= 4 ? 22 : 24, isDeep ? "#FFF" : gold, "middle")}`;
const rows = regions.map(([region, cards], i) => {
  const y = 127 + i * 61;
  return [
    label(34, y + 32, region, 25),
    label(113, y + 32, cards.length, 24, "#53726C", "middle", 500),
    ...cards.map((c, j) => tile(143 + 114 * j, y, c.key, c.deep)),
  ].join("\n");
});
// 图表变宽或内容增长时给数据让位。
const landscape = regions.slice(-3).every(([, cards]) => cards.length <= 3) ? `
<g transform="translate(${width - 524}, ${height - 199})">
  <circle cx="355" cy="81" r="52" fill="#F8B458"/>
  <path fill="#C3DBCB" d="M5 199L65 165 116 152 236 73 295 115 342 96 383 118 474 53 524 82V199Z"/>
  <path fill="#83B6AB" d="M116 199L186 144 239 136 280 115 313 126 361 109 410 122 524 84V199Z"/>
  <path fill="#3C877C" d="M0 199L112 151 178 157 290 127 337 143 383 127 429 129 524 100V199Z"/>
  <path fill="#D6ECE3" d="M132 199L170 173 216 169 208 163 332 154 327 150 454 144 524 140V199Z"/>
  <path fill="#175B54" d="M0 199L96 169 125 168 157 151 210 151 256 146 275 152 196 162 217 166 162 174 183 180 124 190 122 199Z M524 199H367L411 181 457 175 427 169 524 150Z"/>
  <path fill="#FCFAF4" d="M350 131L317 174H350Z M355 145L373 174H355Z"/>
  <path fill="#A65D2A" d="M310 177H378L365 184H320Z"/>
  <path d="M175 43q10 -2 19 6 5 -12 18 -13 M210 64q7 -1 13 4 4 -9 13 -9 M116 92q7 -3 13 1 5 -8 14 -6" stroke="#416C62" stroke-linecap="round" stroke-width="3" fill="none"/>
</g>` : "";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif" role="img" aria-labelledby="title desc">
<title id="title">十二月旅行指南 · ${home.length} 个城市与旅行目的地</title>
<desc id="desc">${regions.map(([region, cards]) => xml(region) + " " + cards.length).join("，")}。${deep} 份深度指南，${home.length - deep} 份轻量指南。</desc>
<clipPath id="paper"><rect width="100%" height="100%" rx="24"/></clipPath>
<g clip-path="url(#paper)">
<rect width="100%" height="100%" fill="#FAF8F2"/>
${label(30, 82, home.length, 76, teal, "start", 800)}
${label(149, 75, "个城市与旅行目的地", 36, ink, "start", 750)}
${tile(width - 402, 38, `深度指南  ${deep}`, true, 178)}
${tile(width - 211, 38, `轻量指南  ${home.length - deep}`, false, 178)}
<path d="M34 108H${width - 34}" stroke="#D3DBD5" stroke-width="2"/>
${rows.join("\n")}
${landscape}
</g>
</svg>
`;

const table = regions.map(([region, cards]) => {
  const links = cards.map(c => `[${c.key}](https://antonailog.com/more/travel/${c.slug}/)`);
  return `| ${region} | ${cards.length} | ${links.join(" · ")} |`;
}).join("\n");
const block = `<!-- destinations -->
| 旅行分区 | 数量 | 打开目的地攻略 |
| --- | ---: | --- |
${table}
<!-- /destinations -->`;
const readme = await read("README.md");
assert.match(readme, /<!-- destinations -->/);
const counts = `<strong>南方 ${home.length} 个城市与旅行目的地</strong> · ${deep} 份深度指南 · ${home.length - deep} 份轻量指南 · ${mapCount} 组地图讲解<br>`;
const alt = `南方 ${home.length} 个城市与旅行目的地分布。${regions.map(([region, cards]) => `${region} ${cards.length}`).join("、")}。`;
const updates = {
  "docs/images/regions.svg": svg,
  "README.md": readme.replace(/<!-- destinations -->[\s\S]*?<!-- \/destinations -->/, () => block)
    .replace(/<strong>南方 .*?组地图讲解<br>/, () => counts)
    .replace(/南方 \d+ 个城市与旅行目的地分布。[^\]]+/, () => alt)
    .replace(/(在线体验[-· ]+)\d+/g, (_, prefix) => prefix + home.length)
    .replace(/guide to \d+ destinations/, `guide to ${home.length} destinations`),
};
for (const [file, contents] of Object.entries(updates)) {
  if (process.argv.includes("--check")) assert.equal(await read(file), contents, file + " 需要运行 node scripts/coverage.mjs 更新");
  else await writeFile(file, contents);
}
