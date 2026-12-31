import type { TestContext } from "node:test";
import type { Frame } from "playwright-core";
import type { FileFacts, LinkCard, Network, Node } from "tisty-api";
import { type Answers, type Mine, tisty } from "../sdk/simulated.mjs";
import { en } from "../src/words/en.ts";
import { filesTold } from "./files.ts";

const node = (id: string, kind: Node["kind"], title: string, more: Partial<Node> = {}): Node => ({
  id,
  kind,
  title,
  group: null,
  state: kind === "tag" || kind === "file" ? null : "open",
  day: null,
  ...more,
});

export const MAP = "attachments/map-1a2b3c4d.png";

export const TRIP: Network = {
  nodes: [
    node("notes.md", "doc", "Notes", { group: "trip" }),
    node("01A", "task", "Buy bread", { group: "home" }),
    node("#food", "tag", "food"),
    node(MAP, "file", "map-1a2b3c4d.png"),
    node("plans.md", "page", "Plans", { group: "trip", state: "archived" }),
    node("01B", "task", "Buy milk", { group: "home", state: "done" }),
    node("AGENTS.md", "doc", "Rules", { group: "agents" }),
    ...Array.from({ length: 40 }, (_, at) => node(`far-${at}`, "task", `Far ${at}`)),
  ],
  edges: [
    [0, 1, 0],
    [1, 2, 3],
    [0, 3, 4],
    [4, 0, 2],
    [5, 2, 3],
    [6, 0, 1],
    ...Array.from({ length: 40 }, (_, at) => [7 + at, at % 7, at % 5] as const),
  ],
  near: null,
  leftOut: { nodes: 1200, edges: 34 },
  guessed: [
    { from: 1, to: 5, score: 0.9, shared: ["buy", "food"] },
    { from: 4, to: 1, score: 0.6, shared: ["trip"] },
  ],
  groups: [
    { id: "trip", name: "The trip", color: "teal", agents: false, reserved: false },
    { id: "home", name: "Home", color: "orange", agents: false, reserved: false },
    { id: "agents", name: "AGENTS", color: "coral", agents: true, reserved: true },
  ],
};

const near = (id: string, kind: LinkCard["kind"], title: string) => ({
  id,
  kind,
  title,
  state: "open" as const,
});

export const NOTES = {
  id: "notes.md",
  kind: "doc",
  title: "Notes",
  state: "open",
  address: "tisty://doc/notes",
  bytes: 2400,
  words: 380,
  language: "en",
  createdAt: "2026-11-02T15:00:00Z",
  changedAt: "2026-11-18T15:00:00Z",
  pageOf: null,
  tags: ["food"],
  citedBy: [near("01A", "task", "Buy bread")],
  mentionedBy: Array.from({ length: 7 }, (_, at) => near(`gone-${at}`, "doc", `Gone ${at}`)),
} as unknown as LinkCard;

export const BREAD = {
  ...NOTES,
  id: "01A",
  kind: "task",
  title: "Buy bread",
  address: "tisty://task?id=01A",
  standing: "late",
  day: "2026-11-18",
  deadline: "2026-11-20",
  steps: { done: 2, total: 5, saidDone: 1 },
  source: "a letter",
  partOf: near("01Z", "task", "The party"),
  parts: [near("01Y", "task", "The cake")],
  tags: [],
  citedBy: [],
  mentionedBy: [],
} as unknown as LinkCard;

const FACTS: FileFacts = { bytes: 24_000, changedAt: "2026-11-18T15:00:00Z" } as FileFacts;
export const DOT =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

export interface Opened {
  readonly mine: Mine;
  readonly frame: Frame;
  readonly finder: ReturnType<Frame["locator"]>;
  readonly card: ReturnType<Frame["locator"]>;
  readonly graph: ReturnType<Frame["locator"]>;
  /** What the store holds, from what was left in it. */
  readonly kept: ReadonlyMap<string, string>;
  /** Presses a button by the word it says or carries. */
  press(name: string, within?: string): Promise<void>;
  find(name: string): Promise<void>;
}

export async function opened(
  t: TestContext,
  how: {
    without?: string[];
    answers?: Answers;
    left?: Record<string, string>;
    language?: "en" | "es" | "fr";
  } = {},
): Promise<Opened> {
  const left = new Map(Object.entries(how.left ?? {}));
  const mine = await tisty(t, {
    without: how.without ?? [],
    language: how.language ?? "en",
    answers: {
      "links.getNetwork": TRIP,
      "links.getCard": ({ id }) => ({ "notes.md": NOTES, "01A": BREAD })[id] ?? null,
      ...filesTold({ facts: () => FACTS, picture: () => DOT }),
      "store.list": () => ({ items: [...left.keys()], next: null }),
      "store.get": ({ key }) => ({ value: left.get(key) ?? null }),
      "store.set": ({ key, value }) => {
        left.set(key, String(value));
        return null;
      },
      "store.delete": ({ key }) => ({ deleted: left.delete(key) }),
      ...how.answers,
    },
  });
  const frame = await mine.open("view.html");
  const finder = frame.locator('input[type="search"]');
  const card = frame.locator("aside");
  return {
    mine,
    frame,
    finder,
    card,
    graph: frame.locator("figure"),
    kept: left,
    press: (name, within = "body") =>
      frame.locator(within).getByRole("button", { name, exact: true }).click(),
    async find(name) {
      await finder.fill(name);
      await finder.press("Enter");
      await card.waitFor();
    },
  };
}

/** Waits until the network stops moving, which the view says on its canvas, or fails with what the view says instead. */
export async function settled({ frame }: Opened): Promise<void> {
  const trouble = frame.locator(".trouble").getByRole("alert");
  await frame.locator("figure[data-iterations]").or(trouble).first().waitFor();
  const [said] = await trouble.allTextContents();
  if (said !== undefined) throw new Error(`the network was not drawn: ${said}`);
}

export const words = en;
export const filled = (text: string, name: string, other = ""): string =>
  text.replace("{{name}}", name).replace("{{other}}", other);
