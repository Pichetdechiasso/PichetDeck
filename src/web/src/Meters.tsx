import { useEffect, useRef } from "react";
import { type Pad } from "./model";
let levels: Record<string, number> = {},
  last = 0;
const taps = new Set<(t: number) => void>();
let raf = 0,
  previousFrame = 0;
export function meters(values: Record<string, number>) {
  levels = values;
  last = performance.now();
  if (!raf) raf = requestAnimationFrame(draw);
}
function draw(t: number) {
  raf = 0;
  if (document.hidden) return;
  if (t - previousFrame >= 15) {
    previousFrame = t;
    for (const tap of taps) tap(t);
  }
  if (taps.size && t - last < 1750) raf = requestAnimationFrame(draw);
}
export function Meter({ id }: { id: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = ref.current!;
    let level = 0,
      peak = 0,
      until = 0,
      prev = 0,
      priorDb: number | undefined,
      initialized = false;
    function render(t: number) {
      const db = t - last < 1600 ? levels[id] : undefined;
      const target =
        db == null ? 0 : Math.min(100, Math.max(0, ((db + 60) * 100) / 60));
      if (
        initialized &&
        priorDb === db &&
        Math.abs(level - target) < 0.05 &&
        Math.abs(peak - target) < 0.05
      ) {
        prev = t;
        return;
      }
      initialized = true;
      priorDb = db;
      const step = Math.min(
        1,
        Math.max(0, t - prev) / (target > level ? 35 : 130),
      );
      prev = t;
      level += (target - level) * step;
      if (target >= peak) {
        peak = target;
        until = t + 1000;
      } else if (t > until) peak = Math.max(level, peak - step * 5);
      node.style.setProperty(
        "--signal",
        (db == null ? 0 : level).toFixed(1) + "%",
      );
      node.style.setProperty(
        "--crest",
        (db == null ? 0 : peak).toFixed(1) + "%",
      );
      node.classList.toggle("noMeter", db == null);
      node.style.setProperty("--present", peak > 1 ? "1" : "0");
      node.title =
        db == null
          ? "Mesure indisponible"
          : db <= -60
            ? "Silence"
            : db + " dBFS";
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        taps.add(render);
        render(performance.now());
      } else taps.delete(render);
    });
    io.observe(node);
    return () => {
      io.disconnect();
      taps.delete(render);
    };
  }, [id]);
  return (
    <span aria-hidden="true" ref={ref} className="signal noMeter">
      <span />
    </span>
  );
}
export function unit(p: Pad, v: number) {
  const obs = p.kind === "obsMixer";
  const db = p.unit === "db" || (p.unit !== "percent" && obs);
  if (db) {
    const n = obs
      ? v
      : v === 0
        ? -Infinity
        : Math.round(20 * Math.log10(v / 100));
    return (n <= -60 ? "−∞" : n) + " dB";
  }
  return (
    (obs ? (v <= -60 ? 0 : Math.round(100 * Math.pow(10, v / 20))) : v) + "%"
  );
}
