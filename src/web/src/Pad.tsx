import { Awake } from "./Visibility";
import { useContext } from "react";
import { Meter, unit } from "./Meters";
import { MixPanel } from "./ObsMixer";
import { ObsPanel, ObsPreview } from "./Obs";
import { Tool } from "./Tools";
import { additions } from "./model";
import { ExtraTile } from "./Extras";
import { AudioWidget } from "./Studio";
import { background } from "./background";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  MicOff,
  Volume2,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Disc3,
  GripVertical,
  Square,
} from "lucide-react";
import { icons, fire, warn, type Pad, type State } from "./model";
function SongTitle({ title }: { title: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const b = ref.current!,
      child = b.firstElementChild!;
    const io = new ResizeObserver(() => {
      const delta = child.scrollWidth - b.clientWidth;
      b.classList.toggle("long", delta > 2);
      b.style.setProperty("--move", -delta + "px");
      b.style.setProperty("--travel", Math.max(4, delta / 26) + "s");
    });
    io.observe(b);
    io.observe(child);
    return () => io.disconnect();
  }, [title]);
  return (
    <b ref={ref} className="songTitle">
      <span>{title}</span>
    </b>
  );
}
function Timeline({
  track,
  id,
}: {
  track: NonNullable<State["track"]>;
  id: string;
}) {
  const [draft, set] = useState<number>();
  const timer = useRef(0);
  const duration = track.duration!;
  useEffect(() => () => clearTimeout(timer.current), []);
  const time = (v: number) =>
    Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0");
  const value = draft ?? Math.round((10000 * (track.position ?? 0)) / duration);
  return (
    <div className="seekLine">
      {time((duration * value) / 10000)}
      <input
        type="range"
        min="0"
        max="10000"
        aria-label="Position de lecture"
        disabled={!track.seekable}
        value={value}
        onChange={(e) => {
          const n = e.target.valueAsNumber;
          set(n);
          clearTimeout(timer.current);
          timer.current = window.setTimeout(() => {
            fire(id, "seek", n);
            timer.current = window.setTimeout(() => set(undefined), 1000);
          }, 110);
        }}
      />
      {time(duration)}
    </div>
  );
}
function Clock() {
  const awake = useContext(Awake);
  const [date, set] = useState(new Date());
  useEffect(() => {
    if (!awake) return;
    set(new Date());
    const h = setInterval(() => set(new Date()), 1000);
    return () => clearInterval(h);
  }, [awake]);
  return (
    <>
      <strong>
        {date.toLocaleTimeString("fr", { hour: "2-digit", minute: "2-digit" })}
      </strong>
      <small>
        {date.toLocaleDateString("fr", {
          weekday: "short",
          day: "numeric",
          month: "short",
        })}
      </small>
    </>
  );
}
function Level({ pad, value }: { pad: Pad; value?: number }) {
  const [draft, set] = useState<number>();
  const last = useRef(0),
    timer = useRef<number>(0);
  const v = draft ?? value ?? 0;
  function adjust(n: number) {
    set(n);
    clearTimeout(timer.current);
    const send = () => {
      last.current = Date.now();
      fire(pad.id, "", n);
      timer.current = window.setTimeout(() => set(undefined), 450);
    };
    if (Date.now() - last.current > 55) send();
    else timer.current = window.setTimeout(send, 55);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const dial = pad.kind === "dial";
  return (
    <div
      className={dial ? "dial" : "slider"}
      style={{ "--v": v, "--level": v } as CSSProperties}
    >
      <small>{pad.name}</small>
      {dial ? (
        <div className="ring">
          <span className="dialNeedle" aria-hidden="true" />
          <div>
            <strong>{value == null ? "—" : unit(pad, v)}</strong>
          </div>
        </div>
      ) : (
        <strong>{value == null ? "—" : unit(pad, v)}</strong>
      )}
      <div className="levelTrack">
        <Meter
          id={
            pad.kind === "mix"
              ? "mix"
              : pad.kind === "micLevel"
                ? "mic"
                : "main"
          }
        />
        <input
          aria-valuetext={unit(pad, v)}
          type="range"
          aria-label={pad.name}
          disabled={value == null}
          value={v}
          onChange={(e) => adjust(+e.target.value)}
        />
      </div>
    </div>
  );
}
export function Tile({
  p,
  s,
  edit,
  selected,

  go,
}: {
  p: Pad;
  s: State;
  edit: boolean;
  selected?: boolean;
  go: (i: number) => void;
}) {
  const style = s.deck?.style;
  const Custom = Object.hasOwn(icons, p.icon)
    ? icons[p.icon]
    : icons.AudioLines;
  const k = p.kind,
    playing = s.progress[p.id] != null;
  const muted =
    k === "mic" ? s.mic?.muted : k === "mute" ? s.main?.muted : undefined;
  const I =
    k === "mic" && p.icon === "Mic" && muted
      ? MicOff
      : k === "mute" && p.icon === "VolumeX" && muted === false
        ? Volume2
        : Custom;
  const hold = k === "sound" && p.mode === "hold";
  function tap(op = "") {
    if (edit) return;
    if (s.haptics !== false) navigator.vibrate?.(10);
    if (k === "nav") return go(p.target);
    if (k === "sound" && !p.sound) return warn("Associez un son sur le PC");
    fire(p.id, op);
  }
  const transport = (
    <div className="transport">
      {(["prev", "play", "next"] as const).map((cmd, i) => {
        const C = [SkipBack, s.track?.playing ? Pause : Play, SkipForward][i];
        return (
          <button
            key={cmd}
            aria-label={["Précédent", "Lecture / pause", "Suivant"][i]}
            disabled={!s.track}
            onClick={() => tap(cmd)}
          >
            <C size={19} fill="currentColor" />
          </button>
        );
      })}
    </div>
  );
  let inner;
  if (Object.hasOwn(additions, k)) inner = <Tool p={p} s={s} edit={edit} />;
  else if (k === "window" || k === "performance")
    inner = <ExtraTile p={p} s={s} />;
  else if (["discord", "devices"].includes(k))
    inner = <AudioWidget p={p} s={s} />;
  else if (k === "obsMixer" || k === "apps") inner = <MixPanel p={p} s={s} />;
  else if (k === "obsPreview")
    inner = <ObsPreview ready={s.videoReady} id={p.id} obs={s.obs} />;
  else if (k === "obs") inner = <ObsPanel id={p.id} obs={s.obs} />;
  else if (k === "clock") inner = <Clock />;
  else if (k === "text") inner = <strong>{p.name}</strong>;
  else if (k === "transport") inner = transport;
  else if (k === "player")
    inner = (
      <div
        className="nowPlaying"
        style={
          s.track?.cover
            ? ({
                "--sleeve": "url(/art/" + s.track.cover + ")",
              } as CSSProperties)
            : undefined
        }
      >
        <div className="track">
          {s.track?.cover && (
            <img
              className="artwork"
              key={s.track.cover}
              alt="Pochette"
              src={"/art/" + s.track.cover}
              onError={(e) => (e.currentTarget.hidden = true)}
            />
          )}
          <div className={"cover " + (s.track?.playing ? "spin" : "")}>
            <Disc3 />
          </div>
          <div>
            <small>{p.name}</small>
            <SongTitle title={s.track?.title || "Aucune lecture"} />
            <span>{s.track?.artist || "Windows Media"}</span>
          </div>
        </div>
        {s.track?.duration && s.track.duration > 0 ? (
          <Timeline id={p.id} track={s.track} />
        ) : null}
        {transport}
      </div>
    );
  else if (["dial", "master", "micLevel", "mix"].includes(k))
    inner = (
      <Level
        pad={p}
        value={
          k === "mix" ? s.mix : k === "micLevel" ? s.mic?.value : s.main?.value
        }
      />
    );
  else
    inner = (
      <>
        <button
          className="key"
          aria-label={p.name}
          aria-pressed={muted}
          disabled={(k === "mic" || k === "mute") && muted == null && !edit}
          onPointerDown={(e) => {
            if (hold) {
              e.currentTarget.setPointerCapture(e.pointerId);
              tap();
            }
          }}
          onLostPointerCapture={() => {
            if (hold) tap("release");
          }}
          onClick={() => {
            if (!hold) tap();
          }}
        >
          {p.customIcon ? (
            <img
              className="customIcon"
              alt=""
              src={"/key-icon/" + p.customIcon}
            />
          ) : (
            <I />
          )}
          {k === "sound" && !!p.cell && (
            <span className="padNumber">{String(p.cell).padStart(2, "0")}</span>
          )}
          <b>{p.name}</b>
          {(k === "mic" || k === "mute") && (
            <small>
              {muted == null ? "Absent" : muted ? "Coupé" : "Actif"}
            </small>
          )}
        </button>
        {playing && (
          <>
            <svg className="runningPad" aria-hidden="true">
              <rect
                x="2"
                y="2"
                width="calc(100% - 4px)"
                height="calc(100% - 4px)"
                rx={p.paint?.radius ?? style?.radius ?? 14}
                pathLength="100"
                strokeDasharray={s.progress[p.id] * 100 + " 100"}
              />
            </svg>
            <button
              className="halt"
              aria-label="Arrêter"
              onClick={() => tap("stop")}
            >
              <Square size={13} fill="currentColor" />
            </button>
          </>
        )}
      </>
    );
  return (
    <div
      className={
        "tile " + (selected ? "selected " : "") + (playing ? "playing" : "")
      }
      style={
        {
          "--own-opacity": (p.paint?.widgetOpacity ?? 100) / 100,
          borderRadius: (p.paint?.radius ?? style?.radius ?? 14) + "px",
          borderWidth: (p.paint?.border ?? style?.border ?? 1) + "px",
          ["--depth" as string]: (p.paint?.shadow ?? style?.shadow ?? 8) + "px",
          "--widget-fill": background(p.paint).background || undefined,
          "--ink": p.paint?.ink || "#f2f3f5",
          "--text": p.paint?.ink || p.color,
          "--speed": (p.paint?.speed ?? 220) + "ms",
          "--w": p.width,
          "--h": p.height,
          "--glow": (p.glow ?? style?.glow ?? 55) / 100,
          "--tone": muted ? "#ff465c" : p.color,
        } as CSSProperties
      }
      data-muted={muted}
      data-titles={p.titles ?? style?.titles ?? true}
      data-motion={p.paint?.motion ?? "press"}
      onPointerDown={(e) => {
        if (!edit && s.animations !== false)
          e.currentTarget.classList.add("animate");
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget)
          e.currentTarget.classList.remove("animate");
      }}
    >
      <div className="face" inert={edit}>
        {inner}
      </div>
      {edit && <GripVertical className="grip" size={14} />}
    </div>
  );
}
