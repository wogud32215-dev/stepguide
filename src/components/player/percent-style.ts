import type { CSSProperties } from "react";

import type { RectPercent } from "@/types/tutorial";

export function percentStyle(rect: RectPercent): CSSProperties {
  return {
    left: `${rect.x}%`,
    top: `${rect.y}%`,
    width: `${rect.width}%`,
    height: `${rect.height}%`,
  };
}