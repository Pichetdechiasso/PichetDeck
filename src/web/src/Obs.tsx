import { useVideo, VideoSwitch } from "./Stream";
import { useState, useEffect, useRef } from "react";
import { Radio, Circle, Pause, Play, Camera, Save } from "lucide-react";
import { post, warn } from "./model";
import "./obs.css";

export type ObsStatus = {
  status: string;
  scenes: string[];
  scene: string;
  live: boolean;
  recording: boolean;
  paused: boolean;
  camera: boolean | null;
  replay: boolean;
};
type Props = { ready?: boolean; obs?: ObsStatus };
export function ObsSettings({ obs, ready }: Props) {
  const [password, secret] = useState("");
  const [port, change] = useState("4455");
  async function connect(on: boolean) {
    try {
      await post("/admin/obs", {
        port: on ? Number(port) : 0,
        password: on ? password : "",
      });
      secret("");
    } catch {
      warn("Connexion OBS impossible");
    }
  }
  return (
    <details className="obsSetup">
      <summary>OBS Studio · {obs?.status ?? "Déconnecté"}</summary>
      <p>
        Dans OBS, activez le serveur WebSocket dans Outils. Le mot de passe est
        protégé par Windows pour votre compte. La connexion reprend au
        lancement. Déconnecter efface les identifiants.
      </p>
      <label>
        Port local
        <input
          type="number"
          min={1}
          max={65535}
          value={port}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <label>
        Mot de passe OBS
        <input
          type="password"
          autoComplete="off"
          maxLength={512}
          value={password}
          onChange={(e) => secret(e.target.value)}
        />
      </label>
      <div className="row">
        <button
          disabled={!Number.isInteger(+port) || +port < 1 || +port > 65535}
          onClick={() => connect(true)}
        >
          Connecter
        </button>
        {obs && obs.status !== "Déconnecté" && (
          <button onClick={() => connect(false)}>Déconnecter</button>
        )}
      </div>
      <VideoSwitch ready={!!ready} camera={!!obs?.camera} />
    </details>
  );
}
export function ObsPanel({ id, obs }: Props & { id: string }) {
  const [busy, set] = useState(false);
  if (!obs || obs.status !== "Connecté")
    return (
      <div className="obsOffline">
        OBS Studio · {obs?.status ?? "Hors ligne"}
        <small>PC · Paramètres → Général → OBS Studio</small>
      </div>
    );
  async function run(op: string, target = "", question = "") {
    if (busy || (question && !window.confirm(question))) return;
    set(true);
    try {
      await post("/run", { id, op, target });
      if (op === "replay") warn("Sauvegarde du replay demandée");
    } catch {
      warn("Commande refusée · Vérifiez OBS Studio");
    } finally {
      set(false);
    }
  }
  return (
    <div className="obsPanel">
      <select
        aria-label="Scène OBS"
        value={obs.scene}
        disabled={busy}
        onChange={(e) => run("scene", e.target.value)}
      >
        {obs.scenes.map((x) => (
          <option key={x} value={x}>
            {x}
          </option>
        ))}
      </select>
      <div>
        <button
          disabled={busy}
          aria-pressed={obs.live}
          onClick={() =>
            run(
              obs.live ? "end" : "live",
              "",
              obs.live ? "Arrêter le direct OBS ?" : "Lancer le direct OBS ?",
            )
          }
        >
          <Radio />
          {obs.live ? "En direct" : "Direct"}
        </button>
        <button
          disabled={busy}
          aria-pressed={obs.recording}
          onClick={() =>
            run(
              obs.recording ? "stop" : "record",
              "",
              obs.recording ? "Arrêter l’enregistrement OBS ?" : "",
            )
          }
        >
          <Circle />
          {obs.recording ? "Arrêter" : "Enreg."}
        </button>
        <button
          disabled={busy || !obs.recording}
          onClick={() => run(obs.paused ? "resume" : "pause")}
        >
          {obs.paused ? <Play /> : <Pause />}
          {obs.paused ? "Reprise" : "Pause"}
        </button>
        <button
          disabled={busy || obs.camera == null}
          aria-pressed={!!obs.camera}
          onClick={() => run(obs.camera ? "off" : "camera")}
        >
          <Camera />
          Caméra
        </button>
        <button
          disabled={busy || !obs.replay}
          title="Sauvegarder le tampon de relecture actif"
          onClick={() => run("replay")}
        >
          <Save />
          Replay
        </button>
      </div>
    </div>
  );
}

export function ObsPreview({ id, obs, ready }: Props & { id: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, show] = useState(false);
  const [image, set] = useState("");
  const [fps, rate] = useState(0);
  const loaded = useRef(0);
  const connected = obs?.status === "Connecté";
  const seen = useRef(false);
  if (visible) seen.current = true;
  const { ref, playing } = useVideo(id, !!ready && connected && seen.current);
  useEffect(() => {
    const video = ref.current;
    if (!playing || !video) return;
    if (visible) void video.play().catch(() => {});
    else video.pause();
  }, [playing, visible, ref]);
  useEffect(() => {
    if (!visible || !connected) return;
    const video = ref.current!;
    function count() {
      if (!playing) return loaded.current;
      const q = video.getVideoPlaybackQuality?.();
      return q ? q.totalVideoFrames - q.droppedVideoFrames : 0;
    }
    let frames = count(),
      start = performance.now();
    rate(0);
    const timer = setInterval(() => {
      const now = performance.now(),
        n = count();
      rate(Math.max(0, Math.round((1000 * (n - frames)) / (now - start))));
      start = now;
      frames = n;
    }, 1500);
    return () => clearInterval(timer);
  }, [playing, visible, connected, ref]);
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) =>
      show(entry.isIntersecting),
    );
    watcher.observe(box.current!);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    set("");
    if (!connected || !visible || playing) return;
    const abort = new AbortController();
    let timer = 0,
      url = "",
      busy = false;
    async function read() {
      if (busy || abort.signal.aborted || document.hidden) return;
      busy = true;
      const started = performance.now();
      let delay = 1000;
      try {
        const r = await fetch("/obs-preview/" + encodeURIComponent(id), {
          signal: abort.signal,
          cache: "no-store",
        });
        if (r.status !== 200) throw Error();
        const blob = await r.blob();
        if (abort.signal.aborted) return;
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(blob);
        set(url);
        delay = Math.max(12, 84 - (performance.now() - started));
      } catch {
        if (!abort.signal.aborted) set("");
      }
      busy = false;
      if (!abort.signal.aborted) timer = window.setTimeout(read, delay);
    }
    function resume() {
      clearTimeout(timer);
      if (!busy && !document.hidden) timer = window.setTimeout(read, 350);
    }
    document.addEventListener("visibilitychange", resume);
    void read();
    return () => {
      abort.abort();
      if (url) URL.revokeObjectURL(url);
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [connected, visible, id, obs?.scene, playing]);
  return (
    <div ref={box} className="obsReturn">
      <video muted playsInline ref={ref} hidden={!playing} />
      {playing ? null : image && connected ? (
        <img
          onLoad={() => {
            loaded.current++;
          }}
          draggable={false}
          src={image}
          alt="Programme OBS"
        />
      ) : (
        <small>
          {connected
            ? "Aperçu en attente"
            : "OBS · " + (obs?.status ?? "Hors ligne")}
        </small>
      )}
      {connected && (
        <b>
          {obs?.live && <span>DIRECT </span>}
          {obs?.recording && <span>{obs.paused ? "PAUSE " : "REC "}</span>}
          {obs?.scene}{" "}
          {(playing || image) && (
            <>
              {" "}
              · {playing ? "Vidéo" : "JPEG"} · {fps} i/s
            </>
          )}
        </b>
      )}
    </div>
  );
}
