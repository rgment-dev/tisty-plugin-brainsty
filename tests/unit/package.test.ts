import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const manifest = JSON.parse(
  readFileSync(join(import.meta.dirname, "..", "..", "manifest.json"), "utf8"),
);

interface Asked {
  readonly id: string;
  readonly event?: string;
  readonly required: boolean;
}

test("it asks for no permission besides these, and needs none that it did not", () => {
  const asked = (manifest.permissions as Asked[]).map(({ id, event, required }) =>
    [id, event, required ? "needed" : "offered"].filter(Boolean).join(" "),
  );
  assert.deepEqual(asked, [
    "links.read needed",
    "tasks.read offered",
    "docs.read offered",
    "docs.locked offered",
    "libraries.bundled needed",
    "ui.views needed",
    "ui.open offered",
    "ui.copy offered",
    "store.own offered",
    "events.hear docs offered",
    "events.hear tasks offered",
    "mcp.guide offered",
  ]);
});
