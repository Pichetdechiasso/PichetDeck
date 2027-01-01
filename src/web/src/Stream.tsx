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
export function useHostLifetime(camera: boolean) {
  useEffect(() => {
    if (!camera) stopHost?.();
    return () => stopHost?.();
  }, [camera]);
}
export function VideoSwitch({
  camera,
  ready,
}: {
  camera: boolean;
  ready: boolean;
}) {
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
      stopHost();
      return;
    }
    if (!camera || busy || ready) return;
    wait(true);
    let stream: MediaStream | undefined;
    try {
      const media = navigator.mediaDevices;
      if (!media || !window.RTCPeerConnection) throw Error();
      let devices = await media.enumerateDevices();
      if (!devices.some((d) => d.kind === "videoinput" && d.label)) {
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
          d.kind === "videoinput" &&
          /^OBS Virtual Camera(?:$| )/i.test(d.label),
      );
      if (!source) {
        warn("Caméra virtuelle OBS introuvable. Activez-la dans OBS.");
        return;
      }
      stream = await media.getUserMedia({
        video: {
          deviceId: { exact: source.deviceId },
          width: { ideal: 1280, max: 1280 },
          height: { ideal: 720, max: 720 },
          frameRate: { ideal: 30, max: 30 },
        },
        audio: false,
      });
      if (!mounted.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const track = stream.getVideoTracks()[0];
      track.contentHint = "detail";
      if (!/^OBS Virtual Camera(?:$| )/i.test(track.label)) throw Error();
      const peers = new Map<string, RTCPeerConnection>();
      const ws = socket("/admin/video");
      function close() {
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
            params.encodings[0].scaleResolutionDownBy = width < 480 ? 2 : 1;
            params.encodings[0].maxBitrate = width < 480 ? 1600000 : 5200000;
            params.encodings[0].maxFramerate = 30;
            params.degradationPreference =
              width >= 480 ? "maintain-resolution" : "balanced";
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
    } finally {
      wait(false);
    }
  }
  return (
    <div>
      <p>
        Flux direct · 720p / 30 i/s maximum. La caméra virtuelle OBS sera
        visible sur les appareils associés. Activez-la dans OBS puis gardez cet
        éditeur ouvert.
      </p>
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
