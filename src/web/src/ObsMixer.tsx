import { useEffect, useRef, useState } from "react";
import {
  Volume2,
  VolumeX,
  ArrowUp,
  ArrowDown,
  Pin,
  Eye,
  EyeOff,
} from "lucide-react";
import { fire, type Pad, type State, type StripConfig } from "./model";
import { Meter, unit } from "./Meters";
export function sources(s: State, p: Pad) {
  const available =
    p.kind === "obsMixer"
      ? (s.obsMix ?? []).map((x) => ({ ...x, id: x.name, volume: x.db }))
      : [s.padFeedback, s.monitor, ...(s.audio?.apps ?? [])].filter((x) => !!x);
  const entries = new Map(available.map((a) => [a.id, a]));
  const order = new Map((p.strips ?? []).map((x) => [x.id, x]));
  for (const a of available)
    if (!order.has(a.id))
      order.set(a.id, { id: a.id, label: "", hidden: false, pinned: false });
  return [...order.values()].map((c) => ({
    config: c,
    channel: entries.get(c.id),
  }));
}
export function StripSettings({
  p,
  s,
  patch,
}: {
  p: Pad;
  s: State;
  patch: (x: Partial<Pad>) => void;
}) {
  const rows = sources(s, p);
  function save(i: number, values: Partial<StripConfig>, move = 0) {
    const configs = rows.map(({ config, channel }) => ({
      ...config,
      original: channel?.name ?? config.original,
    }));
    Object.assign(configs[i], values);
    if (move) configs.splice(i + move, 0, configs.splice(i, 1)[0]);
    patch({ strips: configs });
  }
  return (
    <details className="channels">
      <summary>Sources et ordre</summary>
      {rows.length === 0 && <p>Ouvrez une source audio pour la configurer.</p>}
      {rows.map(({ config: c, channel: a }, i) => (
        <div key={c.id}>
          <input
            placeholder={a?.name || c.original || c.id}
            aria-label={"Nom de " + (a?.name || c.original || c.id)}
            maxLength={80}
            value={c.label}
            onChange={(e) => save(i, { label: e.target.value })}
          />
          <div className="row">
            {[ArrowUp, ArrowDown, Pin, c.hidden ? EyeOff : Eye].map(
              (Icon, j) => (
                <button
                  key={j}
                  title={["Monter", "Descendre", "Épingler", "Masquer"][j]}
                  disabled={
                    (j === 0 && i === 0) || (j === 1 && i === rows.length - 1)
                  }
                  aria-pressed={
                    j === 2 ? c.pinned : j === 3 ? c.hidden : undefined
                  }
                  onClick={() =>
                    save(
                      i,
                      j === 2
                        ? { pinned: !c.pinned }
                        : j === 3
                          ? { hidden: !c.hidden }
                          : {},
                      j === 0 ? -1 : j === 1 ? 1 : 0,
                    )
                  }
                >
                  <Icon size={16} />
                </button>
              ),
            )}
          </div>
        </div>
      ))}
      <button onClick={() => patch({ strips: [] })}>
        Rétablir l’ordre automatique
      </button>
    </details>
  );
}
type Source = ReturnType<typeof sources>[number];
function Strip({ p, row }: { p: Pad; row: Source }) {
  const { channel: a, config: c } = row,
    obs = p.kind === "obsMixer";
  const [draft, set] = useState<number>();
  const pending = useRef(0),
    release = useRef(0),
    latest = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(pending.current);
      clearTimeout(release.current);
    },
    [],
  );
  function change(n: number) {
    latest.current = n;
    set(n);
    if (!pending.current)
      pending.current = window.setTimeout(() => {
        pending.current = 0;
        fire(p.id, "level", latest.current, c.id);
      }, 65);
    clearTimeout(release.current);
    release.current = window.setTimeout(() => set(undefined), obs ? 550 : 950);
  }
  const value = draft ?? a?.volume ?? 0,
    name = c.label || a?.name || c.original || c.id,
    caption = a ? unit(p, value) : "Absent";
  const Icon = a?.muted ? VolumeX : Volume2;
  return (
    <div className={"fader" + (obs ? " obsStrip" : "")}>
      <button
        disabled={!a}
        aria-label={
          (obs ? (a?.muted ? "Réactiver " : "Couper ") : "Muet ") + name
        }
        aria-pressed={!!a?.muted}
        className={a?.muted ? "danger" : ""}
        onClick={() =>
          fire(
            p.id,
            obs ? "mute" : "toggle",
            obs ? (a?.muted ? 0 : 1) : undefined,
            c.id,
          )
        }
      >
        <Icon size={19} />
      </button>
      <div>
        <div className="stripLabel">
          <b title={name}>{name}</b>
          <strong>{caption}</strong>
        </div>
        <div className="levelTrack">
          <Meter id={(obs ? "obs/" : "") + c.id} />
          <input
            aria-label={(obs ? "Volume OBS " : "") + name}
            aria-valuetext={caption}
            type="range"
            min={obs ? -60 : 0}
            max={obs ? 6 : 100}
            step={1}
            value={Math.round(value)}
            disabled={!a}
            onChange={(e) => change(e.currentTarget.valueAsNumber)}
          />
        </div>
      </div>
    </div>
  );
}
export function MixPanel({ p, s }: { p: Pad; s: State }) {
  const obs = p.kind === "obsMixer",
    rows = sources(s, p).filter(
      ({ config: c, channel: a }) => !c.hidden && (c.pinned || a),
    );
  return (
    <div
      className={
        "studio consoleMix" +
        (p.vertical ? " upright" : "") +
        (obs ? " obsMixer" : "")
      }
    >
      <small>
        {p.name} · {rows.length}
      </small>
      {rows.map((row) => (
        <Strip key={row.config.id} row={row} p={p} />
      ))}
      {!rows.length && (
        <p>
          {obs && s.obs?.status !== "Connecté"
            ? (s.obs?.status ?? "OBS hors ligne")
            : "Aucune piste visible"}
        </p>
      )}
    </div>
  );
}
