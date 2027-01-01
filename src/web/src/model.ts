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
  ChartSpline,
  Rocket,
  Timer,
  Video,
  MessagesSquare,
  Globe,
  CloudSun,
  CalendarDays,
  Activity,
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
  ChartSpline,
  Rocket,
  Timer,
  Video,
  MessagesSquare,
  Globe,
  CloudSun,
  CalendarDays,
  Activity,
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
export const additions = {
  chart: ["Courbes de performance", "ChartSpline"],
  notifications: ["Notifications Windows", "Bell"],
  launcher: ["Lanceur d’applications", "Rocket"],
  chrono: ["Chronomètre", "Timer"],
  youtube: ["YouTube", "Video"],
  twitch: ["Chat Twitch", "MessagesSquare"],
  web: ["Page web", "Globe"],
  weather: ["Météo", "CloudSun"],
  calendar: ["Calendrier", "CalendarDays"],
  ping: ["Ping réseau", "Activity"],
} as const;
export const registry = {
  ...additions,
  performance: ["Performances", "Waves"],
  window: ["Fenêtre", "Gamepad2"],
  apps: ["Mixeur d’apps", "SlidersHorizontal"],
  devices: ["Périphériques", "Headphones"],
  obsMixer: ["Mixeur OBS", "SlidersHorizontal"],
  obsPreview: ["Retour OBS", "Video"],
  obs: ["OBS Studio", "Video"],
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
  widgetOpacity?: number;
  radius?: number;
  shadow?: number;
  border?: number;
};
export type StripConfig = {
  id: string;
  label: string;
  hidden: boolean;
  pinned: boolean;
  original?: string;
};
export type DeckStyle = {
  radius: number;
  shadow: number;
  border: number;
  gap: number;
  glow: number;
  wave: number;
  diameter: number;
  titles: boolean;
};
export const defaults: DeckStyle = {
  radius: 14,
  shadow: 8,
  border: 1,
  gap: 9,
  glow: 55,
  wave: 45,
  diameter: 230,
  titles: true,
};
export type Pad = {
  strips?: StripConfig[];
  unit?: "auto" | "percent" | "db";
  titles?: boolean | null;
  glow?: number | null;
  inset?: number | null;
  customIcon?: string | null;
  source?: string | null;
  metrics?: string[] | null;
  wide?: Box;
  tall?: Box;
  paint?: Paint;
  id: string;
  kind: Kind;
  name: string;
  icon: keyof typeof icons;
  color: string;
  cell?: number;
  vertical?: boolean;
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
export type Profile = {
  columns?: number;
  rows?: number;
  name: string;
  pages: Sheet[];
};
export type Deck = {
  style?: DeckStyle;
  version: number;
  active: number;
  page: number;
  profiles: Profile[];
};
export type Clip = { id: string; name: string };
type Level = { value: number; muted: boolean };
type Device = { id: string; name: string; online: boolean };
export type Preferences = {
  configured: boolean;
  largePortrait: boolean;
  checkUpdates: boolean;
  virtualMic: boolean;
  animations: boolean;
  haptics: boolean;
  source: string;
  padReturn: number;
  padMuted: boolean;
  localPads: boolean;
};
export type State = {
  videoReady?: boolean;
  obsMix?: { name: string; db: number; muted: boolean }[];
  obsLevels?: Record<string, number>;
  obs?: import("./Obs").ObsStatus;
  settings?: Preferences;
  largePortrait?: boolean;
  animations?: boolean;
  haptics?: boolean;
  offset?: number;
  history?: Record<string, number | null>[];
  banners?: string[];
  listening?: boolean;
  timers?: Record<string, { elapsed: number; started: number | null }>;
  launchers?: Record<string, string>;
  sharing?: string | null;
  stats?: Record<string, number | null>;
  padFeedback?: import("./Studio").Channel | null;
  monitor?: import("./Studio").Channel | null;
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
  track?: {
    title: string;
    artist: string;
    playing: boolean;
    cover?: string;
    position?: number;
    duration?: number;
    seekable?: boolean;
  };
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
    width: [
      "web",
      "youtube",
      "twitch",
      "apps",
      "devices",
      "discord",
      "obs",
      "obsMixer",
      "obsPreview",
    ].includes(kind)
      ? 3
      : [
            "window",
            "chart",
            "notifications",
            "chrono",
            "weather",
            "calendar",
            "ping",
            "performance",
            "player",
            "transport",
            "master",
            "micLevel",
            "mix",
            "dial",
          ].includes(kind)
        ? 2
        : 1,
    height: [
      "obs",
      "obsMixer",
      "obsPreview",
      "web",
      "youtube",
      "twitch",
      "chart",
      "notifications",
      "calendar",
      "apps",
      "devices",
      "player",
      "dial",
      "window",
      "performance",
    ].includes(kind)
      ? 2
      : 1,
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
  return {
    name: "Studio",
    pages: [
      {
        name: "Cockpit",
        paint,
        pads: [
          {
            ...make("player", 0),
            width: 2,
            paint: { motion: "none", speed: 220, shade: 45 },
          },
          { ...make("dial", 0), width: 2 },
          { ...make("clock", 6), width: 1 },
          make("discord", 5),
          make("mic", 2),
          make("mute", 1),
          {
            ...make("nav", 4),
            name: "Mixeur",
            target: 1,
            icon: "SlidersHorizontal",
          },
          {
            ...make("nav", 5),
            name: "Soundboard",
            target: 2,
            icon: "AudioLines",
          },
          make("stop", 3),
        ],
      },
      {
        name: "Mixeur",
        paint,
        pads: [
          { ...make("apps", 2), width: 3, height: 4 },
          { ...make("devices", 1), width: 2, height: 3 },
          make("master", 0),
        ],
      },
      { ...board(), paint },
    ],
  };
}
export function upgrade(deck: Deck | null) {
  if (!deck) return starter();
  if (deck.version >= 4)
    return deck.version <= 5 ? { ...deck, version: 6 } : deck;
  const profiles = structuredClone(deck.profiles);
  for (const profile of profiles)
    for (const page of profile.pages) {
      if (page.pads.every((p) => p.wide))
        page.pads.sort(
          (a, b) => a.wide!.y - b.wide!.y || a.wide!.x - b.wide!.x,
        );
      for (const p of page.pads) {
        if (p.wide) {
          p.width = Math.max(1, Math.round(p.wide.w * 0.04));
          p.height = Math.max(1, Math.round(p.wide.h * 0.03));
        }
        delete p.wide;
        delete p.tall;
      }
    }
  if (profiles.length < 32 && !profiles.some((p) => p.name === "Studio"))
    profiles.push(dashboard());
  return { ...deck, profiles, version: 6 };
}
export function starter(): Deck {
  return {
    version: 6,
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
