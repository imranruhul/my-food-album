"use client";
import { useMemo } from "react";
import { drawFlag, hasFlag } from "@/lib/plate/flags";
import type { Node, Scene } from "@/lib/plate/scene";
import { PlateSvg } from "./PlateSvg";

/** A small country flag, drawn exactly as it is on the plate pictures. Decorative: the name is always next to it. */
export function Flag({ code, className = "w-8" }: { code: string; className?: string }) {
  const scene = useMemo<Scene | null>(() => {
    if (!hasFlag(code)) return null;
    const nodes: Node[] = [];
    drawFlag(code, 1, 1, 32, 20, nodes);
    return { w: 35, h: 23, bg: "none", nodes, shown: [], more: 0, alt: "" };
  }, [code]);
  if (!scene) return null;
  return <PlateSvg scene={scene} label="" className={`inline-block shrink-0 align-middle ${className}`} />;
}
