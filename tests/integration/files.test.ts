import assert from "node:assert/strict";
import { test } from "node:test";
import type { FileFacts, Network, Node } from "tisty-api";
import { eventually } from "../../sdk/simulated.mjs";
import { DOT, opened, settled } from "../brain.ts";
import { factsIn, filesTold, picturesIn } from "../files.ts";

const AT = "2020-11-18T12:00:00Z";
const HELD: Readonly<Record<string, FileFacts>> = {
  "attachments/map-1a2b3c4d.png": { bytes: 24_000, changedAt: AT },
  "attachments/HILL-0714d2ee.HEIC": { bytes: 3_145_728, changedAt: AT },
  "attachments/plan.v2-5e6f7a8b.pdf": { bytes: 999_950, changedAt: AT },
  "attachments/costs-9c0d1e2f.xlsx": { bytes: 999, changedAt: AT },
  "attachments/words-3a4b5c6d.md": { bytes: 0, changedAt: AT },
  "attachments/thing-7e8f9a0b.xyz": { bytes: 1000, changedAt: AT },
  "attachments/bare": { bytes: 12, changedAt: AT },
  "attachments/afar-1c2d3e4f.jpg": { bytes: 2_500_000_000, changedAt: null },
};
const IDS = Object.keys(HELD);
const nameOf = (id: string) => id.split("/")[1];

const networkOf = (ids: readonly string[]): Network => ({
  nodes: [
    { id: "notes.md", kind: "doc", title: "Notes", group: null, state: "open", day: null },
    ...ids.map((id): Node => ({
      id,
      kind: "file",
      title: nameOf(id),
      group: null,
      state: null,
      day: null,
    })),
  ],
  edges: ids.map((_, at) => [0, at + 1, 4] as const),
  near: null,
  leftOut: null,
  guessed: [],
  groups: [],
});
const FILES = networkOf(IDS);

// Nothing here is about how it moves, and drawn with no graphics card that takes most of the time.
const STILL = { "tisty.brainstySpin": "off", "tisty.brainstyTravellers": "off" };

const told = (id: string) => HELD[id] ?? ("missing" as const);

const DAYS = {
  en: "ModifiedWed, Nov 18, 2020",
  es: "Modificadomié, 18 nov 2020",
  fr: "Modifiémer. 18 nov. 2020",
};
const TOLD: Record<keyof typeof DAYS, Readonly<Record<number, readonly string[]>>> = {
  en: [
    ["TypeImage · PNG", "Size24.0 kB"],
    ["TypeImage · HEIC", "Size3.1 MB"],
    ["TypePDF", "Size1.0 MB"],
    ["TypeSpreadsheet · XLSX", "Size999 B"],
    ["TypeMarkdown · MD", "Size0 B"],
    ["TypeFile · XYZ", "Size1.0 kB"],
    ["TypeFile", "Size12 B"],
    ["TypeImage · JPG", "Size2.5 GB"],
  ],
  es: {
    0: ["TipoImagen · PNG", "Tamaño24.0 kB"],
    5: ["TipoArchivo · XYZ", "Tamaño1.0 kB"],
    7: ["TipoImagen · JPG", "Tamaño2.5 GB"],
  },
  fr: {
    0: ["TypeImage · PNG", "Taille24.0 kB"],
    5: ["TypeFichier · XYZ", "Taille1.0 kB"],
    7: ["TypeImage · JPG", "Taille2.5 GB"],
  },
};

// Every kind in one language, and in the others one that shows, one of no known kind and one that is not here.
const ALL = IDS.map((_, at) => at);
for (const [language, some] of [
  ["en", ALL],
  ["es", [0, 5, 7]],
  ["fr", [0, 5, 7]],
] as const)
  test(`each file is told by its kind, its size and the day it changed, if known, in ${language}`, async (t) => {
    const view = await opened(t, {
      language,
      left: STILL,
      answers: { "links.getNetwork": FILES, ...filesTold({ facts: told, picture: () => DOT }) },
    });
    for (const at of some) {
      const id = IDS[at];
      await view.find(nameOf(id));
      await view.card.locator("dl").waitFor();
      const day = HELD[id].changedAt === null ? [] : [DAYS[language]];
      assert.deepEqual(await view.card.locator("dl > div").allTextContents(), [
        ...TOLD[language][at],
        ...day,
      ]);
    }
  });

const PICTURES = IDS.filter((id) => /png|HEIC|jpg/.test(id));
const AFAR = IDS[7];

test("only the files that show one are asked for a picture, by the id the network gives", async (t) => {
  const view = await opened(t, {
    left: STILL,
    answers: { "links.getNetwork": FILES, ...filesTold({ facts: told, picture: () => DOT }) },
  });
  for (const id of IDS) {
    await view.find(nameOf(id));
    await view.card.locator("dl").waitFor();
    const drawn = view.card.locator(PICTURES.includes(id) ? "img.picture" : ".picture svg");
    await drawn.waitFor();
    if (PICTURES.includes(id)) assert.equal(await drawn.getAttribute("src"), DOT);
  }
  assert.deepEqual(factsIn(view.mine.calls), IDS);
  assert.deepEqual([...new Set(picturesIn(view.mine.calls))].sort(), [...PICTURES].sort());
});

test("one that is not here yet keeps its glyph, and shows its picture once it is picked again", async (t) => {
  let isHere = false;
  const view = await opened(t, {
    left: STILL,
    answers: {
      "links.getNetwork": FILES,
      ...filesTold({ facts: told, picture: () => (isHere ? DOT : null) }),
    },
  });
  await view.find(nameOf(AFAR));
  await view.card.locator(".picture svg").waitFor();
  assert.equal(await view.card.getByRole("alert").count(), 0);
  await view.find("Notes");
  isHere = true;
  await view.find(nameOf(AFAR));
  await view.card.locator("img.picture").waitFor();
});

test("the picture of the node just picked never waits for the thumbnails", async (t) => {
  // Enough of them for others to be in sight beside the one that is picked.
  const many = Array.from({ length: 200 }, (_, at) => `attachments/photo-${at + 100}.png`);
  const [first, second] = [many[0], many[150]];
  let picked = first;
  const never = new Promise<string>(() => {});
  const view = await opened(t, {
    left: STILL,
    answers: {
      "links.getNetwork": networkOf(many),
      ...filesTold({
        facts: () => ({ bytes: 1, changedAt: AT }),
        picture: (id) => (id === picked ? DOT : never),
      }),
    },
  });
  await settled(view);
  await view.find(nameOf(first));
  await view.card.locator("img.picture").waitFor();
  await eventually(
    () => picturesIn(view.mine.calls).some((id) => id !== first),
    "a thumbnail is on its way",
  );
  picked = second;
  await view.find(nameOf(second));
  await view.card.locator("img.picture").waitFor();
});
