import type { CSSProperties } from "react";
import type { Paint } from "./model";
export const isVideo = (id?: string) => !!id && /\.(mp4|webm)$/.test(id);
export function background(p?: Paint): CSSProperties {
  if (p?.image === "aurora" || isVideo(p?.image)) return { backgroundColor: p?.background || "#131519" };
  const tint = "rgba(0,0,0," + (p?.shade ?? 45) / 100 + ")";
  return {
    background: p?.image
      ? "linear-gradient(" +
        tint +
        "," +
        tint +
        '),url("/art/' +
        p.image +
        '") center/cover no-repeat ' +
        (p.background || "#131519")
      : p?.background || undefined,
  };
}
