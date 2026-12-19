// 来源：4341 组件库「页签与导航 / transitions-tabs-sliding」（transitions.dev）。
// 只换了内容：标签可以带数字和小圆点；做工（滑块位移、键盘、ResizeObserver）照原样。
import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import "./sliding-tabs.css";

export function SlidingTabs({ tabs, value, onChange }: { tabs: ReactNode[]; value: number; onChange: (i: number) => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const activeRef = useRef(value);
  const mounted = useRef(false);
  activeRef.current = value;

  const moveTo = useCallback((idx: number, animate: boolean) => {
    const tab = tabRefs.current[idx], pill = pillRef.current;
    if (!tab || !pill) return;
    if (!animate) {
      const prev = pill.style.transition;
      pill.style.transition = "none";
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
      void pill.offsetWidth;
      pill.style.transition = prev;
    } else {
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
    }
  }, []);

  useLayoutEffect(() => { moveTo(value, mounted.current); mounted.current = true; }, [value, moveTo]);
  useEffect(() => {
    const on = () => moveTo(activeRef.current, false);
    window.addEventListener("resize", on);
    const ro = rootRef.current ? new ResizeObserver(on) : null;
    if (rootRef.current && ro) ro.observe(rootRef.current);
    return () => { window.removeEventListener("resize", on); ro?.disconnect(); };
  }, [moveTo]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let n = -1;
    if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    if (n < 0) return;
    e.preventDefault(); onChange(n); tabRefs.current[n]?.focus();
  };

  return (
    <div className="transitions-tabs-sliding-scope">
      <div ref={rootRef} className="transitions-tabs-sliding-tabs" role="tablist">
        <span ref={pillRef} className="transitions-tabs-sliding-pill" aria-hidden="true" />
        {tabs.map((t, i) => (
          <button key={i} ref={(el) => { tabRefs.current[i] = el; }} type="button" className="transitions-tabs-sliding-tab"
            role="tab" aria-selected={i === value} tabIndex={i === value ? 0 : -1} onClick={() => onChange(i)} onKeyDown={(e) => onKey(e, i)}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
