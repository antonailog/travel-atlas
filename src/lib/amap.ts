import { pinPhoto } from "@/lib/photos";
// 只使用浏览器端地图标识，鉴权由同源服务代理完成。
declare global { interface Window { AMap: any; _AMapSecurityConfig?: { serviceHost: string } } }
let ready: Promise<boolean> | null = null;
export function loadAmap(): Promise<boolean> {
  if (window.AMap?.Map) return Promise.resolve(true);
  const key = import.meta.env.VITE_AMAP_JS_KEY;
  if (!key) return Promise.resolve(false);
  if (!ready) ready = new Promise<boolean>((resolve) => {
    window._AMapSecurityConfig = { serviceHost: location.origin + "/_AMapService" };
    const s = document.createElement("script");
    const finish = () => { clearTimeout(timer); resolve(!!window.AMap?.Map); };
    const timer = setTimeout(finish, 15000);
    s.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}&plugin=AMap.ToolBar`;
    s.onload = s.onerror = finish;
    document.head.appendChild(s);
  }).then((ok) => { if (!ok) ready = null; return ok; });
  return ready;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

/** 带实拍圆图和名字的标记；ref 是只做参照的点（机场），画成小图标 */
export function photoMarker(name: string, img?: string, ref?: boolean) {
  const el = document.createElement("div");
  el.className = "amk" + (ref ? " ref" : "");
  el.innerHTML = ref
    ? `<div class="amk-im">✈</div><div class="amk-lb">${esc(name)}</div>`
    : `<div class="amk-im">${img ? `<img loading="lazy" decoding="async" src="${esc(pinPhoto(img))}">` : ""}</div><div class="amk-lb">${esc(name)}</div>`;
  return el;
}

/** 推荐项定位时的红色标记 */
export function poiMarker(name: string) {
  const el = document.createElement("div");
  el.className = "poi";
  el.innerHTML = `<b>${esc(name)}</b><i></i>`;
  return el;
}

/** 名字按顺序摆：先试圆点下面，再试右边、左边；和已经摆上的名字、照片圆点重叠的，或者出了地图、压在右上角缩放按钮下的，先藏起来，放大或悬停再露 */
export function labelLayout(map: any, items: { el: HTMLElement; loc: [number, number]; name: string }[]) {
  type R = { l: number; r: number; t: number; b: number };
  const sz = map.getSize?.(), W: number = sz?.getWidth?.() ?? sz?.width ?? 1e4, H: number = sz?.getHeight?.() ?? sz?.height ?? 1e4;
  const placed: R[] = [{ l: W - 52, r: W, t: 0, b: 84 }];   // 右上角的缩放按钮
  const inside = (a: R) => a.l >= 4 && a.r <= W - 4 && a.t >= 4 && a.b <= H - 4;
  const hit = (a: R) => !inside(a) || placed.some((q) => !(a.r < q.l || a.l > q.r || a.b < q.t || a.t > q.b));
  const pos = items.map(({ el, loc, name }) => {
    const px = map.lngLatToContainer(loc), x = px.getX ? px.getX() : px.x, y = px.getY ? px.getY() : px.y;
    placed.push({ l: x - 22, r: x + 22, t: y - 44, b: y });   // 先把所有圆点占上，名字避开圆点
    return { el, x, y, w: name.length * 12.5 + 16 };
  });
  pos.forEach(({ el, x, y, w }) => {
    const opts: [string, R][] = [["", { l: x - w / 2, r: x + w / 2, t: y + 2, b: y + 22 }], ["lr", { l: x + 24, r: x + 24 + w, t: y - 32, b: y - 12 }], ["ll", { l: x - 24 - w, r: x - 24, t: y - 32, b: y - 12 }]];
    // 选中的那个一定露名字：没有空位时，挑一个不出地图的位置压着别人放
    const got = opts.find(([, r]) => !hit(r)) ?? (el.classList.contains("on") ? opts.find(([, r]) => inside(r)) ?? opts[0] : undefined);
    el.classList.toggle("lbl", !!got);
    el.classList.toggle("lr", got?.[0] === "lr");
    el.classList.toggle("ll", got?.[0] === "ll");
    if (got) placed.push(got[1]);
  });
}

/** 两点直线距离（公里），坐标是高德的经纬度 */
export function km(a: [number, number], b: [number, number]) {
  const t = Math.PI / 180, dLa = (b[1] - a[1]) * t, dLo = (b[0] - a[0]) * t;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[1] * t) * Math.cos(b[1] * t) * Math.sin(dLo / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
export const kmText = (d: number) => `${d < 10 ? d.toFixed(1) : Math.round(d)} 公里`;
