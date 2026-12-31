import { useEffect, useState } from "react";
import { post, warn, type Pad, type State } from "./model";
const metrics: Record<string, string> = {
  cpu: "CPU",
  ram: "RAM",
  gpu: "GPU",
  temp: "Temp. GPU",
};
const keys = Object.keys(metrics);
type Picture = { data: string; frozen: boolean };
function Frame({ id }: { id: string }) {
  const [pic, set] = useState<Picture | null>(null);
  useEffect(() => {
    let done = false,
      timer = 0;
    const stop = new AbortController();
    async function load() {
      try {
        if (!document.hidden) {
          const r = await fetch("/frame/" + id, { signal: stop.signal });
          const frame = r.ok && r.status !== 204 ? await r.json() : null;
          if (!done) set(frame);
        }
      } catch {
        if (!done) set(null);
      }
      if (!done) timer = window.setTimeout(load, 900);
    }
    load();
    return () => {
      done = true;
      stop.abort();
      clearTimeout(timer);
    };
  }, [id]);
  return pic ? (
    <>
      <img
        className="previewFrame"
        src={"data:image/jpeg;base64," + pic.data}
        alt="Fenêtre partagée"
      />
      {pic.frozen && <small className="frozen">Dernière image</small>}
    </>
  ) : (
    <small>En attente de la fenêtre</small>
  );
}
export function ExtraTile({ p, s }: { p: Pad; s: State }) {
  if (p.kind === "window")
    return s.sharing === p.id ? (
      <Frame id={p.id} />
    ) : (
      <small>Partage arrêté</small>
    );
  return (
    <div className="metrics">
      {(p.metrics ?? keys).map((k) => (
        <div key={k}>
          <small>{metrics[k]}</small>
          <b>
            {s.stats?.[k] == null
              ? "N/D"
              : s.stats[k] + (k === "temp" ? " °C" : " %")}
          </b>
        </div>
      ))}
    </div>
  );
}
export function ExtraSettings({
  p,
  s,
  patch,
}: {
  p: Pad;
  s: State;
  patch: (v: Partial<Pad>) => void;
}) {
  const [windows, list] = useState<{ title: string; handle: number }[]>([]),
    [handle, pick] = useState(0);
  const [input, mic] = useState(s.route?.mic ?? ""),
    [output, sink] = useState("");
  const selected = p.metrics ?? keys;
  if (p.kind === "performance" || p.kind === "chart")
    return (
      <>
        <h3>Mesures</h3>
        {keys.map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={selected.includes(k)}
              disabled={selected.length === 1 && selected.includes(k)}
              onChange={(e) =>
                patch({
                  metrics: e.target.checked
                    ? [...selected, k]
                    : selected.filter((v) => v !== k),
                })
              }
            />
            {metrics[k]}
          </label>
        ))}
        <p>GPU NVIDIA 0 · N/D si la sonde est absente.</p>
      </>
    );
  if (p.kind === "apps")
    return (
      <>
        <h3>Retour micro</h3>
        {s.monitor ? (
          <button
            className="danger"
            onClick={() =>
              post("/admin/monitor", {
                mic: "",
                destination: "",
                local: false,
              }).catch(() => warn("Arrêt impossible"))
            }
          >
            Arrêter le retour
          </button>
        ) : (
          <>
            {[true, false].map((i) => (
              <label key={String(i)}>
                {i ? "Microphone" : "Casque"}
                <select
                  value={i ? input : output}
                  onChange={(e) => (i ? mic : sink)(e.target.value)}
                >
                  <option value="">Choisir…</option>
                  {s.audio?.devices
                    .filter((d) => d.input === i && !d.pichet)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </select>
              </label>
            ))}
            <button
              disabled={!input || !output}
              onClick={() => {
                if (
                  confirm(
                    "Activer le micro et écouter votre voix à 15 % ? Utilisez un casque pour éviter le larsen.",
                  )
                )
                  post("/admin/monitor", {
                    mic: input,
                    destination: output,
                    local: false,
                  }).catch(() =>
                    warn("Vérifiez les périphériques et l’accès au micro."),
                  );
              }}
            >
              Écouter le micro
            </button>
          </>
        )}
      </>
    );
  if (p.kind === "window")
    return (
      <>
        <h3>Fenêtre partagée</h3>
        {s.sharing === p.id ? (
          <button
            className="danger"
            onClick={() =>
              post("/admin/window", { id: p.id, handle: 0 }).catch(() =>
                warn("Arrêt impossible"),
              )
            }
          >
            Arrêter le partage
          </button>
        ) : (
          <>
            <button
              onClick={() => {
                pick(0);
                fetch("/admin/windows")
                  .then((r) => r.json())
                  .then(list)
                  .catch(() => warn("Liste indisponible"));
              }}
            >
              Lister les fenêtres
            </button>
            <select
              aria-label="Source"
              value={handle}
              onChange={(e) => pick(+e.target.value)}
            >
              <option value={0}>Choisir…</option>
              {windows.map((w) => (
                <option value={w.handle} key={w.handle}>
                  {w.title}
                </option>
              ))}
            </select>
            <button
              disabled={!handle}
              onClick={() => {
                if (
                  confirm(
                    "Diffuser cette fenêtre à tous les appareils autorisés sur le réseau local en HTTP non chiffré ? Tout autre partage sera arrêté.",
                  )
                )
                  post("/admin/window", { id: p.id, handle }).catch(() =>
                    warn("Fenêtre indisponible"),
                  );
              }}
            >
              Partager
            </button>
          </>
        )}
        <p>
          Une fenêtre à la fois. Ouvrez-la avant de la réduire pour conserver sa
          dernière image.
        </p>
      </>
    );
  return null;
}
