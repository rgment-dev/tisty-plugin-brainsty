import type { FileFacts } from "tisty-api";
import { describe, expect, it, vi } from "vitest";
import { usersOf } from "../src/core/ties.ts";
import { cardPanel } from "../src/ui/card.ts";
import { fileGlyphOf, fileKindOf } from "../src/ui/file-card.ts";
import type { Hands } from "../src/ui/hands.ts";
import { act } from "./act.ts";
import { neuronOf } from "./shapes.ts";

const nodes = [
  { id: "zeta.md", kind: "doc" as const, title: "Zeta" },
  { id: "01A", kind: "task" as const, title: "alpha" },
  { id: "attachments/map-1a2b3c4d.png", kind: "file" as const, title: "map-1a2b3c4d.png" },
  { id: "hidden.md", kind: "doc" as const, title: "Hidden by a filter" },
  { id: "#home", kind: "tag" as const, title: "home" },
].map(neuronOf);
const edges: [number, number, number][] = [
  [0, 2, 4],
  [1, 2, 4],
  [3, 2, 4],
  [0, 4, 3],
  [0, 1, 0],
];

describe("a file's card", () => {
  it("names who uses the file, by title, leaving out what the filters hide", () => {
    const shown = [false, false, false, true, false];

    expect(usersOf({ nodes, edges }, 2, shown).map((one) => one.title)).toEqual(["alpha", "Zeta"]);
    expect(usersOf({ nodes, edges }, 4, shown)).toEqual([]);
  });

  it("draws the glyph of the kind of file it is, and a clip for one it does not know", () => {
    expect(
      ["a.png", "b.mp4", "c.mp3", "d.zip", "e.xlsx", "f.json", "g.pptx", "h.pdf", "i.xyz", "j"].map(
        (one) => fileGlyphOf(`attachments/${one}`),
      ),
    ).toEqual([
      "file-image",
      "file-video",
      "file-audio",
      "file-archive",
      "sheet",
      "table",
      "book",
      "page",
      "clip",
      "clip",
    ]);
  });

  it("says the kind in words and by its ending, or just that it is a file", () => {
    expect(fileKindOf("attachments/report-1a2b3c4d.pdf")).toBe("PDF");
    expect(fileKindOf("attachments/hill-0714d2ee.jpg")).toBe("Image · JPG");
    expect(fileKindOf("attachments/thing.xyz")).toBe("File · XYZ");
    expect(fileKindOf("attachments/bare")).toBe("File");
  });
});

const facts = { bytes: 2400, changedAt: "2026-11-18T15:00:00Z" } as FileFacts;

const later = <T>() => {
  let come: (value: T) => void = () => {};
  const coming = new Promise<T>((done) => {
    come = done;
  });
  return { coming, come };
};

const none = () => undefined;

const panelOf = (hands: Pick<Hands, "fileOf" | "pictureNow">) => {
  const panel = cardPanel({ ...hands, why: () => "no" } as unknown as Hands, {
    pick: none,
    close: none,
  });
  const into = document.createElement("div");
  const picked = new Map<string, ReturnType<typeof neuronOf>>();
  const pick = (id: string) =>
    act(async () => {
      const neuron = picked.get(id) ?? neuronOf({ id, kind: "file", title: id });
      picked.set(id, neuron);
      const rest = { ties: 0, tied: [], zone: undefined, alike: [], users: [], nodeOf: none };
      into.replaceChildren(panel.draw({ neuron, ...rest }));
    });
  const image = () => into.querySelector("img")?.getAttribute("src");
  return { into, pick, image };
};

describe("the picture on a file's card", () => {
  it("is asked for before Tisty tells of the file", async () => {
    const file = later<FileFacts | null>();
    const pictureNow = vi.fn(async () => "data:image/png;base64,a");
    const card = panelOf({ fileOf: () => file.coming, pictureNow });

    await card.pick("a.png");

    expect(pictureNow.mock.calls).toEqual([["a.png"]]);
    expect(card.image()).toBeUndefined();
    await act(async () => file.come(facts));
    expect(card.image()).toBe("data:image/png;base64,a");
  });

  it("is not drawn when it arrives after another node was picked", async () => {
    const coming = new Map([
      ["a.png", later<string>()],
      ["b.png", later<string>()],
    ]);
    const card = panelOf({
      fileOf: async () => facts,
      pictureNow: (id) => coming.get(id)?.coming ?? Promise.reject(new Error(id)),
    });
    await card.pick("a.png");
    await card.pick("b.png");

    await act(async () => coming.get("a.png")?.come("data:image/png;base64,a"));

    expect(card.image()).toBeUndefined();
    await act(async () => coming.get("b.png")?.come("data:image/png;base64,b"));
    expect(card.image()).toBe("data:image/png;base64,b");
  });

  it("is not asked for a file of a kind with none", async () => {
    const pictureNow = vi.fn(async () => "data:image/png;base64,a");
    const card = panelOf({ fileOf: async () => facts, pictureNow });

    await card.pick("a.pdf");

    expect(card.into.querySelector("dl")).not.toBeNull();
    expect(pictureNow).not.toHaveBeenCalled();
  });

  it("is not drawn, nor any trouble told, for a file Tisty tells nothing about", async () => {
    for (const pictureNow of [
      async () => "data:image/png;base64,a",
      () => Promise.reject(new Error("no picture")),
    ]) {
      const card = panelOf({ fileOf: async () => null, pictureNow });

      await card.pick("a.png");

      expect(card.into.querySelector('img, dl, [role="alert"]')).toBeNull();
    }
  });
});
