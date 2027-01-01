import { useState } from "react";
import { Star } from "lucide-react";
import {
  Plus,
  ImagePlus,
  AudioLines,
  MonitorPlay,
  Cpu,
  Timer,
  Command,
} from "lucide-react";
import {
  icons,
  registry,
  make,
  post,
  warn,
  type Kind,
  type Pad,
} from "./model";

const groups: Record<string, Kind[]> = {
  "Audio et mixage": [
    "sound",
    "stop",
    "mix",
    "apps",
    "devices",
    "master",
    "dial",
    "mute",
    "mic",
    "micLevel",
  ],
  "Médias et chat": [
    "player",
    "transport",
    "obs",
    "obsPreview",
    "obsMixer",
    "discord",
    "youtube",
    "twitch",
  ],
  "PC et réseau": [
    "performance",
    "chart",
    "ping",
    "notifications",
    "window",
    "launcher",
  ],
  Outils: ["calendar", "clock", "chrono", "weather", "web"],
  "Commandes et texte": ["action", "nav", "text"],
};
export function Library({
  query,
  add,
}: {
  query: string;
  add: (p: Pad) => void;
}) {
  const [fav, setFav] = useState<Kind[]>(() =>
    JSON.parse(localStorage.getItem("deck.favorites") ?? "[]"),
  );
  const q = query.toLocaleLowerCase().trim();
  return (
    <>
      {!q && fav.length > 0 && (
        <details open>
          <summary>Favoris</summary>
          {fav
            .filter((k) => Object.hasOwn(registry, k))
            .map((k) => (
              <button className="item" key={k} onClick={() => add(make(k))}>
                <Star />
                {registry[k][0]}
              </button>
            ))}
        </details>
      )}
      {Object.entries(groups).map(([title, kinds], index) => {
        const Symbol = [AudioLines, MonitorPlay, Cpu, Timer, Command][index];
        const keys = kinds.filter((k) =>
          registry[k][0].toLocaleLowerCase().includes(q),
        );
        return keys.length ? (
          <details key={title + !!q} open={!!q}>
            <summary className="groupTitle">
              <Symbol />
              {title}
              <span>{keys.length}</span>
            </summary>
            {keys.map((k) => {
              const [label, key] = registry[k],
                I = icons[key];
              return (
                <div className="row" key={k}>
                  <button
                    className="item"
                    draggable
                    key={k}
                    onDragStart={(e) => e.dataTransfer.setData("kind", k)}
                    onClick={() => add(make(k))}
                  >
                    <I />
                    {label}
                    <Plus className="end" />
                  </button>
                  <button
                    className="starButton"
                    title="Favori"
                    aria-pressed={fav.includes(k)}
                    onClick={() => {
                      const next = fav.includes(k)
                        ? fav.filter((x) => x !== k)
                        : [...fav, k];
                      setFav(next);
                      localStorage.setItem(
                        "deck.favorites",
                        JSON.stringify(next),
                      );
                    }}
                  >
                    <Star />
                  </button>
                </div>
              );
            })}
          </details>
        ) : null;
      })}
    </>
  );
}
export function CustomIcon({
  p,
  patch,
}: {
  p: Pad;
  patch: (v: Partial<Pad>) => void;
}) {
  async function upload(f?: File) {
    if (!f) return;
    if (f.size > 4194304) return warn("Icône trop lourde · 4 Mo maximum");
    const body = new FormData();
    body.append("icon", f);
    try {
      const r = await post("/admin/icon", body);
      patch({ customIcon: r.id });
    } catch {
      warn("PNG ou GIF invalide, trop grand ou trop long");
    }
  }
  return (
    <>
      <label className="upload">
        <ImagePlus />
        PNG ou GIF
        <input
          hidden
          type="file"
          accept="image/png,image/gif"
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {p.customIcon && (
        <div className="row">
          <img
            alt="Icône personnalisée"
            width={42}
            height={42}
            src={"/key-icon/" + p.customIcon}
          />
          <button onClick={() => patch({ customIcon: null })}>Retirer</button>
        </div>
      )}
    </>
  );
}
