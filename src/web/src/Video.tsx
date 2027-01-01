import { useRef, useEffect } from "react";
import { warn } from "./model";
export function Wallpaper({
  src,
  edit,
  awake = true,
}: {
  awake?: boolean;
  src: string;
  edit?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current!;
    let visible = false;
    function sync() {
      if (awake && visible && !document.hidden) void v.play().catch(() => {});
      else v.pause();
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      v.pause();
    };
  }, [src, awake]);
  return (
    <video
      ref={ref}
      preload="auto"
      className="pageVideo"
      src={src}
      aria-hidden="true"
      muted
      playsInline
      loop
      disablePictureInPicture
      onError={() => edit && warn("Vidéo incompatible · Essayez un MP4 H.264")}
    />
  );
}
export async function compress(file: File, signal: AbortSignal) {
  const v = document.createElement("video"),
    canvas = document.createElement("canvas");
  v.muted = true;
  v.playsInline = true;
  const url = URL.createObjectURL(file);
  let stream: MediaStream | undefined,
    raf = 0;
  try {
    await new Promise<void>((ok, fail) => {
      v.onloadeddata = () => ok();
      v.onerror = fail;
      signal.addEventListener("abort", () => fail(signal.reason), {
        once: true,
      });
      v.src = url;
    });
    if (!Number.isFinite(v.duration)) {
      await new Promise<void>((ok, fail) => {
        v.onseeked = () => {
          v.onseeked = () => ok();
          v.currentTime = 0;
        };
        v.onerror = fail;
        signal.addEventListener("abort", () => fail(signal.reason), {
          once: true,
        });
        v.currentTime = 1e7;
      });
    }
    if (!Number.isFinite(v.duration) || v.duration > 180) throw Error();
    const ratio = Math.min(
      1280 / Math.max(v.videoWidth, v.videoHeight),
      720 / Math.min(v.videoWidth, v.videoHeight),
      1,
    );
    canvas.width = Math.max(2, Math.round((v.videoWidth * ratio) / 2) * 2);
    canvas.height = Math.max(2, Math.round((v.videoHeight * ratio) / 2) * 2);
    const ctx = canvas.getContext("2d", { alpha: false })!;
    let last = -1;
    const draw = () => {
      if (v.currentTime - last >= 1 / 25) {
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        last = v.currentTime;
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    stream = canvas.captureStream(24);
    const mimeType = [
      "video/mp4;codecs=avc1.42E01F",
      "video/webm;codecs=vp8",
    ].find((x) => MediaRecorder.isTypeSupported(x));
    if (!mimeType) throw Error();
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: Math.min(
        2600000,
        Math.floor(230000000 / Math.max(1, v.duration)),
      ),
    });
    const data: Blob[] = [];
    await new Promise<void>((ok, fail) => {
      recorder.ondataavailable = (e) => data.push(e.data);
      recorder.onerror = fail;
      recorder.onstop = () => ok();
      v.onended = () => recorder.stop();
      v.onerror = fail;
      signal.addEventListener("abort", () => fail(signal.reason), {
        once: true,
      });
      if (signal.aborted) {
        fail(signal.reason);
        return;
      }
      recorder.start(1000);
      v.play().catch(fail);
    });
    const type = mimeType.split(";")[0];
    return new File(data, "fond." + type.split("/")[1], { type });
  } finally {
    cancelAnimationFrame(raf);
    v.pause();
    stream?.getTracks().forEach((t) => t.stop());
    URL.revokeObjectURL(url);
  }
}
export function useAdaptiveMotion() {
  useEffect(() => {
    let raf = 0,
      timer = 0,
      start = 0,
      last = 0,
      frames = 0;
    function sample() {
      if (raf || document.hidden || performance.now() - last < 4000) return;
      clearTimeout(timer);
      start = performance.now();
      frames = 0;
      raf = requestAnimationFrame(step);
    }
    function step(now: number) {
      frames++;
      if (now - start < 850) {
        raf = requestAnimationFrame(step);
        return;
      }
      const fps = (1000 * frames) / (now - start);
      if (!document.hidden && (fps < 46 || fps > 55)) {
        const slow = fps < 46;
        document.body.classList.toggle("economy", slow);
        document
          .querySelectorAll<HTMLVideoElement>(".remote video.pageVideo")
          .forEach((v) => (v.playbackRate = slow ? 0.75 : 1));
      }
      last = now;
      raf = 0;
      timer = window.setTimeout(sample, 15000);
    }
    last = -10000;
    timer = window.setTimeout(sample, 1200);
    document.addEventListener("visibilitychange", sample);
    window.addEventListener("pointerup", sample, { passive: true });
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", sample);
      window.removeEventListener("pointerup", sample);
      document.body.classList.remove("economy");
    };
  }, []);
}
