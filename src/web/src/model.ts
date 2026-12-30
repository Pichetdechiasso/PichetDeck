import {
  AudioLines,
  Disc3,
  Mic,
  Volume2,
  VolumeX,
  Clock3,
  Square,
  SlidersHorizontal,
  SkipForward,
  Radio,
  ArrowRight,
  Type,
  Music2,
  Play,
  Headphones,
  Zap,
  Bell,
  Flame,
  Waves,
  Star,
  Drum,
  KeyRound,
  Gamepad2,
} from "lucide-react";
export const icons = {
  AudioLines,
  Disc3,
  Mic,
  Volume2,
  VolumeX,
  Clock3,
  Square,
  SlidersHorizontal,
  SkipForward,
  Radio,
  ArrowRight,
  Type,
  Music2,
  Play,
  Headphones,
  Zap,
  Bell,
  Flame,
  Waves,
  Star,
  Drum,
  KeyRound,
  Gamepad2,
};
export const colors = [
  "#ff6321",
  "#58b9ff",
  "#52e6a1",
  "#ff465c",
  "#f5c34e",
  "#bc98ff",
  "#f2f3f5",
];
export const registry = {
  apps: ["Mixeur d’apps", "SlidersHorizontal"],
  devices: ["Périphériques", "Headphones"],
  discord: ["Discord", "Gamepad2"],
  sound: ["Pad sonore", "AudioLines"],
  stop: ["Tout arrêter", "Square"],
  mix: ["Volume pads", "SlidersHorizontal"],
  player: ["Lecteur", "Disc3"],
  transport: ["Transport", "Play"],
  dial: ["Master", "Volume2"],
  master: ["Volume PC", "Volume2"],
  mute: ["Son PC", "VolumeX"],
  mic: ["Micro", "Mic"],
  micLevel: ["Niveau micro", "Mic"],
  clock: ["Horloge", "Clock3"],
  action: ["Commande", "Zap"],
  nav: ["Navigation", "ArrowRight"],
  text: ["Texte", "Type"],
} as const;
export type Kind = keyof typeof registry;
export type Box = { x: number; y: number; w: number; h: number };
export type Paint = {
  background?: string;
  image?: string;
  ink?: string;
  motion?: string;
  speed?: number;
  shade?: number;
};
export type Pad = {
  wide?: Box;
  tall?: Box;
  paint?: Paint;
  id: string;
  kind: Kind;
  name: string;
  icon: keyof typeof icons;
  color: string;
  width: number;
  height: number;
  mode: string;
  gain: number;
  sound: string;
  action: string;
  target: number;
  version: number;
};
export type Sheet = { name: string; pads: Pad[]; paint?: Paint };
export type Profile = { name: string; pages: Sheet[] };
export type Deck = {
  version: number;
  active: number;
  page: number;
  profiles: Profile[];
};
export type Clip = { id: string; name: string };
type Level = { value: number; muted: boolean };
type Device = { id: string; name: string; online: boolean };
export type State = {
  audio?: import("./Studio").StudioState;
  route?: { destination: string; mic: string; local: boolean } | null;
  deck: Deck | null | undefined;
  role: string;
  clips: Clip[];
  devices: Device[];
  pending?: Device;
  progress: Record<string, number>;
  main?: Level;
  mic?: Level;
  track?: { title: string; artist: string; playing: boolean; cover?: string };
  mix: number;
  output: number;
};
export const uid = () => crypto.randomUUID();
export function make(kind: Kind, color = 0): Pad {
  const [name, icon] = registry[kind];
  return {
    id: uid(),
    kind,
    name,
    icon,
    color: colors[color],
    width: ["apps", "devices", "discord"].includes(kind)
      ? 3
      : ["player", "transport", "master", "micLevel", "mix", "dial"].includes(
            kind,
          )
        ? 2
        : 1,
    height: ["apps", "devices", "player", "dial"].includes(kind) ? 2 : 1,
    mode: "once",
    gain: 80,
    sound: "",
    action: "play",
    target: 0,
    version: 1,
  };
}
const board = (): Sheet => ({
  name: "Soundboard",
  pads: [make("mix"), make("clock", 6), make("stop", 3)],
});
export function dashboard(): Profile {
  const paint = { background: "#172035", image: "aurora" };
  function tile(
    kind: Kind,
    color: number,
    x: number,
    y: number,
    w: number,
    h: number,
    tx: number,
    ty: number,
    tw: number,
    th: number,
  ) {
    return {
      ...make(kind, color),
      wide: { x, y, w, h },
      tall: { x: tx, y: ty, w: tw, h: th },
    };
  }
  return {
    name: "Studio",
    pages: [
      {
        name: "Cockpit",
        paint,
        pads: [
          tile("player", 0, 1, 2, 43, 61, 2, 1, 96, 26),
          tile("dial", 0, 44, 2, 26, 61, 2, 27, 48, 29),
          tile("clock", 6, 70, 2, 29, 25, 50, 27, 48, 12),
          tile("discord", 5, 70, 27, 29, 36, 50, 39, 48, 17),
          tile("mic", 2, 1, 63, 17, 35, 2, 56, 31, 20),
          tile("mute", 1, 18, 63, 17, 35, 33, 56, 33, 20),
          {
            ...tile("nav", 4, 35, 63, 24, 35, 2, 76, 48, 23),
            name: "Mixeur",
            target: 1,
            icon: "SlidersHorizontal",
          },
          {
            ...tile("nav", 5, 59, 63, 23, 35, 50, 76, 48, 23),
            name: "Soundboard",
            target: 2,
            icon: "AudioLines",
          },
          tile("stop", 3, 82, 63, 17, 35, 66, 56, 32, 20),
        ],
      },
      {
        name: "Mixeur",
        paint,
        pads: [
          tile("apps", 2, 1, 2, 55, 96, 2, 1, 96, 51),
          tile("devices", 1, 56, 2, 43, 64, 2, 52, 96, 29),
          tile("master", 0, 56, 66, 43, 32, 2, 81, 96, 18),
        ],
      },
      { ...board(), paint },
    ],
  };
}
export function upgrade(deck: Deck | null) {
  if (!deck) return starter();
  if (deck.version >= 3) return deck;
  const profiles = deck.profiles.slice();
  if (profiles.length < 32 && !profiles.some((p) => p.name === "Studio"))
    profiles.push(dashboard());
  return { ...deck, profiles, version: 3 };
}
export function starter(): Deck {
  return {
    version: 3,
    active: 4,
    page: 0,
    profiles: [
      {
        name: "Essential",
        pages: [
          {
            name: "Accueil",
            pads: [
              make("player"),
              make("dial"),
              make("mic", 2),
              make("mute", 1),
              make("clock", 6),
              make("stop", 3),
            ],
          },
          board(),
        ],
      },
      { name: "Soundboard", pages: [board()] },
      {
        name: "Multimedia",
        pages: [
          {
            name: "Musique",
            pads: [
              make("player"),
              make("master"),
              make("micLevel", 2),
              make("mic", 2),
              make("mute", 1),
              make("clock", 6),
              make("stop", 3),
            ],
          },
        ],
      },
      { name: "Custom", pages: [{ name: "Page 1", pads: [] }] },
      dashboard(),
    ],
  };
}
export function warn(message: string) {
  window.dispatchEvent(new CustomEvent("notice", { detail: message }));
}
export async function post(url: string, body: unknown = {}) {
  const r = await fetch(url, {
    method: "POST",
    ...(body instanceof FormData
      ? { body }
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  if (!r.ok) throw Error(String(r.status));
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
let queue = Promise.resolve();
export function fire(id: string, op = "", value?: number, target = "") {
  queue = queue
    .then(() => post("/run", { id, op, value, target }))
    .catch(() =>
      warn(
        "Commande indisponible · Vérifiez le média, le fichier ou le périphérique",
      ),
    );
}
