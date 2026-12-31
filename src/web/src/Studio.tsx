import { useState, useRef, useEffect } from "react";
import {
  Mic,
  MicOff,
  Headphones,
  Volume2,
  VolumeX,
  RefreshCw,
  AudioLines,
  X,
} from "lucide-react";
import { type Pad, type State, fire, post, warn } from "./model";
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
    <div className="fader">
      <button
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
      <div className="studio">
        <small>
          {p.name} · {audio?.apps.length ?? 0}
        </small>
        {s.monitor && <Fader app={s.monitor} p={p} />}
        {audio?.apps.map((a) => (
          <Fader key={a.id} app={a} p={p} />
        ))}
        {!s.monitor && !audio?.apps.length && (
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
export function Routing({ s, close }: { s: State; close: () => void }) {
  const devices = s.audio?.devices ?? [];
  const render = devices.find((d) => !d.input && d.pichet);
  const capture = devices.find((d) => d.input && d.pichet);
  const ready = !!render && !!capture;
  const sources = devices.filter((d) => d.input && !d.pichet);
  const [mic, pick] = useState(
    s.route?.mic ??
      sources.find((d) => d.id === localStorage.getItem("studio-mic"))?.id ??
      sources.find((d) => d.selected)?.id ??
      sources.find((d) => /fifine/i.test(d.name))?.id ??
      sources[0]?.id ??
      "",
  );
  const [local, monitor] = useState(
    s.route?.local ?? localStorage.getItem("studio-local") !== "false",
  );
  const active = !!s.route;
  const [busy, working] = useState(false);
  async function apply() {
    if (
      !active &&
      mic &&
      !confirm(
        "Activer le micro choisi et envoyer sa voix avec les pads vers PICHET DECK Microphone ?",
      )
    )
      return;
    working(true);
    try {
      if (!active) {
        localStorage.setItem("studio-mic", mic);
        localStorage.setItem("studio-local", String(local));
      }
      await post(
        "/admin/route",
        active
          ? { destination: "", mic: "", local: false }
          : { destination: render?.id, mic, local },
      );
    } catch {
      warn("Vérifiez la sortie virtuelle et les autorisations du microphone.");
    } finally {
      working(false);
    }
  }
  return (
    <div className="shade">
      <section className="modal routing">
        <button className="close" onClick={close}>
          <X />
        </button>
        <small>STUDIO / 48 kHz · PCM 16</small>
        <h2>Micro virtuel</h2>
        <div className="driver-status">
          {[
            [render, "PICHET DECK Mix"],
            [capture, "PICHET DECK Microphone"],
          ].map(([device, label], i) => (
            <div className="row" key={i}>
              <AudioLines />
              <div>
                <b>{String(label)}</b>
                <div>{i ? "Entrée pour Discord" : "Sortie du mixeur"}</div>
              </div>
              <div className="push" />
              <span className={device ? "ready" : ""}>
                {device ? "Détecté" : "Absent"}
              </span>
            </div>
          ))}
        </div>
        {ready || active ? (
          <>
            <label>
              Micro de PICHET DECK
              <select
                disabled={active}
                value={mic}
                onChange={(e) => pick(e.target.value)}
              >
                <option value="">Pads seuls</option>
                {sources.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flow">
              <span>
                <Mic /> Voix
              </span>{" "}
              +{" "}
              <span>
                <AudioLines /> Pads
              </span>{" "}
              → <b>PICHET DECK Microphone</b>
            </div>
            <label className="listen">
              <input
                type="checkbox"
                checked={local}
                disabled={active}
                onChange={(e) => monitor(e.target.checked)}
              />
              Écouter aussi les pads sur le PC
            </label>
            <p>
              Dans Discord, choisissez <b>PICHET DECK Microphone</b> en entrée
              et votre casque en sortie. Gardez cet éditeur ouvert.
            </p>
            <button
              disabled={busy}
              className={active ? "danger" : "orange"}
              onClick={apply}
            >
              {active ? (
                <>
                  <MicOff />
                  Arrêter le mix
                </>
              ) : (
                <>
                  <Mic />
                  Activer le mix
                </>
              )}
            </button>
          </>
        ) : (
          <>
            <p>
              Le pilote PICHET DECK doit exposer les deux périphériques pour
              activer le mix.
            </p>
            <p>
              Préversion 0.4 · Le pilote de développement est non signé. La
              lecture locale et le mixeur Windows restent disponibles.
            </p>
            <a
              href="https://github.com/Pichetdechiasso/PichetDeck/tree/main/driver"
              target="_blank"
              rel="noreferrer"
            >
              Suivre le développement du pilote ↗
            </a>
          </>
        )}
      </section>
    </div>
  );
}
export function Update() {
  const [info, set] = useState<{
      current: string;
      latest: string;
      available: boolean;
    }>(),
    [text, say] = useState(""),
    [busy, wait] = useState(false);
  async function check(install = false) {
    wait(true);
    say(install ? "Téléchargement et vérification…" : "Vérification GitHub…");
    try {
      if (install && info) {
        const r = await post("/admin/update?version=" + info.latest);
        say("Redémarrage · " + r.path);
        setTimeout(() => location.reload(), 6000);
      } else {
        const r = await post("/admin/version");
        set(r);
        say(
          r.available
            ? "Version " + r.latest + " disponible"
            : "À jour · " + r.current,
        );
      }
    } catch {
      say("Vérifiez Internet et l’accès à GitHub. Voir le guide.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="update">
      <button disabled={busy} onClick={() => check()}>
        <RefreshCw />
        Vérifier la version
      </button>
      <p>{text}</p>
      {info?.available && (
        <button
          disabled={busy}
          className="orange"
          onClick={() =>
            confirm("Installer la nouvelle version et redémarrer ?") &&
            check(true)
          }
        >
          Mettre à jour
        </button>
      )}
    </div>
  );
}
