import { Awake } from "./Visibility";
import { useState } from "react";
import { Touch } from "./Touch";
import { Wallpaper } from "./Video";
import { background, isVideo } from "./background";
import { Tile } from "./Pad";
import type { Sheet, State } from "./model";

type Props = {
  page: Sheet;
  awake?: boolean;
  evict?: boolean;
  profileOverride?: { columns?: number; rows?: number };
  s: State;
  edit?: boolean;
  selected?: string;
  group?: string[];
  pick?: (id: string, multi?: boolean) => void;
  move?: (i: number, cell: number) => void;
  go: (i: number) => void;
};
export function Board({
  page,
  awake = true,
  evict = false,
  profileOverride,
  s,
  edit,
  selected,
  group,
  pick,
  move,
  go,
}: Props) {
  const [hover, guide] = useState(-1);
  const [drag, dragging] = useState(-1);
  const profile = profileOverride ?? s.deck?.profiles[s.deck.active];
  const cols = profile?.columns ?? 5,
    rows = profile?.rows ?? 4;
  const item = page.pads[drag];
  const theme = s.deck?.style;
  const paint = page.paint ?? { image: "aurora", background: "#172035" };
  return (
    <Awake.Provider value={awake}>
      <div
        data-page={page.name}
        data-motion-off={s.animations === false}
        className={
          "grid board " +
          (s.largePortrait ? "largePortrait " : "") +
          (paint.image === "aurora" ? "aurora " : "") +
          (edit ? "editing" : "")
        }
        style={{
          ...background(evict ? undefined : paint),
          gap: theme?.gap,
          ["--power" as string]: (theme?.wave ?? 45) / 100,
          ["--radius-wave" as string]: -(theme?.diameter ?? 230) / 2 + "px",
          ["--cols" as string]: cols,
          ["--rows" as string]: rows,
          ["--widget-opacity" as string]:
            (page.paint?.widgetOpacity ?? 100) / 100,
          ["--shade" as string]: (paint.shade ?? 45) / 100,
        }}
      >
        {!evict && isVideo(paint.image) && (
          <Wallpaper
            awake={awake}
            key={paint.image}
            src={"/art/" + paint.image}
            edit={edit}
          />
        )}
        {awake && s.role === "remote" && (
          <Touch motion={s.animations !== false} />
        )}{" "}
        {page.pads.map((p, j) => (
          <div
            key={p.id}
            data-id={p.id}
            data-kind={p.kind}
            data-hold={p.mode === "hold"}
            className={
              "slot " +
              (edit && (p.id === selected || group?.includes(p.id))
                ? "chosen"
                : "")
            }
            style={{
              ["--w" as string]: p.width,
              padding: p.inset ?? 0,
              gridRowEnd: "span " + p.height,
              ["--row" as string]: p.cell ? Math.ceil(p.cell / cols) : "auto",
              ["--col" as string]: p.cell ? ((p.cell - 1) % cols) + 1 : "auto",
            }}
            draggable={!!edit}
            onClick={(e) => edit && pick?.(p.id, e.ctrlKey || e.shiftKey)}
            onDragStart={(e) => {
              if (edit) {
                e.dataTransfer.setData("pad", p.id);
                dragging(j);
              }
            }}
            onDragEnd={() => {
              guide(-1);
              dragging(-1);
            }}
          >
            <Tile
              p={p}
              s={s}
              edit={!!edit}
              selected={!!edit && selected === p.id}
              go={go}
            />
          </div>
        ))}
        {item && (
          <div className="dropGrid">
            {Array.from({ length: rows * cols }, (_, i) => {
              const x = Math.min(i % cols, cols - item.width),
                y = Math.min(Math.floor(i / cols), rows - item.height);
              return (
                <div
                  key={i}
                  onDragEnter={() => guide(x + cols * y)}
                  className={
                    hover >= 0 &&
                    i % cols >= hover % cols &&
                    i % cols < (hover % cols) + item.width &&
                    Math.floor(i / cols) >= Math.floor(hover / cols) &&
                    Math.floor(i / cols) <
                      Math.floor(hover / cols) + item.height
                      ? "footprint"
                      : hover >= 0 &&
                          (i % cols === hover % cols ||
                            Math.floor(i / cols) === Math.floor(hover / cols))
                        ? "axis"
                        : ""
                  }
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    move?.(drag, 1 + x + cols * y);
                    pick?.(item.id);
                    guide(-1);
                    dragging(-1);
                  }}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>
        )}
        {!page.pads.length && <p>Déposez un widget ou un fichier audio</p>}
      </div>
    </Awake.Provider>
  );
}
