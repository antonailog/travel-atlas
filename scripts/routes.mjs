import { readFile, mkdir, writeFile } from "node:fs/promises";
import { brand, duration, groups, itinerary, metadata } from "../src/lib/guide.ts";

const { home, sun } = JSON.parse(await readFile("src/data/site.json", "utf8"));
const template = await readFile("dist/index.html", "utf8");
const base = process.env.GUIDE_PUBLIC_URL || "";
if (base && !/^https?:\/\/[^?#]+\/$/.test(base)) throw Error("GUIDE_PUBLIC_URL must end with /");
const escape = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const cities = new Map();
for (const c of home) {
  if (!/^[a-z0-9-]+$/.test(c.slug)) throw Error("Invalid URL segment");
  cities.set(c.slug, JSON.parse(await readFile(`src/data/cities/${c.slug}.json`, "utf8")));
}
const cover = cities.get("sanya")?.hero.find(p => p.label === "亚龙湾")?.src ?? home[0].card;

// 直接打开、关闭脚本或慢网下，首份 HTML 仍有可读的地点、建议、图片与导航。
function overview(c, description) {
  const link = card => `<a href="${c ? "../" : "./"}${card.slug}/">${escape(card.key)}</a>`;
  if (!c) return `<h1>${brand}</h1><p>${escape(description)}</p>` + groups(home).map(({ region, cards }) =>
    `<section><h2>${escape(region)} · ${cards.length} 个目的地</h2><ul>` + cards.map(card =>
      `<li>${link(card)} · ${duration(card)}<p>${escape(itinerary(card))}</p></li>`
    ).join("") + "</ul></section>"
  ).join("");

  const d = cities.get(c.slug);
  const places = (d.landmarks?.list ?? d.places).slice(0, 7);
  const summary = d.quick2?.一句话 ?? d.lead;
  const climate = sun[c.key];
  const others = home.filter(o => o !== c && o.region === c.region);
  const i = home.indexOf(c);
  const related = others.length ? others : [home.at(i - 1), home[(i + 1) % home.length]];
  return `<nav><a href="../">${brand} · 全部目的地</a></nav>
    <h1>${escape(c.key)}十二月旅行攻略</h1><p>${escape(summary)}</p>
    <h2>建议安排 ${duration(c)}</h2><p>${escape(itinerary(c))}</p>
    ${climate ? `<p>据 <a href="https://open-meteo.com/">Open-Meteo</a> 2016–2025 年十二月数据，${escape(c.key)}平均约有 ${climate.sun} 个晴天。临行前请查看最新预报。</p>` : ""}
    <img src="${escape(d.hero[0].src)}" alt="${escape(d.hero[0].label || c.key)}" width="720" fetchpriority="high">
    <h2>地图上的地点</h2><ul>${places.map(p => `<li><b>${escape(p.name)}</b>　${escape(p.what ?? "")}</li>`).join("")}</ul>
    <nav>继续看　${related.map(link).join(" · ")}</nav>`;
}

for (const card of [undefined, ...home]) {
  const root = card ? "../" : "./";
  const { title, meta, schema, url } = metadata(home, card, base, cover);
  const tags = Object.entries(meta).map(([key, value]) =>
    `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escape(value)}">`);
  tags.push('<meta name="robots" content="index,follow,max-image-preview:large">');
  if (base) tags.push(`<link rel="canonical" href="${escape(url)}">`);
  tags.push(`<script type="application/ld+json" id="guide-data">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`);
  const copy = `<main class="guide-overview">${overview(card, meta.description)}</main>`;
  const html = template.replaceAll('"./assets/', `"${root}assets/`)
    .replace("<html ", () => `<html data-root="${root}" data-public-url="${escape(base)}" data-cover="${escape(cover)}" `)
    .replace(/<title>.*?<\/title>\s*<meta name="description"[^>]*>/, () => `<title>${escape(title)}</title>\n  ${tags.join("\n  ")}`)
    .replace('<div id="root"></div>', () => `<div id="root">${copy}</div>`);
  if (!html.includes('id="guide-data"') || !html.includes(copy)) throw Error("Cannot find guide template");
  const dir = card ? "dist/" + card.slug : "dist";
  await mkdir(dir, { recursive: true });
  await writeFile(`${dir}/index.html`, html);
}
