import assert from "node:assert/strict";
import { test } from "node:test";
import { eventually, refuses } from "../../sdk/simulated.mjs";
import { filled, MAP, NOTES, opened, settled, TRIP, words } from "../brain.ts";
import { factsIn, filesTold } from "../files.ts";

const LEGEND = "tisty.brainstyLegend";

test("links.getNetwork answered: the network is counted and drawn", async (t) => {
  const view = await opened(t);
  await settled(view);
  const { nodes, edges } = TRIP;
  await view.frame.getByText(`${nodes.length} nodes · ${edges.length} connections`).waitFor();
  await view.frame.getByText("1,200 nodes and 34 connections left out").waitFor();
  assert.deepEqual(view.mine.asked("links.getNetwork"), [
    { method: "links.getNetwork", args: {}, refused: null },
  ]);
});

test("links.getNetwork denied: the view says why, and draws nothing", async (t) => {
  const { frame, graph } = await opened(t, { without: ["links.read"] });
  await frame.getByRole("alert").waitFor();
  assert.match((await frame.getByRole("alert").textContent()) ?? "", /What Tisty says of denied/);
  assert.equal(await graph.count(), 0);
});

test("links.getNetwork that failed: the button reads it again, and the network is drawn", async (t) => {
  let asks = 0;
  const view = await opened(t, {
    answers: {
      "links.getNetwork": () => {
        asks += 1;
        return asks > 2 ? TRIP : refuses("failed")();
      },
    },
  });
  const again = view.frame.getByRole("button", { name: words.brainstyRetry });
  await again.click();
  await eventually(() => view.mine.asked("links.getNetwork").length === 2, "it is read again");
  await view.frame.getByRole("alert").waitFor();
  await again.click();
  await settled(view);
  assert.equal(await view.frame.getByRole("alert").count(), 0);
});

test("without WebGL, the view says the network was not drawn and stops laying it out", async (t) => {
  let isRead = false;
  const view = await opened(t, {
    answers: { "links.getNetwork": () => (isRead ? TRIP : refuses("failed")()) },
  });
  const again = view.frame.getByRole("button", { name: words.brainstyRetry });
  await again.waitFor();
  const page = view.frame.page();
  const broken: string[] = [];
  page.on("pageerror", (error) => broken.push(String(error)));
  await view.frame.evaluate(() => {
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
      return kind.startsWith("webgl") ? null : getContext.call(this, kind);
    } as typeof getContext;
  });
  isRead = true;
  await again.click();
  await assert.rejects(settled(view), {
    message: `the network was not drawn: ${words.brainstyFailed}`,
  });
  await eventually(() => page.workers().length === 0, "the layout stops");
  assert.deepEqual(broken, []);
});

test("a Tisty that is still building it, or has nothing, says so", async (t) => {
  const early = await opened(t, { answers: { "links.getNetwork": null } });
  await early.frame.getByText(words.brainstyNotYet).waitFor();
  const none = { ...TRIP, nodes: [], edges: [], guessed: [] };
  const empty = await opened(t, { answers: { "links.getNetwork": none } });
  await empty.frame.getByText(words.brainstyEmpty).waitFor();
  const one = await opened(t, { without: ["docs.read"], answers: { "links.getNetwork": none } });
  await one.frame.getByText(words.brainstyEmpty).waitFor();
  const unread = await opened(t, {
    without: ["docs.read", "tasks.read"],
    answers: { "links.getNetwork": none },
  });
  await unread.frame.getByText(words.brainstyReadsNone).waitFor();
});

test("links.getCard answered: the card tells the document", async (t) => {
  const view = await opened(t);
  await view.find("Notes");
  await view.card.getByText("2.4 kB · 380 words").waitFor();
  assert.equal(await view.card.locator(".pointers li").count(), 7);
  assert.equal(
    await view.card.locator(".pointers .more").textContent(),
    filled(words.brainstyLegendMore, "2"),
  );
});

test("links.getCard refused: the card says why, over what the network knows", async (t) => {
  const view = await opened(t, { answers: { "links.getCard": refuses("denied") } });
  await view.find("Notes");
  await view.card.getByRole("alert").waitFor();
  assert.equal(await view.card.locator("dl").count(), 0);
  assert.equal(await view.card.locator("h2").textContent(), "Notes");
});

test("a file and its picture answered: the card shows the file", async (t) => {
  const view = await opened(t);
  await view.find("map-1a");
  await view.card.locator("img").waitFor();
  await view.card.getByText("Image · PNG").waitFor();
  assert.deepEqual(factsIn(view.mine.calls), [MAP]);
});

test("a file refused: the card says why, and nothing of a file that is not there", async (t) => {
  const denied = await opened(t, { answers: filesTold({ facts: () => "denied" }) });
  await denied.find("map-1a");
  await denied.card.getByRole("alert").waitFor();
  const view = await opened(t, { answers: filesTold({ facts: () => "missing" }) });
  await view.find("map-1a");
  await eventually(() => factsIn(view.mine.calls).length > 0, "the file is asked");
  assert.equal(await view.card.locator("img, dl, [role=alert]").count(), 0);
});

test("a picture refused: the card keeps the glyph of its kind", async (t) => {
  const view = await opened(t, { answers: filesTold({ picture: () => "denied" }) });
  await view.find("map-1a");
  await view.card.locator(".picture svg").waitFor();
  assert.equal(await view.card.locator("img").count(), 0);
});

test("ui.open answered: a task, a document, a file and its folder are asked for", async (t) => {
  const view = await opened(t);
  for (const name of ["Buy bread", "Notes", "map-1a"]) {
    await view.find(name);
    await view.press(words.brainstyOpen, "aside");
  }
  await view.press(words.brainstyShowInFolder, "aside");
  await eventually(() => view.mine.asked("ui.open").length === 4, "the four are asked");
  assert.deepEqual(
    view.mine.asked("ui.open").map((one) => one.args),
    [
      { kind: "task", id: "01A" },
      { kind: "doc", id: "notes.md" },
      { kind: "file", id: MAP },
      { kind: "file", id: MAP, inFolder: true },
    ],
  );
  assert.equal(await view.card.getByRole("alert").count(), 0);
});

test("without ui.open, no card offers to open anything, and a double press asks for nothing", async (t) => {
  const view = await opened(t, { without: ["ui.open"] });
  for (const name of ["Notes", "map-1a"]) {
    await view.find(name);
    await view.card.locator("dl").waitFor();
    for (const word of [words.brainstyOpen, words.brainstyShowInFolder])
      assert.equal(await view.card.getByRole("button", { name: word, exact: true }).count(), 0);
  }
  await view.frame.getByText(words.brainstyKeysToLook).waitFor();
  assert.equal(await view.frame.getByText(words.brainstyKeys).count(), 0);
  await view.graph.dblclick();
  assert.deepEqual(view.mine.asked("ui.open"), []);
  assert.equal(await view.card.getByRole("alert").count(), 0);
});

test("ui.open denied: the card of a file says it was not opened", async (t) => {
  const view = await opened(t, { answers: { "ui.open": refuses("denied") } });
  await view.find("map-1a");
  await view.press(words.brainstyOpen, "aside");
  await view.card.getByRole("alert").waitFor();
  assert.equal(view.mine.asked("ui.open").at(-1)?.refused, "denied");
});

test("ui.copy answered: the card says the link was copied", async (t) => {
  const view = await opened(t);
  await view.find("Buy bread");
  await view.press(words.copyLink, "aside");
  await view.card.getByText(words.linkCopied).waitFor();
  assert.deepEqual(view.mine.asked("ui.copy")[0].args, { task: "01A" });
});

test("ui.copy denied: the card says why, and never that it was copied", async (t) => {
  const view = await opened(t, { answers: { "ui.copy": refuses("denied") } });
  await view.find("Notes");
  await view.press(words.copyLink, "aside");
  await view.card.getByRole("alert").waitFor();
  assert.equal(await view.card.getByText(words.linkCopied).count(), 0);
});

test("without ui.copy, the card tells the link and offers no button to copy it", async (t) => {
  const view = await opened(t, { without: ["ui.copy"] });
  await view.find("Notes");
  await view.card.getByText(NOTES.address ?? "").waitFor();
  assert.equal(await view.card.getByRole("button", { name: words.copyLink }).count(), 0);
});

test("the store answered: what the person left is there, and each change is kept", async (t) => {
  const view = await opened(t, { left: { [LEGEND]: "open" } });
  await settled(view);
  const legend = view.frame.getByRole("button", { name: words.brainstyLegend });
  assert.equal(await legend.getAttribute("aria-expanded"), "true");
  await legend.click();
  await legend.click();
  await eventually(() => view.mine.asked("store.set").length > 0, "it is kept open");
  assert.deepEqual(view.mine.asked("store.delete")[0].args, { key: LEGEND });
  assert.deepEqual(view.mine.asked("store.set")[0].args, { key: LEGEND, value: "open" });
});

test("without store.own, the view starts as new and still obeys, and asks the store for nothing", async (t) => {
  const view = await opened(t, { left: { [LEGEND]: "open" }, without: ["store.own"] });
  await settled(view);
  const legend = view.frame.getByRole("button", { name: words.brainstyLegend });
  assert.equal(await legend.getAttribute("aria-expanded"), "false");
  await legend.click();
  assert.equal(await legend.getAttribute("aria-expanded"), "true");
  for (const method of ["store.list", "store.get", "store.set", "store.delete"] as const)
    assert.equal(view.mine.asked(method).length, 0, method);
});

test("the store denied: the view starts as new, and still obeys", async (t) => {
  const no = refuses("denied");
  const view = await opened(t, {
    answers: { "store.list": no, "store.set": no, "store.delete": no },
  });
  await settled(view);
  const legend = view.frame.getByRole("button", { name: words.brainstyLegend });
  assert.equal(await legend.getAttribute("aria-expanded"), "false");
  await legend.click();
  assert.equal(await legend.getAttribute("aria-expanded"), "true");
  await legend.click();
  await eventually(() => view.mine.asked("store.delete").length > 0, "both are asked");
});

test("a choice Tisty does not give back leaves the view as new", async (t) => {
  const view = await opened(t, {
    left: { [LEGEND]: "open" },
    answers: { "store.get": refuses("denied") },
  });
  await settled(view);
  const legend = view.frame.getByRole("button", { name: words.brainstyLegend });
  assert.equal(await legend.getAttribute("aria-expanded"), "false");
});

for (const [how, without] of [
  ["answered", []],
  ["denied", ["ui.views"]],
] as const) {
  test(`ui.leave ${how}: Escape with nothing to let go of asks for it, and the view stays`, async (t) => {
    const view = await opened(t, { without: [...without] });
    await settled(view);
    await view.graph.press("Escape");
    await eventually(() => view.mine.asked("ui.leave").length === 1, "it is asked");
    assert.equal(view.mine.asked("ui.leave")[0].refused, without.length > 0 ? "denied" : null);
    assert.equal(await view.graph.count(), 1);
  });
}
