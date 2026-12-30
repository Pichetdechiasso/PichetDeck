import { background } from "./background";
import { useState, useEffect, type PointerEvent } from "react";
import { Tile } from "./Pad";
import type { Box, Pad, Sheet, State } from "./model";
export const axis = (portrait: boolean) => (portrait ? "tall" : "wide");
const round = (v: number) => Math.round(v * 100) / 100;
export function layout(pads: Pad[], portrait: boolean) {
  const cols = portrait ? 2 : 4,
    rows = portrait ? 6 : 3;
  const out: Record<string, Box> = {};
  for (const p of pads) {
    const b = p[axis(portrait)];
    if (b) out[p.id] = b;
  }
  for (const p of pads) {
    if (out[p.id]) continue;
    const w = (Math.min(cols, p.width) * 100) / cols,
      h = (p.height * 100) / rows;
    for (let i = 0; ; i++) {
      const x = ((i % cols) * 100) / cols,
        y = (Math.floor(i / cols) * 100) / rows;
      if (
        x + w > 100 ||
        Object.values(out).some(
          (b) =>
            x < b.x + b.w - 0.03 &&
            x + w > b.x + 0.03 &&
            y < b.y + b.h - 0.03 &&
            y + h > b.y + 0.03,
        )
      )
        continue;
      out[p.id] = { x, y: round(y), w, h: round(h) };
      break;
    }
  }
  return out;
}
export function constrain(b: Box) {
  const w = round(Math.min(100, Math.max(10, b.w))),
    h = round(Math.min(100, Math.max(10, b.h)));
  return {
    x: round(Math.max(0, Math.min(100 - w, b.x))),
    y: round(Math.max(0, Math.min(24000, b.y))),
    w,
    h,
  };
}
type Props = {
  page: Sheet;
  s: State;
  edit?: boolean;
  selected?: string;
  portrait?: boolean;
  pick?: (id: string) => void;
  commit?: (id: string, b: Box) => void;
  go: (i: number) => void;
};
export function Board({
  page,
  s,
  edit = false,
  selected,
  portrait,
  pick,
  commit,
  go,
}: Props) {
  const [vertical, set] = useState(
    matchMedia("(orientation:portrait)").matches,
  );
  useEffect(() => {
    const q = matchMedia("(orientation:portrait)");
    const rotate = () => set(q.matches);
    q.addEventListener("change", rotate);
    return () => q.removeEventListener("change", rotate);
  }, []);
  const [draft, preview] = useState<{ id: string; b: Box }>();
  const boxes = layout(page.pads, portrait ?? vertical);
  const [lines, guide] = useState<{ x?: number; y?: number }>({});
  function start(e: PointerEvent<HTMLDivElement>, id: string) {
    if (!edit || e.button !== 0) return;
    e.preventDefault();
    pick?.(id);
    const el = e.currentTarget,
      grid = el.parentElement!,
      origin = boxes[id],
      sx = e.clientX,
      sy = e.clientY,
      scroll = grid.scrollTop;
    const corner = (e.target as HTMLElement).dataset.corner ?? "";
    el.setPointerCapture(e.pointerId);
    let last: Box | undefined;
    el.onpointermove = (ev) => {
      const snap = (n: number) => (ev.shiftKey ? Math.round(n / 5) * 5 : n);
      if (ev.clientY > grid.getBoundingClientRect().bottom - 8)
        grid.scrollTop += 8;
      if (ev.clientY < grid.getBoundingClientRect().top + 8)
        grid.scrollTop -= 8;
      const dx = ((ev.clientX - sx) * 100) / grid.clientWidth,
        dy =
          ((ev.clientY - sy + grid.scrollTop - scroll) * 100) /
          grid.clientHeight;
      let { x, y, w, h } = origin;
      if (!corner) {
        x = snap(x + dx);
        y = snap(y + dy);
        if (!ev.altKey && !ev.shiftKey) {
          const align = (
            start: number,
            length: number,
            dim: "x" | "y",
            size: number,
          ) => {
            const anchors = [0, 50, 100];
            for (const [key, b] of Object.entries(boxes)) {
              if (key === id) continue;
              const len = dim === "x" ? b.w : b.h;
              anchors.push(b[dim], b[dim] + len / 2, b[dim] + len);
            }
            let delta = 500 / size,
              marker: number | undefined;
            for (const a of anchors)
              for (const edge of [start, start + length / 2, start + length]) {
                const diff = a - edge;
                if (Math.abs(diff) < Math.abs(delta)) {
                  delta = diff;
                  marker = a;
                }
              }
            return { n: marker === undefined ? start : start + delta, marker };
          };
          const h1 = align(x, w, "x", grid.clientWidth),
            v1 = align(y, h, "y", grid.clientHeight);
          x = h1.n;
          y = v1.n;
          guide({ x: h1.marker, y: v1.marker });
        } else guide({});
      }
      if (corner.includes("e")) w = Math.min(100 - x, snap(w + dx));
      if (corner.includes("s")) h = snap(h + dy);
      if (corner.includes("w")) {
        const right = x + w;
        x = Math.max(0, Math.min(right - 10, snap(x + dx)));
        w = right - x;
      }
      if (corner.includes("n")) {
        const bottom = y + h;
        y = Math.max(0, Math.min(bottom - 10, snap(y + dy)));
        h = bottom - y;
      }
      last = constrain({ x, y, w, h });
      preview({ id, b: last });
    };
    el.onlostpointercapture = () => {
      el.onpointermove = null;
      el.onlostpointercapture = null;
      preview(undefined);
      guide({});
      if (last) commit?.(id, last);
    };
    el.onpointercancel = () => {
      last = undefined;
    };
  }
  return (
    <div
      className={
        "grid board " +
        (page.paint?.image === "aurora" ? "aurora " : "") +
        (edit ? "editing" : "")
      }
      style={{
        ...background(page.paint),
        ["--shade" as string]: (page.paint?.shade ?? 45) / 100,
      }}
    >
      {lines.x != null && (
        <i className="guide gx" style={{ left: lines.x + "%" }} />
      )}
      {lines.y != null && (
        <i className="guide gy" style={{ top: lines.y + "%" }} />
      )}
      {page.pads.map((p) => {
        const b = draft?.id === p.id ? draft.b : boxes[p.id];
        return (
          <div
            className={"slot " + (edit && p.id === selected ? "chosen" : "")}
            data-id={p.id}
            key={p.id}
            style={{
              left: b.x + "%",
              top: b.y + "%",
              width: b.w + "%",
              height: b.h + "%",
            }}
            onPointerDown={(e) => start(e, p.id)}
          >
            <Tile
              p={p}
              s={s}
              edit={edit}
              selected={edit && selected === p.id}
              go={go}
            />
            {edit &&
              p.id === selected &&
              ["nw", "ne", "se", "sw"].map((c) => (
                <span className={"handle " + c} key={c} data-corner={c} />
              ))}
          </div>
        );
      })}
      {!page.pads.length && <p>Déposez un widget ou un fichier audio</p>}
    </div>
  );
}
