"use client";
import { useEffect, useRef, useState } from "react";
import { canvasToBlob, sceneToCanvas, supportedFormats, type ExportFormat } from "@/lib/plate/canvas";
import { buildCard, SIZES, type CardInput, type SizeId } from "@/lib/plate/scene";
import { useLang } from "./Lang";
import { btnPrimary, btnSecondary } from "./Shell";

const SIZE_IDS: SizeId[] = ["square", "portrait", "story", "og"];

/** Preview first, then download. Everything happens in the browser; nothing is uploaded. */
export function ExportPanel({ card }: { card: Omit<CardInput, "size"> }) {
  const { t } = useLang();
  const [size, setSize] = useState<SizeId>("square");
  const [format, setFormat] = useState<ExportFormat>("png");
  const [formats, setFormats] = useState<ExportFormat[]>(["png"]);
  const [state, setState] = useState<{ status: "working" } | { status: "ready"; url: string; bytes: number } | { status: "error" }>({ status: "working" });
  const [attempt, setAttempt] = useState(0);
  const urlRef = useRef<string | null>(null);

  useEffect(() => setFormats(supportedFormats()), []);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "working" });
    (async () => {
      try {
        // test hook: /result/...?failExport=1 shows the failure screen
        if (attempt === 0 && new URLSearchParams(window.location.search).has("failExport")) throw new Error("forced failure");
        const canvas = await sceneToCanvas(buildCard({ ...card, size }));
        const blob = await canvasToBlob(canvas, format);
        canvas.width = canvas.height = 0; // free memory on low-end phones
        if (cancelled) return;
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = URL.createObjectURL(blob);
        setState({ status: "ready", url: urlRef.current, bytes: blob.size });
      } catch {
        if (!cancelled) setState({ status: "error" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [card, size, format, attempt]);
  useEffect(() => () => void (urlRef.current && URL.revokeObjectURL(urlRef.current)), []);

  const sizeLabel: Record<SizeId, string> = { square: t.sizeSquare, portrait: t.sizePortrait, story: t.sizeStory, og: t.sizeOg };
  const fileName = `amar-khabarer-plate-${card.plate.key}-${size}.${format === "jpeg" ? "jpg" : format}`;
  const chip = (on: boolean) => `min-h-11 rounded-full border-2 px-4 text-sm font-bold ${on ? "border-green bg-green text-cream" : "border-green/25 bg-white text-green"}`;

  return (
    <div>
      <fieldset>
        <legend className="text-sm font-bold">{t.size}</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {SIZE_IDS.map((s) => (
            <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={chip(size === s)}>
              {sizeLabel[s]} <span className="font-normal opacity-80" lang="en">{SIZES[s].w}×{SIZES[s].h}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-3">
        <legend className="text-sm font-bold">{t.format}</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {formats.map((f) => (
            <button key={f} type="button" aria-pressed={format === f} onClick={() => setFormat(f)} className={chip(format === f)} lang="en">
              {f === "jpeg" ? "JPEG" : f.toUpperCase()}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="mt-3 text-sm font-bold">{t.preview}</p>
      <div className="mt-1 grid min-h-56 place-items-center rounded-2xl bg-green/10 p-3" aria-live="polite">
        {state.status === "working" ? <p className="font-bold">{t.preparing}</p> : null}
        {state.status === "ready" ? (
          <img src={state.url} alt={t.preview} className="max-h-[52dvh] w-auto max-w-full rounded-lg shadow-lg" />
        ) : null}
        {state.status === "error" ? (
          <div role="alert" className="max-w-sm text-center">
            <p className="font-display text-xl font-bold text-terracotta-deep">{t.exportFailTitle}</p>
            <p className="mt-2 text-green/90">{t.exportFailBody}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button type="button" className={btnPrimary} onClick={() => setAttempt((a) => a + 1)}>
                {t.retry}
              </button>
              {format !== "jpeg" && formats.includes("jpeg") ? (
                <button
                  type="button"
                  className={btnSecondary}
                  onClick={() => {
                    setFormat("jpeg");
                    setSize("square");
                    setAttempt((a) => a + 1);
                  }}
                >
                  JPEG · {t.sizeSquare}
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {state.status === "ready" ? (
        <a href={state.url} download={fileName} className={`${btnPrimary} mt-3 w-full`}>
          {t.downloadNow} <span className="font-normal opacity-90" lang="en">({Math.max(1, Math.round(state.bytes / 1024))} KB)</span>
        </a>
      ) : null}
      <p className="mt-3 text-sm text-green/85">{t.photoPostTip}</p>
    </div>
  );
}
