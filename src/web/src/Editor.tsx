import { Appearance, StripOptions } from "./Appearance80";
import { Maximize } from "lucide-react";
import { useHostLifetime } from "./Stream";
import { Panel, Styles } from "./Workspace";
import { ToolSettings } from "./Tools";
import { Library, CustomIcon } from "./Library";
import { SettingsHost } from "./Settings";
import { Trim } from "./Trim";
import { Plus, Scissors, Mic } from "lucide-react";
import { upgrade } from "./model";
import { useState, useRef, useEffect } from "react";
import {
  Copy,
  Trash2,
  Pencil,
  Undo2,
  Redo2,
  QrCode,
  RotateCw,
  Upload,
  ChevronUp,
  ChevronDown,
  Smartphone,
  Download,
  PanelLeft,
  Play,
  SquarePen,
  Settings2,
  Search,
} from "lucide-react";
import {
  icons,
  registry,
  make,
  colors,
  starter,
  uid,
  warn,
  post,
  type State,
  type Pad,
  type Deck,
  type Clip,
  type Kind,
} from "./model";
import { Board } from "./Board";
import { Design } from "./Design";
import { ExtraSettings } from "./Extras";
import { Logo } from "./main";
const clone = <T,>(o: T): T => structuredClone(o);
function shift<T>(a: T[], i: number, j: number) {
  if (j >= 0 && j < a.length) a.splice(j, 0, ...a.splice(i, 1));
}
export function Editor({ s, open }: { s: State; open: () => void }) {
  useHostLifetime(!!s.obs?.camera);
  const [tab, choose] = useState(false),
    [cut, trim] = useState<Clip>();
  const [d, set] = useState(() => upgrade(s.deck ?? null)),
    [id, pick] = useState(""),
    [q, search] = useState(""),
    [edit, toggle] = useState(true),
    [portrait, rotate] = useState(false),
    [saved, status] = useState("Enregistré");
  const past = useRef<Deck[]>([]),
    future = useRef<Deck[]>([]),
    chain = useRef(Promise.resolve()),
    current = useRef(d);
  const prof = d.profiles[d.active],
    pages = prof.pages,
    page = pages[d.page],
    pads = page.pads,
    p = pads.find((x) => x.id === id) ?? pads[0];
  const cols = prof.columns ?? 5,
    rows = prof.rows ?? 4;
  const [group, selectGroup] = useState<string[]>([]);
  const clipboard = useRef<Pad[]>([]);
  const lastPatch = useRef({ key: "", time: 0 });
  function resizeGrid(columns: number, rows: number) {
    const fits = prof.pages.every((pg) =>
      pg.pads.every(
        (t) =>
          t.width <= columns &&
          t.height <= rows &&
          (!t.cell ||
            (((t.cell - 1) % cols) + t.width <= columns &&
              Math.floor((t.cell - 1) / cols) + t.height <= rows)),
      ),
    );
    if (
      !fits &&
      !confirm(
        "Adapter les dimensions et replacer automatiquement les widgets qui dépassent, sur toutes les pages du profil ?",
      )
    )
      return;
    change((n) => {
      const profile = n.profiles[n.active];
      profile.columns = columns;
      profile.rows = rows;
      for (const pg of profile.pages)
        for (const t of pg.pads) {
          t.width = Math.min(t.width, columns);
          t.height = Math.min(t.height, rows);
          if (t.cell) {
            const x = (t.cell - 1) % cols,
              y = Math.floor((t.cell - 1) / cols);
            t.cell =
              x + t.width <= columns && y + t.height <= rows
                ? y * columns + x + 1
                : 0;
          }
        }
    });
  }
  useEffect(() => selectGroup([]), [d.active, d.page]);
  function select(key: string, multi = false) {
    if (!multi) {
      selectGroup([]);
      pick(key);
      return;
    }
    const keys = new Set(group.length ? group : p ? [p.id] : []);
    if (keys.has(key)) keys.delete(key);
    else keys.add(key);
    selectGroup([...keys]);
    pick([...keys].at(-1) ?? key);
  }
  function selectedPads() {
    return pads.filter((t) =>
      group.length ? group.includes(t.id) : t.id === p?.id,
    );
  }
  function paste(items: Pad[]) {
    if (!items.length) return;
    if (items.length + pads.length > 80) return warn("Page pleine");
    const fresh = items.map((t) => ({
      ...clone(t),
      id: uid(),
      cell: 0,
      width: Math.min(cols, t.width),
      height: Math.min(rows, t.height),
    }));
    change((_, a) => a.push(...fresh));
    pick(fresh[0].id);
    selectGroup(fresh.map((t) => t.id));
  }
  function removeSelection() {
    const items = selectedPads();
    if (
      !items.length ||
      (items.length > 1 && !confirm("Supprimer " + items.length + " widgets ?"))
    )
      return;
    const ids = new Set(items.map((t) => t.id));
    change((_, a) => a.splice(0, a.length, ...a.filter((t) => !ids.has(t.id))));
    selectGroup([]);
    pick("");
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        !edit ||
        document.querySelector(".shade") ||
        (e.target as Element)?.closest(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return;
      const k = e.key.toLowerCase(),
        mod = e.ctrlKey || e.metaKey;
      if (mod && k === "c") clipboard.current = clone(selectedPads());
      else if (mod && k === "v") paste(clipboard.current);
      else if (mod && k === "d") paste(selectedPads());
      else if (mod && (k === "y" || k === "z"))
        history(k === "z" && !e.shiftKey);
      else if (mod && k === "a") selectGroup(pads.map((t) => t.id));
      else if (k === "delete") removeSelection();
      else if (k === "escape") selectGroup([]);
      else return;
      e.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function save(n: Deck) {
    n.version = 6;
    current.current = n;
    set(n);
    status("Enregistrement…");
    chain.current = chain.current
      .then(async () => {
        if (current.current !== n) return;
        await post("/admin/save", n);
      })
      .then(() => {
        if (current.current === n) status("Enregistré");
      })
      .catch(() => {
        status("Échec de sauvegarde");
        warn("Modifications non enregistrées");
      });
  }
  useEffect(() => {
    if (!s.deck || s.deck.version < 6) save(d);
  }, []);
  useEffect(() => {
    document.querySelector(".chosen")?.scrollIntoView({ block: "nearest" });
  }, [id, d.page, d.active]);
  function change(fn: (x: Deck, list: Pad[]) => void, merge = "") {
    const old = current.current,
      n = clone(old);
    fn(n, n.profiles[n.active].pages[n.page].pads);
    if (
      !merge ||
      lastPatch.current.key !== merge ||
      performance.now() - lastPatch.current.time > 450
    )
      past.current = [...past.current.slice(-69), old];
    lastPatch.current = { key: merge, time: performance.now() };
    future.current = [];
    save(n);
  }
  function position(i: number, cell: number) {
    change((_, list) => {
      const item = list[i];
      item.cell = cell;
      if (!cell) return;
      const x = (cell - 1) % cols,
        y = Math.floor((cell - 1) / cols);
      for (const other of list) {
        if (!other.cell || other === item) continue;
        const a = (other.cell - 1) % cols,
          b = Math.floor((other.cell - 1) / cols);
        if (
          x < a + other.width &&
          a < x + item.width &&
          y < b + other.height &&
          b < y + item.height
        )
          other.cell = 0;
      }
    });
  }
  function patch(values: Partial<Pad>) {
    const bulk = [
      "paint",
      "color",
      "icon",
      "customIcon",
      "width",
      "height",
      "cell",
    ].includes(Object.keys(values)[0]);
    change(
      (_, a) => {
        for (const t of a)
          if (t.id === p.id || (bulk && group.includes(t.id))) {
            if (t.id !== p.id && values.paint && p.paint) {
              const delta = Object.entries(values.paint).filter(
                ([key, value]) =>
                  p.paint?.[key as keyof typeof p.paint] !== value,
              );
              t.paint = { ...t.paint, ...Object.fromEntries(delta) };
            } else Object.assign(t, values);
          }
      },
      p.id + Object.keys(values).join(),
    );
  }
  function add(o: Pad) {
    selectGroup([]);
    o.width = Math.min(cols, o.width);
    o.height = Math.min(rows, o.height);
    delete o.cell;
    delete o.tall;
    delete o.wide;
    if (pads.length >= 80) return warn("Page pleine");
    change((_, a) => a.push(o));
    pick(o.id);
    toggle(true);
  }
  function clip(c: Clip) {
    add({
      ...make("sound", pads.length % 6),
      sound: c.id,
      name: c.name.slice(0, 60),
    });
  }
  async function upload(files: FileList | null) {
    for (const f of Array.from(files ?? [])) {
      const data = new FormData();
      data.append("file", f);
      try {
        clip(await post("/admin/upload", data));
      } catch {
        warn("Import impossible · format, décodeur ou taille (32 Mo)");
      }
    }
  }
  function go(i: number) {
    if (pages[i])
      change((n) => {
        n.page = i;
      });
  }
  function manage(profile: boolean, op: string) {
    const i = profile ? d.active : d.page,
      items = profile ? d.profiles : pages;
    if (
      op === "remove" &&
      (items.length === 1 || !confirm("Supprimer " + items[i].name + " ?"))
    )
      return;
    let name = "";
    if (op === "new" || op === "rename") {
      name =
        prompt("Nom", op === "new" ? "" : items[i].name)
          ?.trim()
          .slice(0, 60) ?? "";
      if (!name) return;
    }
    change((n) => {
      const a = profile ? n.profiles : n.profiles[n.active].pages;
      let pos = i;
      if (op === "rename") a[i].name = name;
      if (op === "new") {
        if (profile)
          n.profiles.push({ name, pages: [{ name: "Accueil", pads: [] }] });
        else n.profiles[n.active].pages.push({ name, pads: [] });
        pos = a.length - 1;
      }
      if (op === "copy") {
        const copy = clone(a[i]);
        copy.name = copy.name.slice(0, 50) + " copie";
        if ("pages" in copy) {
          copy.pages.forEach((pg) => pg.pads.forEach((b) => (b.id = uid())));
          n.profiles.push(copy);
        } else {
          copy.pads.forEach((b) => (b.id = uid()));
          n.profiles[n.active].pages.push(copy);
        }
        pos = a.length - 1;
      }
      if (op === "remove") {
        a.splice(i, 1);
        pos = Math.min(i, a.length - 1);
      }
      if (op === "up" || op === "down") {
        pos = Math.max(0, Math.min(a.length - 1, i + (op === "up" ? -1 : 1)));
        shift<(typeof a)[number]>(a, i, pos);
      }
      if (profile) {
        n.active = pos;
        n.page = 0;
      } else n.page = pos;
    });
  }
  function tools(profile: boolean) {
    return (
      <div className="tools">
        {[Plus, Pencil, Copy, ChevronUp, ChevronDown, Trash2].map((C, i) => (
          <button
            key={i}
            title={
              [
                "Ajouter",
                "Renommer",
                "Dupliquer",
                "Monter",
                "Descendre",
                "Supprimer",
              ][i] + (profile ? " le profil" : " la page")
            }
            onClick={() =>
              manage(
                profile,
                ["new", "rename", "copy", "up", "down", "remove"][i],
              )
            }
          >
            <C />
          </button>
        ))}
      </div>
    );
  }
  function history(back: boolean) {
    lastPatch.current.key = "";
    selectGroup([]);
    const n = (back ? past : future).current.pop();
    if (n) {
      (back ? future : past).current.push(d);
      save(n);
    }
  }
  async function restore(file?: File) {
    if (!file || !confirm("Remplacer les profils actuels ?")) return;
    try {
      if (file.size > 1048576) throw Error();
      const n = JSON.parse(await file.text());
      await chain.current;
      await post("/admin/save", upgrade(n));
      past.current.push(d);
      location.reload();
    } catch {
      warn("Fichier invalide ou incompatible");
    }
  }
  return (
    <div
      className="editor"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        upload(e.dataTransfer.files);
      }}
    >
      <SettingsHost s={s} pair={open} />
      {cut && <Trim clip={cut} close={() => trim(undefined)} add={clip} />}
      <header>
        <Logo />
        <select
          value={d.active}
          aria-label="Profil"
          onChange={(e) =>
            change((n) => {
              n.active = +e.target.value;
              n.page = 0;
            })
          }
        >
          {d.profiles.map((x, i) => (
            <option key={i} value={i}>
              {x.name}
            </option>
          ))}
        </select>
        <button
          title="Annuler"
          disabled={!past.current.length}
          onClick={() => history(true)}
        >
          <Undo2 />
        </button>
        <button
          title="Rétablir"
          disabled={!future.current.length}
          onClick={() => history(false)}
        >
          <Redo2 />
        </button>
        <div className="push" />
        <button
          className={s.route ? "liveBus" : ""}
          title={
            s.route?.mic
              ? "Voix et sons transmis au micro virtuel"
              : s.route
                ? "Sons seuls vers le micro virtuel"
                : "Configurer le mixage"
          }
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("settings", { detail: "Micro virtuel" }),
            )
          }
        >
          <Mic />
          {s.route ? "Mix actif" : "Micro virtuel"}
        </button>
        <span className="led" /> Serveur local{" "}
        <button className="orange" onClick={open}>
          <QrCode />
          Connecter
        </button>
        <button
          title="Paramètres"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("settings", { detail: "Général" }),
            )
          }
        >
          <Settings2 />
        </button>
      </header>
      <Panel>
        <h3>
          Pages <PanelLeft />
        </h3>
        {pages.map((x, i) => (
          <button
            key={i}
            className={"item " + (d.page === i ? "active" : "")}
            onClick={() => go(i)}
          >
            <small>{String(i + 1).padStart(2, "0")}</small>
            {x.name}
          </button>
        ))}
        {tools(false)}
        <details>
          <summary>
            Grille du profil · {cols} × {rows}
          </summary>
          <div className="row">
            <label>
              Largeur
              <select
                value={cols}
                onChange={(e) => resizeGrid(+e.target.value, rows)}
              >
                {[3, 4, 5, 6, 7, 8].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <label>
              Hauteur
              <select
                value={rows}
                onChange={(e) => resizeGrid(cols, +e.target.value)}
              >
                {[2, 3, 4, 5, 6].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
        </details>
        <Appearance
          value={d.style}
          save={(style) =>
            change((n) => {
              n.style = style;
            })
          }
        />
        <details>
          <summary>Fond de page</summary>
          <Design
            key={d.active + "-" + d.page}
            page
            paint={page.paint}
            update={(paint) =>
              change((n) => {
                n.profiles[d.active].pages[d.page].paint = paint;
              })
            }
          />
        </details>
        <div className="row tabs">
          <button
            className={!tab ? "active" : ""}
            onClick={() => choose(false)}
          >
            Widgets
          </button>
          <button className={tab ? "active" : ""} onClick={() => choose(true)}>
            Sons ({s.clips.length})
          </button>
        </div>
        <div className="row">
          <Search />
          <input
            placeholder="Rechercher"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <label className="upload">
          <Upload /> Importer un son
          <input
            hidden
            type="file"
            accept=".wav,.mp3,.ogg,.flac"
            multiple
            onChange={(e) => {
              upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        {tab ? (
          s.clips
            .filter((c) => c.name.toLowerCase().includes(q.toLowerCase()))
            .map((c) => (
              <div className="row clip" key={c.id}>
                <button className="item" onClick={() => clip(c)}>
                  + {c.name}
                </button>
                <button title={"Découper " + c.name} onClick={() => trim(c)}>
                  <Scissors />
                </button>
              </div>
            ))
        ) : (
          <Library query={q} add={add} />
        )}
        <details>
          <summary>Profils</summary>
          {tools(true)}
          <div className="row">
            <button
              title="Exporter les profils"
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([JSON.stringify(d)]));
                a.download = "PichetDeck.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              <Download /> JSON
            </button>
            <label className="upload">
              <Upload />
              JSON
              <input
                hidden
                type="file"
                accept=".json"
                onChange={(e) => restore(e.target.files?.[0])}
              />
            </label>
          </div>
        </details>
      </Panel>
      <main>
        <div className="bar">
          <span className="sheetNo">{String(d.page + 1).padStart(2, "0")}</span>
          <h2>{page.name}</h2>
          <span className="gridSize">
            {cols} × {rows}
          </span>
          <div className="push" />
          {document.fullscreenEnabled && (
            <button
              title="Plein écran"
              onClick={() => {
                void (
                  document.fullscreenElement
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                ).catch(() => warn("Plein écran indisponible"));
              }}
            >
              <Maximize />
            </button>
          )}
          <button title="Orientation" onClick={() => rotate(!portrait)}>
            <RotateCw />
            {portrait ? "Portrait" : "Paysage"}
          </button>
          <button className="active" onClick={() => toggle(!edit)}>
            {edit ? (
              <>
                <Play />
                Tester
              </>
            ) : (
              <>
                <SquarePen />
                Modifier
              </>
            )}
          </button>
        </div>
        <div className="stage">
          <div
            className={"frame " + (portrait ? "portrait" : "")}
            onDrop={(e) => {
              const k = e.dataTransfer.getData("kind") as Kind;
              if (Object.hasOwn(registry, k)) add(make(k));
            }}
          >
            <Board
              page={page}
              s={{ ...s, deck: d }}
              edit={edit}
              selected={p?.id}
              profileOverride={prof}
              group={group}
              pick={select}
              move={position}
              go={go}
            />
          </div>
        </div>
        <div className="hint">
          {edit
            ? group.length > 1
              ? group.length + " widgets sélectionnés · Ctrl+D pour dupliquer"
              : "Ctrl + clic pour sélectionner · Ctrl+D pour dupliquer"
            : "Test en direct sur ce PC"}
        </div>
      </main>
      <Panel right>
        <h3>
          Inspecteur <Settings2 />
        </h3>
        {p && edit ? (
          <>
            <select
              className="layers"
              aria-label="Widget à modifier"
              value={p.id}
              onChange={(e) => select(e.target.value)}
            >
              {pads.map((x, i) => (
                <option value={x.id} key={x.id}>
                  {i + 1} · {x.name || registry[x.kind][0]}
                </option>
              ))}
            </select>
            <details open>
              <summary>Nom et dimensions</summary>
              <label>
                Libellé
                <input
                  maxLength={70}
                  value={p.name}
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </label>
              {(p.kind === "apps" || p.kind === "obsMixer") && (
                <label>
                  Sens du mixeur
                  <select
                    value={p.vertical ? "v" : "h"}
                    onChange={(e) =>
                      patch({ vertical: e.target.value === "v" })
                    }
                  >
                    <option value="h">Horizontal</option>
                    <option value="v">Vertical</option>
                  </select>
                </label>
              )}
              <div className="row">
                {(["width", "height"] as const).map((k) => (
                  <label key={k}>
                    {k === "width" ? "Colonnes" : "Lignes"}
                    <select
                      value={p[k]}
                      onChange={(e) => patch({ [k]: +e.target.value, cell: 0 })}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8]
                        .slice(0, k === "width" ? cols : rows)
                        .map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                    </select>
                  </label>
                ))}
              </div>
            </details>
            {[
              "chart",
              "notifications",
              "launcher",
              "weather",
              "youtube",
              "twitch",
              "web",
              "performance",
              "window",
              "apps",
              "sound",
              "action",
              "nav",
            ].includes(p.kind) && (
              <details key={p.kind} open>
                <summary>Fonctionnement</summary>
                <ToolSettings key={"tool" + p.id} p={p} s={s} patch={patch} />
                <ExtraSettings key={p.id} p={p} patch={patch} s={s} />
                {p.kind === "sound" && (
                  <>
                    <label>
                      Fichier
                      <select
                        value={p.sound}
                        onChange={(e) => patch({ sound: e.target.value })}
                      >
                        <option value="">Choisir…</option>
                        {s.clips.map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Lecture
                      <select
                        value={p.mode}
                        onChange={(e) => patch({ mode: e.target.value })}
                      >
                        {["once", "hold", "loop", "toggle"].map((m, i) => (
                          <option key={m} value={m}>
                            {
                              ["Simple", "Maintien", "Boucle", "Interrupteur"][
                                i
                              ]
                            }
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Volume · {p.gain}%
                      <input
                        type="range"
                        value={p.gain}
                        onChange={(e) => patch({ gain: +e.target.value })}
                      />
                    </label>
                  </>
                )}
                {p.kind === "action" && (
                  <label>
                    Commande
                    <select
                      value={p.action}
                      onChange={(e) => patch({ action: e.target.value })}
                    >
                      {["play", "prev", "next", "mute", "mic", "stop"].map(
                        (x) => (
                          <option key={x}>{x}</option>
                        ),
                      )}
                    </select>
                  </label>
                )}
                {p.kind === "nav" && (
                  <label>
                    Page
                    <select
                      value={p.target}
                      onChange={(e) => patch({ target: +e.target.value })}
                    >
                      {pages.map((x, i) => (
                        <option key={i} value={i}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </details>
            )}
            <details>
              <summary>Style et animation</summary>
              <h3>Accent</h3>
              <div className="colors">
                {colors.map((color) => (
                  <button
                    key={color}
                    title={color}
                    style={{
                      background: color,
                      outline: p.color === color ? "2px solid white" : "",
                    }}
                    onClick={() => patch({ color })}
                  />
                ))}
                <input
                  type="color"
                  value={p.color}
                  onChange={(e) => patch({ color: e.target.value })}
                />
              </div>

              <StripOptions p={p} s={s} patch={patch} />
              <Styles paint={p.paint} update={(paint) => patch({ paint })} />
              <Design paint={p.paint} update={(paint) => patch({ paint })} />
            </details>
            {[
              "action",
              "sound",
              "stop",
              "mic",
              "mute",
              "nav",
              "launcher",
            ].includes(p.kind) && (
              <details>
                <summary>Icône</summary>
                <CustomIcon p={p} patch={patch} />
                <div className="icons">
                  {Object.entries(icons).map(([k, I]) => (
                    <button
                      title={k}
                      key={k}
                      className={p.icon === k ? "active" : ""}
                      onClick={() =>
                        patch({ icon: k as Pad["icon"], customIcon: null })
                      }
                    >
                      <I />
                    </button>
                  ))}
                </div>
              </details>
            )}
            <details>
              <summary>Placement et actions</summary>
              <div
                className="slotPicker"
                style={{ gridTemplateColumns: "repeat(" + cols + ",1fr)" }}
                role="group"
                aria-label="Grille de placement"
              >
                {Array.from({ length: cols * rows }, (_, i) => {
                  const start = (p.cell || 0) - 1;
                  const disabled =
                    (i % cols) + p.width > cols ||
                    Math.floor(i / cols) + p.height > rows;
                  const inside =
                    start >= 0 &&
                    i % cols >= start % cols &&
                    i % cols < (start % cols) + p.width &&
                    Math.floor(i / cols) >= Math.floor(start / cols) &&
                    Math.floor(i / cols) < Math.floor(start / cols) + p.height;
                  return (
                    <button
                      key={i}
                      title={`Colonne ${1 + (i % cols)}, ligne ${1 + Math.floor(i / cols)}`}
                      disabled={disabled}
                      aria-pressed={i === start}
                      className={inside ? "filled" : ""}
                      onClick={() => position(pads.indexOf(p), i + 1)}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
              <label>
                Case de départ
                <select
                  aria-label="Case de départ"
                  value={p.cell || 0}
                  onChange={(e) => position(pads.indexOf(p), +e.target.value)}
                >
                  <option value={0}>Automatique</option>
                  {Array.from({ length: cols * rows }, (_, i) => i)
                    .filter(
                      (i) =>
                        (i % cols) + p.width <= cols &&
                        Math.floor(i / cols) + p.height <= rows,
                    )
                    .map((i) => (
                      <option key={i} value={i + 1}>
                        Colonne {1 + (i % cols)} · Ligne{" "}
                        {1 + Math.floor(i / cols)}
                      </option>
                    ))}
                </select>
              </label>
              <div className="row">
                {["Reculer", "Avancer"].map((name, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      pick(p.id);
                      change((_, list) => {
                        shift(
                          list,
                          pads.indexOf(p),
                          pads.indexOf(p) + (i ? 1 : -1),
                        );
                      });
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <h3>Widget</h3>
              <div className="row">
                <button onClick={() => paste(selectedPads())}>
                  <Copy />
                  Dupliquer
                </button>
                <button title="Retirer le widget" onClick={removeSelection}>
                  <Trash2 />
                </button>
              </div>
            </details>
          </>
        ) : (
          <p>
            {edit
              ? "Ajoutez un widget depuis la bibliothèque."
              : "Les commandes pilotent le PC."}
          </p>
        )}
      </Panel>
      <footer>
        <span className="led" />
        {saved}
        <div className="push" />
        <Smartphone />
        {s.devices.filter((x) => x.online).length} en ligne · {pads.length}{" "}
        widgets · v0.8.0
      </footer>
    </div>
  );
}
