"use client";

import type { ComponentType } from "react";
import { VIZ as G1 } from "./g1-arrays";
import { VIZ as G1S } from "./g1-search";
import { VIZ as G1W } from "./g1-window";
import { VIZ as G2 } from "./g2-linear";
import { VIZ as G3G } from "./g3-graphs";
import { VIZ as G3T } from "./g3-trees";
import { VIZ as G4D } from "./g4-dp";
import { VIZ as G4S } from "./g4-search";
import { VIZ as G5 } from "./g5-deep";

export const VISUALS: Record<string, ComponentType> = { ...G1, ...G1W, ...G1S, ...G2, ...G3T, ...G3G, ...G4S, ...G4D, ...G5 };

export function LcVisuals({ ids }: { ids?: string[] }) {
  if (!ids?.length) return null;
  return (
    <>
      {ids.map((id) => {
        const V = VISUALS[id];
        return V ? <V key={id} /> : <div key={id} className="small muted">Missing visual: {id}</div>;
      })}
    </>
  );
}
