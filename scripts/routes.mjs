import { readFile, mkdir, writeFile } from "node:fs/promises";
const { home } = JSON.parse(await readFile("src/data/site.json", "utf8"));

for (const { slug, key } of home) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw Error("Invalid URL segment");
  const target = "../#/d/" + encodeURIComponent(key);
  await mkdir(`dist/${slug}`, { recursive: true });
  await writeFile(`dist/${slug}/index.html`, `<!doctype html><html lang="zh-CN">
<meta charset="utf-8"><title>十二月旅行指南</title>
<meta http-equiv="refresh" content="0; url=${target}">
<a href="${target}">打开目的地指南</a>
<script>location.replace("${target}")</script></html>\n`);
}
