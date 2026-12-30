import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, X, Scissors } from "lucide-react";
import { type Clip, post, warn } from "./model";
function wav(buffer: AudioBuffer, from: number, to: number) {
  const rate = buffer.sampleRate,
    start = Math.round(from * rate),
    end = Math.min(buffer.length, Math.round(to * rate)),
    channels = buffer.numberOfChannels;
  const size = (end - start) * 2 * channels;
  if (size < 2 || size > 32 * 1024 * 1024 - 44) throw Error();
  const view = new DataView(new ArrayBuffer(44 + size));
  function str(i: number, s: string) {
    for (const c of s) view.setUint8(i++, c.charCodeAt(0));
  }
  function u32(i: number, n: number) {
    view.setUint32(i, n, true);
  }
  function u16(i: number, n: number) {
    view.setUint16(i, n, true);
  }
  str(0, "RIFF");
  u32(4, size + 36);
  str(8, "WAVEfmt ");
  u32(16, 16);
  u16(20, 1);
  u16(22, channels);
  u32(24, rate);
  u32(28, rate * channels * 2);
  u16(32, channels * 2);
  u16(34, 16);
  str(36, "data");
  u32(40, size);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = start; i < end; i++)
      view.setInt16(
        44 + 2 * ((i - start) * channels + c),
        Math.max(-1, Math.min(1, data[i])) * 32767,
        true,
      );
  }
  return new Blob([view.buffer], { type: "audio/wav" });
}
export function Trim({
  clip,
  close,
  add,
}: {
  clip: Clip;
  close: () => void;
  add: (c: Clip) => void;
}) {
  const [audio, set] = useState<AudioBuffer>(),
    [from, left] = useState(0),
    [to, right] = useState(0),
    [name, rename] = useState(clip.name + " · extrait"),
    [busy, wait] = useState(false);
  const ctx = useRef<AudioContext | null>(null),
    source = useRef<AudioBufferSourceNode | null>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const a = (ctx.current = new AudioContext());
    fetch("/admin/audio/" + clip.id)
      .then((r) => r.arrayBuffer())
      .then((b) => a.decodeAudioData(b))
      .then((b) => {
        set(b);
        right(b.duration);
      })
      .catch(() => {
        warn("Décodage impossible");
        close();
      });
    return () => {
      source.current?.stop();
      a.close();
    };
  }, []);
  const peaks = useMemo(() => {
    if (!audio) return [];
    const data = audio.getChannelData(0);
    const result = Array.from({ length: 400 }, (_, i) => {
      let peak = 0;
      for (
        let j = Math.floor((i * data.length) / 400);
        j < ((i + 1) * data.length) / 400;
        j++
      )
        peak = Math.max(peak, Math.abs(data[j]));
      return peak;
    });
    const top = Math.max(0.0001, ...result);
    return result.map((p) => Math.sqrt(p / top));
  }, [audio]);
  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!audio || !g) return;
    g.clearRect(0, 0, 800, 150);
    const x = (from * 800) / audio.duration,
      y = (to * 800) / audio.duration;
    g.fillStyle = "#ff632119";
    g.fillRect(x, 0, y - x, 150);
    peaks.forEach((v, i) => {
      g.fillStyle = i * 2 >= x && i * 2 <= y ? "#ff8048" : "#646874";
      g.fillRect(i * 2, 74 - v * 70, 1.5, 2 + v * 140);
    });
    g.fillStyle = "#ffaa71";
    g.fillRect(x, 0, 2, 150);
    g.fillRect(y - 2, 0, 2, 150);
  }, [peaks, audio, from, to]);
  async function save() {
    if (!audio) return;
    wait(true);
    try {
      const data = new FormData();
      data.append("file", wav(audio, from, to), name.trim() + ".wav");
      const c = await post("/admin/upload", data);
      add(c);
      close();
    } catch {
      warn("Extrait invalide ou supérieur à 32 Mo");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="shade">
      <section className="modal trim">
        <button className="close" onClick={close}>
          <X />
        </button>
        <small>ÉDITION NON DESTRUCTIVE</small>
        <h2>{clip.name}</h2>
        <canvas ref={canvas} width="800" height="150" />
        {audio ? (
          <>
            {[true, false].map((begin) => {
              const value = begin ? from : to;
              const update = (v: number) => {
                if (Number.isFinite(v))
                  begin
                    ? left(Math.max(0, Math.min(v, to - 0.01)))
                    : right(Math.min(audio.duration, Math.max(v, from + 0.01)));
              };
              return (
                <div className="row" key={String(begin)}>
                  <b>{begin ? "Début" : "Fin"}</b>
                  <input
                    type="range"
                    min={0}
                    max={audio.duration}
                    value={value}
                    step={0.001}
                    onChange={(e) => update(+e.target.value)}
                  />
                  <input
                    aria-label={begin ? "Début" : "Fin"}
                    type="number"
                    step=".001"
                    key={value}
                    defaultValue={value.toFixed(3)}
                    onBlur={(e) => update(e.target.valueAsNumber)}
                  />
                  s
                </div>
              );
            })}
            <div className="row">
              <button
                onClick={() => {
                  const a = ctx.current!;
                  a.resume();
                  source.current?.stop();
                  const node = (source.current = a.createBufferSource());
                  node.buffer = audio;
                  node.connect(a.destination);
                  node.start(0, from, to - from);
                }}
              >
                <Play />
                Écouter
              </button>
              <button onClick={() => source.current?.stop()}>
                <Square />
              </button>
              {(to - from).toFixed(3)} s
            </div>
            <input
              value={name}
              onChange={(e) => rename(e.target.value)}
              maxLength={70}
            />
            <button
              className="orange"
              disabled={busy || !name.trim()}
              onClick={save}
            >
              <Scissors />
              Créer le pad
            </button>
          </>
        ) : (
          <p>Décodage…</p>
        )}
      </section>
    </div>
  );
}
