// 独立部署未配置地图或地图服务不可用时，仍可从坐标打开对应地点。
export function MapLinks({ name, loc }: { name: string; loc: [number, number] }) {
  const query = new URLSearchParams({ position: loc.join(","), name });
  return (
    <div className="grid h-full place-items-center gap-2 bg-soft p-5 text-center text-sm text-mute">
      <div>
        <p>暂时无法载入互动地图</p>
        <a className="mt-3 inline-block rounded-full bg-white px-4 py-2 font-semibold text-ink shadow-sm"
          href={`https://uri.amap.com/marker?${query}`} target="_blank" rel="noreferrer">
          在高德地图查看{name}
        </a>
      </div>
    </div>
  );
}
