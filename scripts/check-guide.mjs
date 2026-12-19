import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = async path => JSON.parse(await readFile(new URL("../src/data/" + path, import.meta.url), "utf8"));
const { home, dests, sun } = await read("site.json");
assert.ok(home.length > 0);
for (const field of ["key", "slug"]) {
  assert.equal(new Set(home.map(card => card[field])).size, home.length, "Duplicate " + field);
}
let maps = 0, items = 0;
for (const { key, slug } of home) {
  assert.match(slug, /^[a-z0-9-]+$/);
  const city = await read(`cities/${slug}.json`);
  assert.equal(city.key, key);
  assert.ok(sun[key] && dests[key], key);
  assert.deepEqual(city.places.map(({ n, name }) => ({ n, name })), dests[key].places, key);
  assert.equal(city.hist.length, 41, key + " weather");
  for (const [i, day] of city.hist.entries()) {
    const date = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
    assert.equal(day.d, date, key + " weather date");
  }
  if (city.mapStory) {
    const { sizes, files } = city.mapStory;
    for (const [name, size] of Object.entries(sizes)) {
      assert.ok(size.every(value => value > 0), name);
      assert.equal(files[name].length, 2, name);
      assert.notEqual(...files[name]);
      maps++;
    }
  }
  if (!city.items) continue;
  const ids = new Set(city.items.map(item => item.i));
  assert.equal(ids.size, city.items.length, key + " item IDs");
  items += ids.size;
  assert.deepEqual(city.items.map(({ i, 全名 }) => [i, 全名]), dests[key].items.map(({ i, 全名 }) => [i, 全名]), key);
  for (const point of city.landmarks.list) {
    for (const id of point.recs) assert.ok(ids.has(id), key + "/" + point.name + " item " + id);
    for (const id of point.reviews) assert.ok(Object.hasOwn(city.rv, id), key + "/" + point.name + " review " + id);
  }
  for (const ref of city.judgeMd?.matchAll(/\[(r\d+(?:\s*[,，、]\s*r\d+)*)\]/g) ?? []) {
    for (const id of ref[1].split(/\s*[,，、]\s*/)) assert.ok(Object.hasOwn(city.rv, id), key + " review " + id);
  }
}
console.log(`${home.length} guides, ${maps} map pairs, ${items} places and activities`);

if (process.argv.includes("--pages")) {
  const base = process.env.GUIDE_PUBLIC_URL;
  assert.ok(base, "Specify GUIDE_PUBLIC_URL to check the published links");
  const titles = new Set();
  for (const card of [undefined, ...home]) {
    const path = card ? card.slug + "/" : "";
    const html = await readFile("dist/" + path + "index.html", "utf8");
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json" id="guide-data">(.+?)<\/script>/)[1]);
    assert.equal(graph.url, base + path);
    assert.ok(html.includes(`<link rel="canonical" href="${graph.url}">`));
    assert.ok(html.includes(`<meta property="og:url" content="${graph.url}">`));
    assert.equal(html.match(/<h1>/g)?.length, 1);
    assert.doesNotMatch(html, /http-equiv="refresh"/i);
    if (card) {
      assert.equal(graph.about.name, card.key);
      assert.ok(html.includes('src="../assets/'));
    } else {
      assert.equal(graph.mainEntity.numberOfItems, home.length);
      for (const c of home) assert.ok(html.includes(`href="./${c.slug}/"`));
    }
    titles.add(graph.name);
  }
  assert.equal(titles.size, home.length + 1);
  console.log(`${titles.size} static pages and their canonical links checked`);
}
