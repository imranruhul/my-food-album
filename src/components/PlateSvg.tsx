"use client";
import { memo, useMemo } from "react";
import type { Scene } from "@/lib/plate/scene";
import { browserImage, sceneToSvg } from "@/lib/plate/svg";

/** Draws a scene in the page. The exact same scene is used for downloads and server previews. */
export const PlateSvg = memo(function PlateSvg({ scene, className = "", label }: { scene: Scene; className?: string; label?: string }) {
  const html = useMemo(() => sceneToSvg(scene, { image: browserImage, title: label }), [scene, label]);
  return <div className={`plate-svg ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
});
