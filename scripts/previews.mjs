// 仅处理已发布的 WebP 实景照片。给静态服务器准备列表预览和地图小图。
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { access, copyFile, mkdir, readFile, readdir, rename, stat, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";

const run = promisify(execFile);
const [source, target = source] = process.argv.slice(2);
if (!source) throw Error("Usage: node scripts/previews.mjs <media> [output-media]");
const sourceDir = resolve(source);
const media = resolve(target);
const catalog = JSON.parse(await readFile(new URL("../src/data/site.json", import.meta.url), "utf8"));
const pins = new Set();
for (const { slug } of catalog.home) {
  const city = JSON.parse(await readFile(new URL(`../src/data/cities/${slug}.json`, import.meta.url), "utf8"));
  for (const place of [...city.places, ...(city.landmarks?.list || [])]) {
    const photo = place.photos[0];
    if (photo) pins.add(photo.split("/").pop());
  }
}
const files = (await readdir(sourceDir)).filter((name) => /^p-[0-9a-f]{20}\.webp$/.test(name));
if (!files.length) throw Error("No published photos in media directory");
await run("cwebp", ["-version"]);

// RIFF 图像头中的真实尺寸用来避免放大小图。
function dimensions(b) {
  switch (b.toString("ascii", 12, 16)) {
    case "VP8 ": return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
    case "VP8X": return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    case "VP8L": {
      const size = b.readUInt32LE(21);
      return [(size & 16383) + 1, ((size >>> 14) & 16383) + 1];
    }
    default: throw Error("Unrecognized WebP header");
  }
}

async function generate(name, folder, limit, quality) {
  const src = join(sourceDir, name);
  const dest = join(media, folder, name);
  if (await access(dest).then(() => true, () => false)) return;
  const bytes = await readFile(src);
  const [w, h] = dimensions(bytes);
  const scale = w >= h ? [limit, 0] : [0, limit];
  if (Math.max(w, h) <= limit || bytes.length < 8000) return copyFile(src, dest);
  const temp = dest + "." + process.pid + ".tmp";
  try {
    await run("cwebp", ["-quiet", "-metadata", "none", "-m", "3", "-q", String(quality),
      "-resize", ...scale.map(String), src, "-o", temp]);
    if ((await stat(temp)).size < bytes.length) await rename(temp, dest);
    else await copyFile(src, dest);
  } finally {
    await unlink(temp).catch(() => {});
  }
}
for (const folder of ["preview-v1", "pin-v1"]) await mkdir(join(media, folder), { recursive: true });
let next = 0;
async function worker() {
  while (next < files.length) {
    const name = files[next++];
    await generate(name, "preview-v1", 768, 76);
    if (pins.has(name)) await generate(name, "pin-v1", 192, 72);
    if (next % 500 === 0) console.log(next, "/", files.length);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log("Photos", files.length, "Pin images", files.filter((name) => pins.has(name)).length);
