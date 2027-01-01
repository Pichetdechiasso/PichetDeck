import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Board } from "./Board";
import { isVideo } from "./background";
import { type Sheet, type State } from "./model";
import { Logo } from "./main";
export const perf = { swipe: 0 };
export function swipeStart() {
  const t = performance.now();
  requestAnimationFrame(() => {
    perf.swipe = performance.now() - t;
  });
}
const Cached = memo(
  Board,
  (a, b) =>
    !a.awake &&
    !b.awake &&
    a.evict === b.evict &&
    a.page === b.page &&
    a.s.deck === b.s.deck &&
    a.s.videoReady === b.s.videoReady &&
    a.s.largePortrait === b.s.largePortrait &&
    a.s.obs === b.s.obs,
);
export function Pages({
  pages,
  index,
  s,
  go,
}: {
  pages: Sheet[];
  index: number;
  s: State;
  go: (i: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null),
    prev = useRef(index),
    last = useRef(-1000);
  const [loaded, load] = useState(false),
    [percent, setPercent] = useState(0),
    [limited, limit] = useState(
      () =>
        ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ??
          8) <= 2,
    );
  const key = JSON.stringify(pages.map((p) => p.paint?.image || ""));
  useEffect(() => {
    let done = false,
      count = 0;
    const jobs: Promise<unknown>[] = [document.fonts.ready];
    const low =
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ??
        8) <= 2;
    if (low) limit(true);
    for (const id of new Set<string>(JSON.parse(key))) {
      if (!id || id === "aurora" || isVideo(id)) continue;
      const image = new Image();
      image.src = "/art/" + id;
      jobs.push(image.decode());
    }
    if (!low)
      for (const v of ref.current!.querySelectorAll<HTMLVideoElement>(
        ".pageVideo",
      ))
        if (v.readyState < 2)
          jobs.push(
            new Promise<void>((ok) => {
              v.addEventListener("loadeddata", () => ok(), { once: true });
              v.addEventListener("error", () => ok(), { once: true });
            }),
          );
    const timer = setTimeout(() => {
      if (!done) load(true);
    }, 4500);
    jobs.forEach((job) =>
      job
        .catch(() => null)
        .then(() => {
          if (done) return;
          setPercent(Math.round((++count * 100) / jobs.length));
          if (count === jobs.length) load(true);
        }),
    );
    const pressure = () => limit(true);
    window.addEventListener("memorypressure", pressure);
    return () => {
      done = true;
      clearTimeout(timer);
      window.removeEventListener("memorypressure", pressure);
    };
  }, [key]);
  useLayoutEffect(() => {
    if (index === prev.current) return;
    const root = ref.current!;
    prev.current = index;
    const t = performance.now(),
      rapid = t - last.current < 190;
    last.current = t;
    const dots = root.querySelector<HTMLElement>(".pageDots");
    dots?.getAnimations().forEach((x) => x.cancel());
    dots?.animate(
      [{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.77 }, { opacity: 0 }],
      { duration: 1000 },
    );
    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>(".sheet:not([hidden]) .slot"),
    );
    if (
      s.animations === false ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    if (rapid) return;
    for (let i = nodes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [nodes[i], nodes[j]] = [nodes[j], nodes[i]];
    }
    const effects = nodes.map((node, i) =>
      node.animate(
        [
          { opacity: 0, transform: "translateY(6px) scale(.96)" },
          { opacity: 1, transform: "none" },
        ],
        {
          delay: (72 * i) / Math.max(1, nodes.length - 1),
          duration: 108,
          easing: "ease-out",
          fill: "backwards",
        },
      ),
    );
    return () => effects.forEach((a) => a.cancel());
  }, [index, s.animations]);
  return (
    <div ref={ref} className="pageCache">
      {pages.map((page, i) => (
        <div key={i} className="sheet" hidden={i !== index} inert={i !== index}>
          <Cached
            page={page}
            s={s}
            awake={i === index}
            go={go}
            evict={
              limited &&
              Math.min(
                Math.abs(index - i),
                pages.length - Math.abs(index - i),
              ) > 1
            }
          />
        </div>
      ))}
      {!loaded && (
        <div className="boot80">
          <Logo />
          <progress max={100} value={percent} />
          <span>{percent} %</span>
        </div>
      )}
      {pages.length > 1 && (
        <div className="pageDots" aria-hidden>
          {pages.map((_, i) => (
            <span className={index === i ? "lit" : ""} key={i} />
          ))}
        </div>
      )}
    </div>
  );
}
export function LiveStats() {
  const [info, update] = useState("");
  useEffect(() => {
    let frames = 0,
      frame = 0,
      last = performance.now(),
      ping = "—",
      lastPing = -5000;
    const controller = new AbortController();
    function tick(t: number) {
      frames++;
      if (t - last > 1000) {
        const video = document.querySelector<HTMLVideoElement>(
          ".sheet:not([hidden]) .obsReturn video",
        );
        const memory = (
          performance as Performance & { memory?: { usedJSHeapSize: number } }
        ).memory;
        update(
          [
            Math.round((frames * 1000) / (t - last)) + " i/s",
            "HTTP " + ping + " ms",
            "Swipe " + perf.swipe.toFixed(1) + " ms",
            video?.videoWidth
              ? video.videoWidth +
                "×" +
                video.videoHeight +
                " " +
                video.parentElement?.querySelector("b")?.textContent
              : "",
            memory
              ? Math.round(memory.usedJSHeapSize / 1048576) + " Mo JS"
              : "",
          ]
            .filter(Boolean)
            .join(" · "),
        );
        frames = 0;
        last = t;
        if (t - lastPing > 3000) {
          lastPing = t;
          const start = performance.now();
          fetch("/ping", {
            cache: "no-store",
            signal: controller.signal,
          })
            .then(() => (ping = (performance.now() - start).toFixed(1)))
            .catch(() => (ping = "—"));
        }
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, []);
  return <output className="liveStats">{info || "Mesures…"}</output>;
}
