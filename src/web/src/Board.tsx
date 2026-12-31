import { useState } from "react";
import { Touch } from "./Touch";
import { warn } from "./model";
import { background, isVideo } from "./background";
import { Tile } from "./Pad";
import type { Sheet, State } from "./model";

type Props = {
  page: Sheet;
  s: State;
  edit?: boolean;
  selected?: string;
  pick?: (id: string) => void;
  move?: (i: number, cell: number) => void;
  go: (i: number) => void;
};
export function Board({ page, s, edit, selected, pick, move, go }: Props) {
  const [drag, dragging] = useState(-1);
  const item = page.pads[drag];
  const paint = page.paint ?? { image: "aurora", background: "#172035" };
  return (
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
        ...background(paint),
        ["--widget-opacity" as string]: (page.paint?.widgetOpacity ?? 100) / 100,
        ["--shade" as string]: (paint.shade ?? 45) / 100,
      }}
    >
      {isVideo(paint.image) && (
        <video
          key={paint.image}
          className="pageVideo"
          src={"/art/" + paint.image}
          aria-hidden="true"
          muted
          playsInline
          autoPlay
          loop
          disablePictureInPicture
          onError={() => edit && warn("Vidéo incompatible · Essayez un MP4 H.264")}
        />
      )}
      {s.role === "remote" && <Touch motion={s.animations !== false} />}{" "}
      {page.pads.map((p, j) => (
        <div
          key={p.id}
          data-id={p.id}
          data-kind={p.kind}
          data-hold={p.mode === "hold"}
          className={"slot " + (edit && p.id === selected ? "chosen" : "")}
          style={{
            ["--w" as string]: p.width,
            gridRowEnd: "span " + p.height,
            ["--row" as string]: p.cell ? Math.ceil(p.cell / 5) : "auto",
            ["--col" as string]: p.cell ? ((p.cell - 1) % 5) + 1 : "auto",
          }}
          draggable={!!edit}
          onClick={() => edit && pick?.(p.id)}
          onDragStart={(e) => {
            if (edit) {
              e.dataTransfer.setData("pad", p.id);
              dragging(j);
            }
          }}
          onDragEnd={() => dragging(-1)}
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
          {Array.from({ length: 20 }, (_, i) => {
            const x = Math.min(i % 5, 5 - item.width),
              y = Math.min(Math.floor(i / 5), 4 - item.height);
            return (
              <div
                key={i}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  move?.(drag, 1 + x + 5 * y);
                  pick?.(item.id);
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
  );
}
