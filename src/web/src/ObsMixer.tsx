import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { fire, type State } from "./model";

type Channel = NonNullable<State["obsMix"]>[number];
function Strip({
  id,
  channel,
  peak,
}: {
  id: string;
  channel: Channel;
  peak?: number;
}) {
  const { name, muted, db } = channel;
  const [draft, set] = useState<number>();
  const pending = useRef<number | undefined>(undefined),
    release = useRef<number | undefined>(undefined),
    latest = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(pending.current);
      clearTimeout(release.current);
    },
    [],
  );
  function change(value: number) {
    set(value);
    latest.current = value;
    if (pending.current === undefined)
      pending.current = window.setTimeout(() => {
        pending.current = undefined;
        fire(id, "level", latest.current, name);
      }, 65);
    clearTimeout(release.current);
    release.current = window.setTimeout(() => set(undefined), 450);
  }
  const value = draft ?? db;
  const Icon = muted ? VolumeX : Volume2;
  const level = typeof peak === "number" ? peak : undefined;
  return (
    <div className="obsStrip">
      <button
        aria-pressed={muted}
        aria-label={(muted ? "Réactiver " : "Couper ") + name}
        onClick={() => fire(id, "mute", muted ? 0 : 1, name)}
      >
        <Icon size={18} />
      </button>
      <div>
        <div className="obsRead">
          <b title={name}>{name}</b>
          <span>
            {level === undefined ? "—" : level <= -60 ? "−∞" : level} dBFS
          </span>
          <strong>{value <= -60 ? "−∞" : value} dB</strong>
        </div>
        <div className="obsMeter" aria-label={"Crête " + name}>
          <div
            style={{
              clipPath:
                "inset(0 " +
                Math.min(100, Math.max(0, (-(level ?? -60) * 100) / 60)) +
                "% 0 0)",
            }}
          />
        </div>
        <input
          aria-label={"Volume OBS " + name}
          type="range"
          min={-60}
          max={6}
          step={1}
          value={Math.max(-60, Math.round(value))}
          onChange={(e) => change(e.currentTarget.valueAsNumber)}
        />
      </div>
    </div>
  );
}
export function ObsMixer({ id, s }: { id: string; s: State }) {
  if (s.obs?.status !== "Connecté" || !s.obsMix?.length)
    return (
      <div className="obsOffline">
        Mixeur OBS
        <small>
          {s.obs?.status === "Connecté"
            ? "Aucune source audio disponible"
            : (s.obs?.status ?? "Hors ligne")}
        </small>
      </div>
    );
  return (
    <div className="obsMixer">
      {s.obsMix.map((channel) => (
        <Strip
          key={channel.name}
          channel={channel}
          id={id}
          peak={s.obsLevels?.[channel.name]}
        />
      ))}
    </div>
  );
}
