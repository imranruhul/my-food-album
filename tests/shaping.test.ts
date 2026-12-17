// Server-drawn text (Facebook link previews) must shape Bangla correctly even when
// the line starts with a name typed in English letters, e.g. "Imran-এর খাবারের অ্যালবাম".
import { describe, expect, it } from "vitest";
import { scriptRuns, textToPaths } from "@/server/render";

type TextNode = Parameters<typeof textToPaths>[0];
const node = (t: string, font: "display" | undefined = "display") =>
  ({ k: "text", t, x: 0, y: 0, size: 40, anchor: "start", fill: "#000", font, weight: 700 }) as unknown as TextNode;
const glyphs = (svg: string) => [...svg.matchAll(/ d="([^"]*)"/g)].map((m) => m[1]);

describe("mixed Bangla and English text", () => {
  it("splits a line into script runs, keeping spaces and punctuation with their run", () => {
    expect(scriptRuns("Imran-এর খাবারের অ্যালবাম")).toEqual(["Imran-", "এর খাবারের অ্যালবাম"]);
    expect(scriptRuns("রিমাImran")).toEqual(["রিমা", "Imran"]);
    expect(scriptRuns("আমার খাবারের অ্যালবাম")).toEqual(["আমার খাবারের অ্যালবাম"]);
    expect(scriptRuns("৩/৬৬ · ৪.৫%")).toEqual(["৩/৬৬ · ৪.৫%"]);
    expect(scriptRuns("")).toEqual([]);
  });

  for (const font of ["display", undefined] as const) {
    it(`shapes the Bangla after an English name the same as Bangla on its own (${font ?? "sans"})`, () => {
      const bangla = glyphs(textToPaths(node("এর খাবারের অ্যালবাম", font)));
      const mixed = glyphs(textToPaths(node("Imran-এর খাবারের অ্যালবাম", font)));
      expect(bangla.length).toBeGreaterThan(0);
      expect(mixed.slice(-bangla.length)).toEqual(bangla);
    });
  }
});
