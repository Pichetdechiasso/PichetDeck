import { defaults, type DeckStyle, type Pad, type State } from "./model";
import { StripSettings } from "./ObsMixer";
export function Appearance({
  value,
  save,
}: {
  value?: DeckStyle;
  save: (v: DeckStyle) => void;
}) {
  const style = value ?? defaults;
  const settings = [
    ["radius", "Arrondi", 0, 36],
    ["border", "Bordure", 0, 6],
    ["shadow", "Ombres", 0, 32],
    ["glow", "Lueur", 0, 100],
    ["gap", "Espacement", 2, 20],
    ["wave", "Intensité de l’onde", 0, 100],
    ["diameter", "Diamètre de l’onde", 80, 480],
  ] as const;
  return (
    <details>
      <summary>Style global du deck</summary>
      {settings.map(([k, name, min, max]) => (
        <label key={k}>
          {name} · {style[k]}
          <input
            type="range"
            min={min}
            max={max}
            value={style[k]}
            onChange={(e) => save({ ...style, [k]: +e.target.value })}
          />
        </label>
      ))}
      <label>
        <input
          type="checkbox"
          checked={style.titles}
          onChange={(e) => save({ ...style, titles: e.target.checked })}
        />{" "}
        Afficher les titres
      </label>
      <button onClick={() => save(defaults)}>Rétablir le style</button>
    </details>
  );
}
export function StripOptions({
  p,
  s,
  patch,
}: {
  p: Pad;
  s: State;
  patch: (x: Partial<Pad>) => void;
}) {
  return (
    <>
      {["apps", "obsMixer"].includes(p.kind) && (
        <StripSettings p={p} s={s} patch={patch} />
      )}
      {["apps", "obsMixer", "mix", "micLevel", "master", "dial"].includes(
        p.kind,
      ) && (
        <label>
          Unité de gain
          <select
            value={p.unit ?? "auto"}
            onChange={(e) => patch({ unit: e.target.value as Pad["unit"] })}
          >
            <option value="auto">Automatique</option>
            <option value="percent">Pourcentage</option>
            <option value="db">Décibels</option>
          </select>
        </label>
      )}
      <details>
        <summary>Finitions de la touche</summary>
        <label>
          Titre
          <select
            value={p.titles == null ? "auto" : String(p.titles)}
            onChange={(e) =>
              patch({
                titles:
                  e.target.value === "auto" ? null : e.target.value === "true",
              })
            }
          >
            <option value="auto">Style global</option>
            <option value="true">Visible</option>
            <option value="false">Masqué</option>
          </select>
        </label>
        <label>
          Lueur
          <input
            type="range"
            value={p.glow ?? s.deck?.style?.glow ?? 55}
            onChange={(e) => patch({ glow: +e.target.value })}
          />
        </label>
        <label>
          Marge supplémentaire
          <input
            type="range"
            max="12"
            value={p.inset ?? 0}
            onChange={(e) => patch({ inset: +e.target.value })}
          />
        </label>
        <button
          onClick={() => patch({ glow: null, inset: null, titles: null })}
        >
          Hériter du style
        </button>
      </details>
    </>
  );
}
