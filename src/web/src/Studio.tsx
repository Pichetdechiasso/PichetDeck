import { Mic, Headphones, AudioLines } from "lucide-react";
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
export function AudioWidget({ p, s }: { p: Pad; s: State }) {
  const audio = s.audio;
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
