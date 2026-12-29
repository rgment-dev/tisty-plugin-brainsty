import assert from "node:assert/strict";
import { test } from "node:test";
import { eventually } from "../../sdk/simulated.mjs";
import { type Opened, opened, settled, words } from "../brain.ts";

// By these words Tisty holds what people chose since 1.60.0: another one would lose it.
const LEFT = {
  "tisty.brainstyTravellers": "off",
  "tisty.brainstySpin": "off",
  "tisty.brainstyAgents": "shown",
  "tisty.brainstyLegend": "open",
};

const legendOf = ({ frame }: Opened) => frame.getByRole("button", { name: words.brainstyLegend });
const turnOf = ({ frame }: Opened, name: string) => frame.getByRole("switch", { name });
const agentsOf = ({ frame }: Opened) =>
  frame.getByRole("button", { name: words.brainstyShowAgents, exact: true });

const shownIn = async (view: Opened) => {
  await view.press(words.brainstyFilters);
  return {
    legend: await legendOf(view).getAttribute("aria-expanded"),
    travellers: await turnOf(view, words.brainstyTravellers).getAttribute("aria-checked"),
    turning: await turnOf(view, words.brainstyTurning).getAttribute("aria-checked"),
    agents: await agentsOf(view).getAttribute("aria-pressed"),
  };
};

test("all that a person left chosen in an older version is there", async (t) => {
  const view = await opened(t, { left: LEFT });
  await settled(view);
  assert.deepEqual(await shownIn(view), {
    legend: "true",
    travellers: "false",
    turning: "false",
    agents: "true",
  });
});

test("what is chosen is kept as an older version reads it, and what returns to how it starts is let go", async (t) => {
  const view = await opened(t);
  await settled(view);
  const [travellers, turning] = [words.brainstyTravellers, words.brainstyTurning].map((name) =>
    turnOf(view, name),
  );
  // The filters open over the legend, so they are shut whenever something in it is pressed.
  const filters = () => view.press(words.brainstyFilters);
  await legendOf(view).click();
  await travellers.click();
  await turning.click();
  await filters();
  await agentsOf(view).click();
  await eventually(() => view.kept.size === 4, "the four are kept");
  assert.deepEqual(Object.fromEntries(view.kept), LEFT);

  await agentsOf(view).click();
  await filters();
  await turning.click();
  await travellers.click();
  await legendOf(view).click();
  await eventually(() => view.kept.size === 0, "the four are let go");
});
