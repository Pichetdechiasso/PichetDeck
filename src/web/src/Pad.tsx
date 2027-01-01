import { ObsMixer } from "./ObsMixer";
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
function Clock() {
  const [date, set] = useState(new Date());
  useEffect(() => {
    const h = setInterval(() => set(new Date()), 1000);
    return () => clearInterval(h);
  }, []);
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
            <strong>{value == null ? "—" : v + "%"}</strong>
          </div>
        </div>
      ) : (
        <strong>{value == null ? "—" : v + "%"}</strong>
      )}
      <input
        type="range"
        aria-label={pad.name}
        disabled={value == null}
        value={v}
        onChange={(e) => adjust(+e.target.value)}
      />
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
  else if (["apps", "discord", "devices"].includes(k))
    inner = <AudioWidget p={p} s={s} />;
  else if (k === "obsMixer") inner = <ObsMixer id={p.id} s={s} />;
  else if (k === "obsPreview")
    inner = <ObsPreview ready={s.videoReady} id={p.id} obs={s.obs} />;
  else if (k === "obs") inner = <ObsPanel id={p.id} obs={s.obs} />;
  else if (k === "clock") inner = <Clock />;
  else if (k === "text") inner = <strong>{p.name}</strong>;
  else if (k === "transport") inner = transport;
  else if (k === "player")
    inner = (
      <>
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
            <b>{s.track?.title || "Aucune lecture"}</b>
            <span>{s.track?.artist || "Windows Media"}</span>
          </div>
        </div>
        {transport}
      </>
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
          <b>{p.name}</b>
          {(k === "mic" || k === "mute") && (
            <small>
              {muted == null ? "Absent" : muted ? "Coupé" : "Actif"}
            </small>
          )}
        </button>
        {playing && (
          <>
            <i style={{ width: s.progress[p.id] * 100 + "%" }} />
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
          borderRadius: (p.paint?.radius ?? 13) + "px",
          borderWidth: (p.paint?.border ?? 1) + "px",
          boxShadow:
            p.paint?.shadow === undefined || p.paint.shadow === 8
              ? undefined
              : p.paint.shadow
                ? "0 3px " + p.paint.shadow + "px #000b"
                : "none",
          "--widget-fill": background(p.paint).background || undefined,
          "--ink": p.paint?.ink || "#f2f3f5",
          "--text": p.paint?.ink || p.color,
          "--speed": (p.paint?.speed ?? 220) + "ms",
          "--w": p.width,
          "--h": p.height,
          "--tone": muted ? "#ff465c" : p.color,
        } as CSSProperties
      }
      data-muted={muted}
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
