import { Awake } from "./Visibility";
import { useContext } from "react";
import { useState, useEffect } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import { icons, fire, post, warn, type Pad, type State } from "./model";
import { Weather, Embed, Source } from "./Online";
import "./tools.css";

type Props = { p: Pad; s: State; edit: boolean };
const sensors: Record<string, string> = {
  cpu: "CPU",
  ram: "RAM",
  gpu: "GPU",
  temp: "°C",
};
const palette = ["#ff7945", "#5ad3ff", "#55e3ae", "#ffca64"];
function Chart({ p, s }: Props) {
  const keys = p.metrics ?? Object.keys(sensors);
  return (
    <div className="scope">
      <small>Historique · {s.history?.length ?? 0} relevés</small>
      <div className="legend">
        {keys.map((k, i) => (
          <div key={k} style={{ color: palette[i] }}>
            {sensors[k]} <b>{s.stats?.[k] ?? "—"}</b>
          </div>
        ))}
      </div>
      <svg
        viewBox="0 0 290 100"
        preserveAspectRatio="none"
        aria-label="Historique des mesures"
      >
        {[0, 25, 50, 75, 100].map((y) => (
          <path key={y} d={"M0 " + y + " h290"} stroke="#ffffff22" />
        ))}
        {keys.map((k, i) => {
          const values = s.history ?? [];
          const d = values
            .map((v, j) =>
              v[k] == null
                ? ""
                : (values[j - 1]?.[k] == null ? "M" : "L") +
                  (j * 290) / Math.max(1, values.length - 1) +
                  " " +
                  (100 - Math.min(100, v[k])),
            )
            .join(" ");
          return (
            <path
              key={k}
              d={d}
              fill="none"
              stroke={palette[i]}
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
    </div>
  );
}
function useTime(interval: number) {
  const awake = useContext(Awake);
  const [now, set] = useState(Date.now);
  useEffect(() => {
    set(Date.now());
    if (!interval || !awake) return;
    const t = setInterval(() => set(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval, awake]);
  return now;
}
function Calendar() {
  const now = new Date(useTime(30000)),
    [offset, set] = useState(0);
  const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const count = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return (
    <div className="month">
      <div>
        <button aria-label="Mois précédent" onClick={() => set(offset - 1)}>
          <ChevronLeft />
        </button>
        <button onClick={() => set(0)}>
          {date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
        </button>
        <button aria-label="Mois suivant" onClick={() => set(offset + 1)}>
          <ChevronRight />
        </button>
      </div>
      <section>
        {[..."LMMJVSD"].map((l, i) => (
          <small key={i}>{l}</small>
        ))}
        {Array.from({ length: count }, (_, i) => (
          <span
            className={!offset && i + 1 === now.getDate() ? "today" : ""}
            key={i}
            style={{
              gridColumnStart: i ? undefined : ((date.getDay() + 6) % 7) + 1,
            }}
          >
            {i + 1}
          </span>
        ))}
      </section>
    </div>
  );
}
function Chrono({ p, s }: Props) {
  const t = s.timers?.[p.id],
    active = t?.started != null,
    now = useTime(active ? 50 : 0);
  const ms =
    (t?.elapsed ?? 0) +
    (active ? Math.max(0, now + (s.offset ?? 0) - t.started!) : 0);
  const pair = (v: number) => String(Math.floor(v)).padStart(2, "0");
  return (
    <div className="elapsed">
      <strong>
        {pair(ms / 60000)}:{pair((ms / 1000) % 60)}
        <em>.{pair((ms / 10) % 100)}</em>
      </strong>
      <div>
        <button
          aria-label={active ? "Pause chrono" : "Démarrer chrono"}
          onClick={() => fire(p.id, active ? "pause" : "start")}
        >
          {active ? <Pause /> : <Play />}
        </button>
        <button aria-label="Remise à zéro" onClick={() => fire(p.id, "reset")}>
          <RotateCcw />
        </button>
      </div>
    </div>
  );
}
function Ping() {
  const awake = useContext(Awake);
  const [times, set] = useState<number[]>([]);
  useEffect(() => {
    if (!awake) return;
    let done = false,
      timer = 0;
    async function measure() {
      if (!document.hidden) {
        const controller = new AbortController(),
          timeout = window.setTimeout(() => controller.abort(), 3000);
        let n = -1;
        try {
          const a = performance.now();
          const r = await fetch("/ping", {
            cache: "no-store",
            signal: controller.signal,
          });
          if (r.status === 204) n = Math.round(performance.now() - a);
        } catch {
        } finally {
          clearTimeout(timeout);
        }
        if (!done) set((v) => [...v.slice(-23), n]);
      }
      if (!done) timer = window.setTimeout(measure, 3000);
    }
    measure();
    return () => {
      done = true;
      clearTimeout(timer);
    };
  }, [awake]);
  const last = times.at(-1);
  return (
    <div className="latency">
      <div>
        <small>Vers le PC · HTTP</small>
        <strong>
          {last == null ? "…" : last < 0 ? "Hors ligne" : last + " ms"}
        </strong>
      </div>
      <section>
        {times.map((v, i) => (
          <span
            key={i}
            style={{
              height: Math.max(5, Math.min(100, v < 0 ? 100 : v * 2)) + "%",
              background:
                v < 0 ? "#ff465c" : v < 40 ? "#52e6a1" : "var(--tone)",
            }}
          />
        ))}
      </section>
    </div>
  );
}
export function Tool(props: Props) {
  const { p, s } = props;
  const Icon = icons[p.icon] ?? ExternalLink;
  switch (p.kind) {
    case "chart":
      return <Chart {...props} />;
    case "calendar":
      return <Calendar />;
    case "chrono":
      return <Chrono {...props} />;
    case "ping":
      return <Ping />;
    case "launcher":
      return (
        <button
          className="key"
          disabled={!s.launchers?.[p.id]}
          onClick={() => fire(p.id)}
        >
          {p.customIcon ? (
            <img
              className="customIcon"
              alt=""
              src={"/key-icon/" + p.customIcon}
            />
          ) : (
            <Icon />
          )}
          <b>
            {p.name === "Lanceur d’applications"
              ? (s.launchers?.[p.id] ?? "Choisir sur PC")
              : p.name}
          </b>
          <small>{s.launchers?.[p.id] ? "Lancer" : "Non associé"}</small>
        </button>
      );
    case "notifications":
      return (
        <div className="banners">
          <small>{p.name}</small>
          {s.listening ? (
            s.banners?.length ? (
              s.banners.map((v) => <div key={v}>{v}</div>)
            ) : (
              <div>En attente d’une bannière Windows</div>
            )
          ) : (
            <div>Partage désactivé sur le PC</div>
          )}
        </div>
      );
    case "weather":
      return <Weather key={p.source} city={p.source} />;
    default:
      return <Embed key={p.source} {...props} />;
  }
}
export function ToolSettings({
  p,
  s,
  patch,
}: {
  p: Pad;
  s: State;
  patch: (v: Partial<Pad>) => void;
}) {
  if (p.kind === "launcher")
    return (
      <>
        <h3>Programme local</h3>
        <p>{s.launchers?.[p.id] ?? "Aucun programme autorisé"}</p>
        <button
          onClick={() => {
            if (
              confirm(
                "Autoriser tous les appareils associés à lancer l’application que vous allez choisir ?",
              )
            )
              post("/admin/launcher?id=" + p.id + "&clear=false").catch(() =>
                warn("Choix indisponible"),
              );
          }}
        >
          Choisir un .exe
        </button>
        {s.launchers?.[p.id] && (
          <button
            onClick={() =>
              post("/admin/launcher?id=" + p.id + "&clear=true").catch(() =>
                warn("Retrait impossible"),
              )
            }
          >
            Retirer
          </button>
        )}
      </>
    );
  if (p.kind === "notifications")
    return (
      <>
        <h3>Bannières Windows</h3>
        <p>
          Les cinq dernières bannières détectées pendant le partage. Capture
          limitée aux versions compatibles du shell Windows.
        </p>
        <button
          onClick={() => {
            if (
              s.listening ||
              confirm(
                "Partager le texte des notifications, y compris les messages privés et codes, avec tous les appareils associés jusqu’à fermeture de l’éditeur ?",
              )
            )
              post("/admin/notifications?enabled=" + !s.listening).catch(() =>
                warn("Activation impossible"),
              );
          }}
        >
          {s.listening ? "Arrêter et effacer" : "Autoriser cette session"}
        </button>
      </>
    );
  if (["youtube", "twitch", "web", "weather"].includes(p.kind))
    return <Source p={p} patch={patch} />;
  return null;
}
