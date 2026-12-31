import { background } from "./background";
import { Tile } from "./Pad";
import type { Sheet, State } from "./model";

type Props = {
  page: Sheet;
  s: State;
  edit?: boolean;
  selected?: string;
  pick?: (id: string) => void;
  move?: (i: number, j: number) => void;
  go: (i: number) => void;
};
export function Board({ page, s, edit, selected, pick, move, go }: Props) {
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
        ["--shade" as string]: (paint.shade ?? 45) / 100,
      }}
    >
      {page.pads.map((p, j) => (
        <div
          key={p.id}
          data-id={p.id}
          data-kind={p.kind}
          data-hold={p.mode === "hold"}
          className={"slot " + (edit && p.id === selected ? "chosen" : "")}
          style={{ ["--w" as string]: p.width, gridRow: "span " + p.height }}
          draggable={!!edit}
          onClick={() => edit && pick?.(p.id)}
          onDragStart={(e) => {
            if (edit) e.dataTransfer.setData("pad", p.id);
          }}
          onDragOver={(e) => {
            if (edit) e.preventDefault();
          }}
          onDrop={(e) => {
            if (!edit) return;
            const i = page.pads.findIndex(
              (x) => x.id === e.dataTransfer.getData("pad"),
            );
            if (i >= 0 && i !== j) {
              move?.(i, j);
              pick?.(page.pads[i].id);
            }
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
      {!page.pads.length && <p>Déposez un widget ou un fichier audio</p>}
    </div>
  );
}
