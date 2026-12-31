import { useState, useRef, useEffect } from "react";
import { Mic, Headphones, Volume2, VolumeX, AudioLines } from "lucide-react";
import { type Pad, type State, fire } from "./model";
export type Endpoint = {
  id: string;
  name: string;
  input: boolean;
  selected: boolean;
  pichet: boolean;
};
export type Channel = {
  id: string;
  name: string;
  volume: number;
  muted: boolean;
};
export type StudioState = {
  devices: Endpoint[];
  apps: Channel[];
  discord: boolean;
};
function Fader({ app, p }: { app: Channel; p: Pad }) {
  const [draft, set] = useState<number>();
  const last = useRef(0),
    timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  function slide(value: number) {
    set(value);
    clearTimeout(timer.current);
    const send = () => {
      last.current = Date.now();
      fire(p.id, "level", value, app.id);
      timer.current = window.setTimeout(() => set(undefined), 950);
    };
    timer.current = window.setTimeout(
      send,
      Math.max(0, 80 - (Date.now() - last.current)),
    );
  }
  return (
    <div
      className="fader"
      style={{ "--level": draft ?? app.volume } as React.CSSProperties}
    >
      <button
        aria-pressed={app.muted}
        className={app.muted ? "danger" : ""}
        aria-label={"Muet " + app.name}
        onClick={() => fire(p.id, "toggle", undefined, app.id)}
      >
        {app.muted ? <VolumeX /> : <Volume2 />}
      </button>
      <div>
        <b>{app.name}</b>
        <input
          aria-label={app.name}
          type="range"
          value={draft ?? app.volume}
          onChange={(e) => slide(+e.target.value)}
        />
      </div>
      <strong>{draft ?? app.volume}%</strong>
    </div>
  );
}
export function AudioWidget({ p, s }: { p: Pad; s: State }) {
  const audio = s.audio;
  if (p.kind === "apps")
    return (
      <div className={p.vertical ? "studio upright" : "studio"}>
        <small>
          {p.name} · {audio?.apps.length ?? 0}
        </small>
        {s.padFeedback && <Fader app={s.padFeedback} p={p} />}
        {s.monitor && <Fader app={s.monitor} p={p} />}
        {audio?.apps.map((a) => (
          <Fader key={a.id} app={a} p={p} />
        ))}
        {!s.padFeedback && !s.monitor && !audio?.apps.length && (
          <p>Lancez une application audio</p>
        )}
      </div>
    );
  if (p.kind === "devices")
    return (
      <div className="studio devices">
        <small>{p.name}</small>
        {[false, true].map((input) => (
          <label key={String(input)}>
            {input ? "Micro Windows" : "Sortie Windows"}
            <select
              value={
                audio?.devices.find((d) => input === d.input && d.selected)
                  ?.id ?? ""
              }
              onChange={(e) => {
                if (
                  confirm(
                    "Changer le périphérique Windows par défaut, communications incluses ?",
                  )
                )
                  fire(
                    p.id,
                    input ? "input" : "output",
                    undefined,
                    e.target.value,
                  );
              }}
            >
              <option value="" disabled>
                Indisponible
              </option>
              {audio?.devices
                .filter((d) => d.input === input)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </div>
    );
  return (
    <div className="studio discord">
      <small>
        {p.name} · {audio?.discord ? "Ouvert" : "Ouvrir sur PC"}
      </small>
      <div className="row">
        {[Mic, Headphones, AudioLines].map((Icon, i) => (
          <button
            key={i}
            disabled={!audio?.discord}
            onClick={() => fire(p.id, ["mute", "deafen", "open"][i])}
          >
            <Icon />
            {["Micro", "Casque", "Afficher"][i]}
          </button>
        ))}
      </div>
    </div>
  );
}
