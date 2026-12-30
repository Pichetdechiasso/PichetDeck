import { ImagePlus, X } from "lucide-react";
import { post, warn, type Paint, type Box } from "./model";
import { constrain } from "./Board";
export function Position({
  box,
  save,
  reset,
}: {
  box: Box;
  save: (b: Box) => void;
  reset: () => void;
}) {
  return (
    <>
      <h3>
        Position · %{" "}
        <button
          title="Réorganiser toute la page pour cette orientation"
          onClick={reset}
        >
          Auto
        </button>
      </h3>
      <div className="coords">
        {(["x", "y", "w", "h"] as const).map((k, i) => (
          <label key={k}>
            {["X", "Y", "Larg.", "Haut."][i]}
            <input
              type="number"
              step="any"
              key={box[k]}
              defaultValue={box[k]}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const value = e.currentTarget.valueAsNumber;
                if (Number.isFinite(value) && value !== box[k])
                  save(constrain({ ...box, [k]: value }));
              }}
            />
          </label>
        ))}
      </div>
    </>
  );
}
export function Design({
  paint,
  update,
  page = false,
}: {
  paint?: Paint;
  update: (value: Paint) => void;
  page?: boolean;
}) {
  const set = (part: Paint) => update({ ...paint, ...part });
  async function upload(f?: File) {
    if (!f) return;
    const data = new FormData();
    data.append("file", f);
    try {
      const { id } = await post("/admin/background", data);
      set({ image: id });
    } catch {
      warn("Image illisible ou trop grande · 8 Mo maximum");
    }
  }
  return (
    <div className="design">
      <h3>
        {page ? "Fond de page" : "Apparence"}
        <button title="Réinitialiser le style" onClick={() => update({})}>
          Défaut
        </button>
      </h3>
      <div className="row">
        <label>
          Fond
          <input
            type="color"
            value={paint?.background || "#202329"}
            onChange={(e) => set({ background: e.target.value })}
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
          Image
          <input
            hidden
            type="file"
            accept="image/png,image/jpeg,image/bmp"
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        {paint?.image && (
          <button title="Retirer l’image" onClick={() => set({ image: "" })}>
            <X />
          </button>
        )}
      </div>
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
