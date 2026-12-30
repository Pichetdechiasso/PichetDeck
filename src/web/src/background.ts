import type { CSSProperties } from "react";
import type { Paint } from "./model";
export function background(p?: Paint): CSSProperties {
  if (p?.image === "aurora") return { backgroundColor: p.background };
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
