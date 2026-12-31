import { afterEach, describe, expect, it } from "vitest";
import type { Neuron } from "../src/core/network.ts";
import { cardPanel } from "../src/ui/card.ts";
import type { Hands, Offered } from "../src/ui/hands.ts";
import { t } from "../src/words/index.ts";
import { act } from "./act.ts";
import { card } from "./card.ts";

const none = () => undefined;

async function buttonsOf(kind: Neuron["kind"], lacks: readonly Offered[]) {
  const neuron = { id: "one", kind, title: "One", group: null, state: null, day: null } as Neuron;
  const hands = {
    lacks: new Set(lacks),
    cardOf: async () => ({ ...card, kind, address: "tisty://one" }),
    fileOf: async () => ({ name: "one.pdf", bytes: 1, users: [] }),
    pictureNow: () => Promise.reject(new Error("none")),
    why: () => "no",
  } as unknown as Hands;
  const panel = cardPanel(hands, { pick: none, close: none });
  const picked = { neuron, ties: 0, tied: [], zone: undefined, alike: [], users: [] };
  document.body.replaceChildren(panel.draw({ ...picked, nodeOf: none }));
  await act(none);
  return [...document.body.querySelectorAll("button")].map((one) => one.textContent);
}

afterEach(() => document.body.replaceChildren());

describe("the card, without what the person took from the plugin", () => {
  it("offers everything while nothing is taken", async () => {
    const offered = await buttonsOf("task", []);
    expect(offered).toContain(t("brainstyOpen"));
    expect(offered).toContain(t("copyLink"));
  });

  it.each(["task", "document", "file"] as const)("offers to open no %s without ui.open", async (kind) => {
    const [all, left] = [await buttonsOf(kind, []), await buttonsOf(kind, ["ui.open"])];
    expect(all.length).toBeGreaterThan(left.length);
    expect(left).not.toContain(t("brainstyOpen"));
    expect(left.includes(t("copyLink"))).toBe(all.includes(t("copyLink")));
  });

  it("offers no link to copy without ui.copy, and still opens", async () => {
    const offered = await buttonsOf("task", ["ui.copy"]);
    expect(offered).not.toContain(t("copyLink"));
    expect(offered).toContain(t("brainstyOpen"));
  });
});
