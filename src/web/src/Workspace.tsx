import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  GripHorizontal,
  Minus,
  RotateCcw,
  PanelLeft,
  SlidersHorizontal,
} from "lucide-react";
import type { Paint } from "./model";
import "./workspace.css";

export function Panel({
  right = false,
  children,
}: {
  right?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null),
    key = "deck.panel." + Number(right);
  const [fold, collapse] = useState(
    localStorage.getItem(key + ".fold") === "1",
  );
  const Icon = right ? SlidersHorizontal : PanelLeft;
  function reset() {
    const el = ref.current!;
    el.removeAttribute("style");
    localStorage.removeItem(key);
  }
  useEffect(() => {
    const el = ref.current!;
    const stored = localStorage.getItem(key);
    if (stored) {
      const [x, y, w, h] = JSON.parse(stored);
      Object.assign(el.style, {
        left: x + "px",
        top: y + "px",
        width: w + "px",
        height: h + "px",
        right: "auto",
      });
    }
    function fit() {
      if (fold) return;
      const r = el.getBoundingClientRect();
      if (r.right > innerWidth - 5)
        el.style.left = Math.max(5, innerWidth - r.width - 10) + "px";
      if (r.bottom > innerHeight - 35)
        el.style.top = Math.max(72, innerHeight - r.height - 42) + "px";
    }
    function save() {
      fit();
      if (fold || (!el.style.width && !el.style.left)) return;
      const r = el.getBoundingClientRect();
      localStorage.setItem(key, JSON.stringify([r.x, r.y, r.width, r.height]));
    }
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("pointerup", save);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("pointerup", save);
    };
  }, [fold, key]);
  return (
    <aside
      ref={ref}
      className={
        "floating " +
        (right ? "inspector" : "library") +
        (fold ? " folded" : "")
      }
    >
      <div
        className="handle"
        onPointerDown={(e) => {
          if (fold || e.button !== 0 || (e.target as Element).closest("button"))
            return;
          const el = ref.current!,
            r = el.getBoundingClientRect(),
            dx = e.clientX - r.left,
            dy = e.clientY - r.top;
          const head = e.currentTarget;
          head.setPointerCapture(e.pointerId);
          head.onpointermove = (ev) => {
            const max = innerWidth - r.width - 10,
              bottom = innerHeight - r.height - 42;
            let x = ev.clientX - dx,
              y = ev.clientY - dy;
            x = x < 30 ? 10 : x > max - 20 ? max : x;
            y = y < 90 ? 76 : y > bottom - 14 ? bottom : y;
            y = Math.max(70, y);
            Object.assign(el.style, {
              left: x + "px",
              right: "auto",
              top: y + "px",
            });
          };
          head.onlostpointercapture = () => (head.onpointermove = null);
        }}
      >
        <Icon />
        {!fold && (
          <>
            <strong>{right ? "Inspecteur" : "Bibliothèque"}</strong>
            <GripHorizontal />
            <button title="Replacer le panneau" onClick={reset}>
              <RotateCcw />
            </button>
          </>
        )}
        <button
          title={fold ? "Déployer" : "Réduire"}
          onClick={() => {
            localStorage.setItem(key + ".fold", fold ? "0" : "1");
            collapse(!fold);
          }}
        >
          {fold ? <Icon /> : <Minus />}
        </button>
      </div>
      <div className="scrollPane" hidden={fold}>
        {children}
      </div>
    </aside>
  );
}
export function Styles({
  paint,
  update,
}: {
  paint?: Paint;
  update: (p: Paint) => void;
}) {
  const [styles, save] = useState<Record<string, Paint>>(() =>
    JSON.parse(localStorage.getItem("deck.styles") || "{}"),
  );
  function push(next: Record<string, Paint>) {
    localStorage.setItem("deck.styles", JSON.stringify(next));
    save(next);
  }
  return (
    <>
      {(
        [
          ["widgetOpacity", "Opacité individuelle", 100, 100],
          ["radius", "Arrondi", 13, 36],
          ["border", "Bordure", 1, 6],
          ["shadow", "Ombre", 8, 32],
        ] as const
      ).map(([field, label, base, max]) => (
        <label key={field}>
          {label} · {paint?.[field] ?? base}
          {field === "widgetOpacity" ? " %" : " px"}
          <input
            type="range"
            min={0}
            max={max}
            value={paint?.[field] ?? base}
            onChange={(e) => update({ ...paint, [field]: +e.target.value })}
          />
        </label>
      ))}
      <button
        onClick={() => {
          const name = prompt("Nom du style")?.trim();
          if (
            name &&
            (!Object.hasOwn(styles, name) || confirm("Remplacer ce style ?"))
          )
            push({ ...styles, [name]: paint ?? {} });
        }}
      >
        Enregistrer le style
      </button>
      {Object.entries(styles).map(([name, value]) => (
        <div className="row" key={name}>
          <button className="item" onClick={() => update(value)}>
            {name}
          </button>
          <button
            title="Supprimer le style"
            onClick={() => {
              if (confirm("Supprimer " + name + " ?")) {
                const next = { ...styles };
                delete next[name];
                push(next);
              }
            }}
          >
            ×
          </button>
        </div>
      ))}
    </>
  );
}
