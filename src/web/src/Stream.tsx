import { useEffect, useRef, useState } from "react";
import { warn } from "./model";

function socket(path: string) {
  return new WebSocket(
    (location.protocol === "https:" ? "wss://" : "ws://") +
      location.host +
      path,
  );
}
function peer() {
  return new RTCPeerConnection({ iceServers: [], bundlePolicy: "max-bundle" });
}
async function gather(pc: RTCPeerConnection) {
  for (let i = 0; i < 60 && pc.iceGatheringState !== "complete"; i++)
    await new Promise((r) => setTimeout(r, 50));
  return pc.localDescription?.sdp;
}

let localFeed: MediaStream | undefined;
let stopHost: (() => void) | undefined;
const resumeKey = "obs-resume-video";
const qualityKey = "pichet-video-quality";
const readQuality = () => localStorage.getItem(qualityKey) || "auto";
async function share(active: () => boolean, auto: boolean) {
  let stream: MediaStream | undefined;
  try {
    const media = navigator.mediaDevices;
    if (!media || !window.RTCPeerConnection) throw Error();
    let devices = await media.enumerateDevices();
    if (!devices.some((d) => d.kind === "videoinput" && d.label)) {
      if (auto) return;
      if (
        !confirm(
          "Pour identifier la caméra OBS, le navigateur peut ouvrir brièvement la caméra par défaut. Aucune image de cette étape ne sera transmise. Autoriser ?",
        )
      )
        return;
      const permission = await media.getUserMedia({
        video: true,
        audio: false,
      });
      permission.getTracks().forEach((t) => t.stop());
      devices = await media.enumerateDevices();
    }
    const source = devices.find(
      (d) =>
        d.kind === "videoinput" && /^OBS Virtual Camera(?:$| )/i.test(d.label),
    );
    if (!source) {
      warn("Caméra virtuelle OBS introuvable. Activez-la dans OBS.");
      return;
    }
    const quality = readQuality(),
      fps = quality.endsWith("60") ? 60 : 30,
      height = quality === "auto" ? 720 : Number(quality.split("-")[0]) || 720;
    stream = await media.getUserMedia({
      video: {
        deviceId: { exact: source.deviceId },
        width: { ideal: Math.round((height * 16) / 9) },
        height: { ideal: height },
        frameRate: { ideal: fps, max: fps },
      },
      audio: false,
    });
    if (!active() || stopHost) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const track = stream.getVideoTracks()[0];
    track.contentHint = "motion";
    if (!/^OBS Virtual Camera(?:$| )/i.test(track.label)) throw Error();
    const peers = new Map<string, RTCPeerConnection>();
    // Keep a per-peer ceiling. Sustained encoder pressure lowers resolution before frame rate.
    const samples = new WeakMap<
      RTCPeerConnection,
      { slow: number; healthy: number; base: number }
    >();
    const adapt = window.setInterval(() => {
      for (const pc of peers.values()) {
        const state = samples.get(pc),
          sender = pc.getSenders()[0];
        if (!state || !sender || pc.connectionState !== "connected") continue;
        void sender
          .getStats()
          .then((stats) =>
            stats.forEach((r) => {
              if (
                r.type !== "outbound-rtp" ||
                r.kind !== "video" ||
                !r.framesPerSecond
              )
                return;
              const target = Math.min(
                fps,
                track.getSettings().frameRate ?? fps,
              );
              const slow =
                r.framesPerSecond < target * 0.72 &&
                ["cpu", "bandwidth"].includes(r.qualityLimitationReason);
              state.slow = slow ? state.slow + 1 : 0;
              state.healthy =
                r.framesPerSecond >= target * 0.93 ? state.healthy + 1 : 0;
              if (state.slow < 2 && state.healthy < 6) return;
              const params = sender.getParameters(),
                encoding = params.encodings[0];
              if (!encoding) return;
              const current = encoding.scaleResolutionDownBy ?? 1;
              const scale =
                state.slow >= 2
                  ? Math.min(state.base * 2, current * 1.25)
                  : Math.max(state.base, current / 1.25);
              state.slow = state.healthy = 0;
              if (Math.abs(scale - current) < 0.01) return;
              encoding.scaleResolutionDownBy = scale;
              void sender.setParameters(params).catch(() => {});
            }),
          )
          .catch(() => {});
      }
    }, 2000);
    const ws = socket("/admin/video");
    function close() {
      clearInterval(adapt);
      if (stopHost === close) {
        stopHost = undefined;
        localFeed = undefined;
      }
      peers.forEach((p) => p.close());
      peers.clear();
      stream?.getTracks().forEach((t) => t.stop());
      ws.close();
    }
    localFeed = stream;
    stopHost = close;
    ws.onclose = close;
    track.onended = close;
    ws.onmessage = async (e) => {
      const { id, closed, sdp, width } = JSON.parse(e.data);
      peers.get(id)?.close();
      peers.delete(id);
      if (closed) return;
      const pc = peer();
      peers.set(id, pc);
      try {
        await pc.setRemoteDescription({ type: "offer", sdp });
        const sender = pc.addTrack(track, stream!);
        await pc.setLocalDescription(await pc.createAnswer());
        const answer = await gather(pc);
        if (peers.get(id) !== pc) return;
        ws.send(JSON.stringify({ id, sdp: answer }));
        const params = sender.getParameters();
        if (params.encodings.length) {
          const target =
            quality === "auto"
              ? width < 840
                ? 640
                : 1280
              : Math.round((height * 16) / 9);
          params.encodings[0].scaleResolutionDownBy = Math.max(
            1,
            (track.getSettings().width ?? 1280) / target,
          );
          samples.set(pc, {
            slow: 0,
            healthy: 0,
            base: params.encodings[0].scaleResolutionDownBy,
          });
          params.encodings[0].maxBitrate =
            ((target < 840 ? 1600000 : 5200000) * fps) / 30;
          params.encodings[0].maxFramerate = fps;
          params.degradationPreference = "maintain-framerate";
          await sender.setParameters(params).catch(() => {});
        }
      } catch {
        pc.close();
        peers.delete(id);
      }
    };
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    warn("Capture OBS indisponible · Retour JPEG conservé");
  }
}
export function useHostLifetime(camera: boolean) {
  useEffect(() => {
    if (!camera) stopHost?.();
    let active = true;
    if (camera && !stopHost && localStorage.getItem(resumeKey) === "1")
      void share(() => active, true);
    return () => {
      active = false;
      stopHost?.();
    };
  }, [camera]);
}
export function VideoSwitch({
  camera,
  ready,
}: {
  camera: boolean;
  ready: boolean;
}) {
  const [quality, choose] = useState(readQuality);
  const [automatic, resume] = useState(
    () => localStorage.getItem(resumeKey) === "1",
  );
  const [busy, wait] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function start() {
    if (stopHost) {
      if (!ready) return;
      localStorage.removeItem(resumeKey);
      resume(false);
      stopHost();
      return;
    }
    if (!camera || busy || ready) return;
    wait(true);
    try {
      await share(() => mounted.current, false);
    } finally {
      wait(false);
    }
  }
  return (
    <div>
      <p>
        Flux direct adaptatif · La cadence dépend de la caméra et du réseau. La
        caméra virtuelle OBS sera visible sur les appareils associés. Activez-la
        dans OBS puis gardez cet éditeur ouvert.
      </p>
      <label>
        Qualité vidéo
        <select
          value={quality}
          disabled={ready || busy}
          onChange={(e) => {
            choose(e.target.value);
            localStorage.setItem(qualityKey, e.target.value);
          }}
        >
          <option value="auto">Auto · 30 i/s</option>
          {["360-30", "540-30", "720-30", "540-60", "720-60"].map((v) => (
            <option key={v} value={v}>
              {v.replace("-", "p · ")} i/s
              {v.endsWith("60") ? " (expérimental)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="pref-switch">
        <input
          type="checkbox"
          disabled={!automatic && !(ready && stopHost)}
          checked={automatic}
          onChange={(e) => {
            resume(e.target.checked);
            if (e.target.checked) localStorage.setItem(resumeKey, "1");
            else localStorage.removeItem(resumeKey);
          }}
        />{" "}
        Reprendre le partage vidéo quand la caméra OBS est active
      </label>
      <button
        onClick={start}
        disabled={busy || !camera || (ready && !stopHost)}
      >
        {busy
          ? "Connexion…"
          : ready
            ? "Arrêter le flux direct"
            : "Partager la caméra OBS"}
      </button>
    </div>
  );
}

export function useVideo(id: string, enabled: boolean) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, set] = useState(false);
  useEffect(() => {
    if (!enabled || !window.RTCPeerConnection) return;
    const video = ref.current!;
    let ended = false,
      timer = 0,
      dead = 0,
      dispose = () => {};
    function start() {
      dispose();
      if (ended || document.hidden) return;
      if (localFeed) {
        video.srcObject = localFeed;
        void video
          .play()
          .then(() => {
            if (!ended) set(true);
          })
          .catch(() => {});
        dispose = () => {
          video.srcObject = null;
          set(false);
        };
        return;
      }
      const pc = peer(),
        ws = socket("/video/" + encodeURIComponent(id));
      let stopped = false;
      dispose = () => {
        stopped = true;
        clearTimeout(timer);
        clearTimeout(dead);
        ws.close();
        pc.close();
        video.srcObject = null;
        set(false);
      };
      function retry() {
        if (stopped) return;
        dispose();
        timer = window.setTimeout(start, 8000);
      }
      dead = window.setTimeout(retry, 9500);
      ws.onclose = retry;
      ws.onopen = async () => {
        try {
          pc.addTransceiver("video", { direction: "recvonly" });
          await pc.setLocalDescription(await pc.createOffer());
          const sdp = await gather(pc);
          if (!stopped)
            ws.send(
              JSON.stringify({
                sdp,
                width: Math.round(
                  (video.parentElement?.clientWidth ?? 1280) * devicePixelRatio,
                ),
              }),
            );
        } catch {
          retry();
        }
      };
      ws.onmessage = (e) => {
        void pc
          .setRemoteDescription({ type: "answer", sdp: JSON.parse(e.data).sdp })
          .catch(retry);
      };
      pc.onconnectionstatechange = () => {
        if (["failed", "disconnected"].includes(pc.connectionState)) retry();
      };
      pc.ontrack = ({ track }) => {
        if (stopped) return;
        video.srcObject = new MediaStream([track]);
        track.onended = retry;
        video
          .play()
          .then(() => {
            if (!stopped) {
              clearTimeout(dead);
              set(true);
            }
          })
          .catch(retry);
      };
    }
    document.addEventListener("visibilitychange", start);
    start();
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", start);
      dispose();
    };
  }, [id, enabled]);
  return { ref, playing: enabled && playing };
}
