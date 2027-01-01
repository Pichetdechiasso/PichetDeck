import { useEffect, useRef, useState } from "react";
import { compress } from "./Video";
import { ImagePlus, X } from "lucide-react";
import { post, warn, type Paint } from "./model";
export function Design({
  paint,
  update,
  page = false,
}: {
  paint?: Paint;
  update: (value: Paint) => void;
  page?: boolean;
}) {
  const [optimized, opt] = useState(false),
    [busy, wait] = useState(false);
  const job = useRef<AbortController | null>(null);
  useEffect(() => () => job.current?.abort(), []);
  const latest = useRef(paint);
  latest.current = paint;
  const set = (part: Paint) => update({ ...latest.current, ...part });
  async function upload(f?: File) {
    if (!f) return;
    const video = page && /[.](mp4|webm)$/i.test(f.name);
    if (busy) return;
    const controller = new AbortController();
    job.current = controller;
    wait(true);
    try {
      if (video && optimized) f = await compress(f, controller.signal);
      if (controller.signal.aborted) return;
      if (video && f.size > 33554432)
        return warn("Vidéo trop grande · 32 Mo maximum après conversion");
      const data = new FormData();
      data.append("file", f);
      const { id } = await post("/admin/background", data);
      if (!controller.signal.aborted) set({ image: id });
    } catch {
      if (!controller.signal.aborted)
        warn(
          video
            ? "Vidéo illisible ou conversion impossible (3 min max)"
            : "Image illisible ou trop grande · 8 Mo maximum",
        );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="design">
      <h3>
        {page ? "Fond de page" : "Apparence"}
        <button
          title="Réinitialiser le style"
          onClick={() =>
            update(page ? { background: "#172035", image: "aurora" } : {})
          }
        >
          Défaut
        </button>
      </h3>
      <div className="row">
        <label>
          Fond
          <input
            type="color"
            value={paint?.background || "#202329"}
            onChange={(e) =>
              set({
                background: e.target.value,
                ...(page && paint?.image === "aurora" ? { image: "" } : {}),
              })
            }
          />
        </label>
        {!page && (
          <label>
            Texte
            <input
              type="color"
              value={paint?.ink || "#f2f3f5"}
              onChange={(e) => set({ ink: e.target.value })}
            />
          </label>
        )}
        <label className="upload">
          <ImagePlus />
          {page ? "Image ou vidéo" : "Image"}
          <input
            hidden
            type="file"
            accept={
              page
                ? "image/png,image/jpeg,image/bmp,video/mp4,video/webm,.mp4,.webm"
                : "image/png,image/jpeg,image/bmp"
            }
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {paint?.image && (
          <button title="Retirer le fond" onClick={() => set({ image: "" })}>
            <X />
          </button>
        )}
      </div>
      {page && (
        <label>
          Opacité du fond des widgets · {paint?.widgetOpacity ?? 100} %
          <input
            type="range"
            min={0}
            max={100}
            value={paint?.widgetOpacity ?? 100}
            onChange={(event) =>
              update({
                ...(paint ?? { image: "aurora", background: "#172035" }),
                widgetOpacity: +event.target.value,
              })
            }
          />
        </label>
      )}
      {page && (
        <label>
          <input
            type="checkbox"
            checked={optimized}
            disabled={busy}
            onChange={(e) => opt(e.target.checked)}
          />
          Convertir localement · 720p / 24 i/s
        </label>
      )}
      {busy && (
        <button onClick={() => job.current?.abort()}>Annuler l’import…</button>
      )}
      {page && <small>MP4 ou WebM · 32 Mo max · Boucle sans son</small>}
      {paint?.image && (
        <label>
          Voile · {paint.shade ?? 45} %
          <input
            type="range"
            value={paint.shade ?? 45}
            onChange={(e) => set({ shade: +e.target.value })}
          />
        </label>
      )}
      {!page && (
        <>
          <label>
            Animation tactile
            <select
              value={paint?.motion || "press"}
              onChange={(e) => set({ motion: e.target.value })}
            >
              {["none", "press", "pulse", "glow", "bounce", "wave"].map(
                (m, i) => (
                  <option key={m} value={m}>
                    {
                      [
                        "Aucune",
                        "Pression",
                        "Pulsation",
                        "Lueur",
                        "Rebond",
                        "Onde",
                      ][i]
                    }
                  </option>
                ),
              )}
            </select>
          </label>
          {paint?.motion !== "none" && (
            <label>
              Durée · {paint?.speed ?? 220} ms
              <input
                type="range"
                min={80}
                max={1500}
                step={10}
                value={paint?.speed ?? 220}
                onChange={(e) => set({ speed: +e.target.value })}
              />
            </label>
          )}
        </>
      )}
    </div>
  );
}
