import { Twitch } from "./Twitch";
import { useEffect, useState } from "react";
import {
  ExternalLink,
  CloudSun,
  CloudRain,
  Sun,
  Snowflake,
  Cloud,
  Play,
} from "lucide-react";
import { warn, type Pad } from "./model";

const labels: Record<string, string> = {
  weather: "Ville",
  youtube: "Lien YouTube ou ID",
  web: "Adresse HTTPS",
  twitch: "Chaîne Twitch",
};
export function normalize(kind: string, value: string) {
  const v = value.trim();
  if (!v) return "";
  if (kind === "weather" && v.length <= 80) return v;
  if (kind === "twitch" && /^[\w]{1,25}$/.test(v)) return v.toLowerCase();
  if (kind === "youtube" && /^[\w-]{11}$/.test(v)) return v;
  const url = new URL(v);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.href.length > 1024 ||
    /^(localhost|127\.|\[::1\])/.test(url.hostname)
  )
    throw Error();
  if (kind === "web") return url.href;
  if (
    kind === "youtube" &&
    /^(www\.|m\.)?(youtube\.com|youtu\.be)$/.test(url.hostname)
  ) {
    const id =
      url.searchParams.get("v") ??
      url.pathname.split("/").filter(Boolean).at(-1);
    if (id && /^[\w-]{11}$/.test(id)) return id;
  }
  if (
    kind === "twitch" &&
    /^(www\.)?twitch\.tv$/.test(url.hostname) &&
    /^\/[\w]{1,25}\/?$/.test(url.pathname)
  )
    return url.pathname.split("/")[1].toLowerCase();
  throw Error();
}
export function Source({
  p,
  patch,
}: {
  p: Pad;
  patch: (v: Partial<Pad>) => void;
}) {
  const [v, set] = useState(p.source ?? "");
  useEffect(() => set(p.source ?? ""), [p.source]);
  function save() {
    try {
      const source = normalize(p.kind, v);
      patch({ source });
      set(source);
    } catch {
      warn("Source invalide · " + labels[p.kind]);
    }
  }
  return (
    <>
      <h3>Source</h3>
      <label>
        {labels[p.kind]}
        <input
          maxLength={p.kind === "weather" ? 80 : 1024}
          value={v}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
          }}
        />
      </label>
      <button onClick={save}>Appliquer</button>
      <p>
        {p.kind === "weather"
          ? "La ville est envoyée à Open-Meteo. Actualisation toutes les 15 minutes."
          : "Touchez le widget pour charger le contenu externe. Si le service refuse l’intégration, ouvrez le lien. Twitch peut exiger HTTPS."}
      </p>
    </>
  );
}
export function Embed({ p, edit }: { p: Pad; edit: boolean }) {
  const [open, set] = useState(false);
  const v = p.source;
  if (!v) return <small>{p.name} · À configurer</small>;
  try {
    normalize(p.kind, v);
  } catch {
    return <small>Source invalide</small>;
  }
  const yt = p.kind === "youtube",
    chat = p.kind === "twitch";
  const url = yt ? "https://www.youtube-nocookie.com/embed/" + v : v;
  const link = yt
    ? "https://www.youtube.com/watch?v=" + v
    : chat
      ? "https://www.twitch.tv/popout/" + v + "/chat?darkpopout"
      : v;
  return (
    <div className="portal">
      <header>
        <small>{p.name}</small>
        <a
          aria-label="Ouvrir le site"
          href={link}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={16} />
        </a>
      </header>
      {!edit && open ? (
        chat ? (
          <Twitch key={v} channel={normalize(p.kind, v)} />
        ) : (
          <iframe
            title={p.name}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="fullscreen; picture-in-picture"
            src={url}
          />
        )
      ) : (
        <button onClick={() => set(true)}>
          <Play size={18} />
          {chat ? "#" + v : yt ? "YouTube" : new URL(v).hostname}
        </button>
      )}
    </div>
  );
}
type Forecast = { name: string; degrees: number; code: number };
async function load(url: string, signal: AbortSignal) {
  const r = await fetch(url, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!r.ok) throw Error();
  return r.json();
}
export function Weather({ city }: { city?: string | null }) {
  const [forecast, set] = useState<Forecast>(),
    [error, fail] = useState(false);
  useEffect(() => {
    if (!city) return;
    const abort = new AbortController();
    async function update() {
      const timeout = new AbortController();
      const cancel = () => timeout.abort();
      abort.signal.addEventListener("abort", cancel);
      const t = setTimeout(cancel, 12000);
      try {
        const location = await load(
          "https://geocoding-api.open-meteo.com/v1/search?count=1&language=fr&name=" +
            encodeURIComponent(city!),
          timeout.signal,
        );
        const loc = location.results?.[0];
        if (!loc) throw Error();
        const r = await load(
          "https://api.open-meteo.com/v1/forecast?latitude=" +
            loc.latitude +
            "&longitude=" +
            loc.longitude +
            "&current=temperature_2m,weather_code",
          timeout.signal,
        );
        if (!Number.isFinite(r.current?.temperature_2m)) throw Error();
        set({
          name: loc.name + ", " + loc.country_code,
          degrees: Math.round(r.current.temperature_2m),
          code: r.current.weather_code,
        });
        fail(false);
      } catch {
        if (!abort.signal.aborted) fail(true);
      } finally {
        clearTimeout(t);
        abort.signal.removeEventListener("abort", cancel);
      }
    }
    update();
    const refresh = setInterval(update, 900000);
    return () => {
      abort.abort();
      clearInterval(refresh);
    };
  }, [city]);
  if (!city || error || !forecast)
    return (
      <small>
        {!city ? "Choisir une ville" : error ? "Météo indisponible" : "Météo…"}
      </small>
    );
  const code = forecast.code,
    Icon =
      code === 0
        ? Sun
        : code < 3
          ? CloudSun
          : code < 50
            ? Cloud
            : (code >= 71 && code <= 77) || code === 85 || code === 86
              ? Snowflake
              : CloudRain;
  return (
    <div className="sky">
      <Icon />
      <div>
        <small>{forecast.name}</small>
        <strong>{forecast.degrees} °C</strong>
        <a href="https://open-meteo.com/" target="_blank" rel="noopener">
          Open-Meteo
        </a>
      </div>
    </div>
  );
}
