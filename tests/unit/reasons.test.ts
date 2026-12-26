import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import rules from "../../sdk/rules.json" with { type: "json" };

const LOCALES = new URL("../../locales/", import.meta.url);
const most: number = rules.manifest.limits.whyCharacters;

test("the reason of each permission fits what Tisty takes, in every language", () => {
  const long = readdirSync(LOCALES).flatMap((file) => {
    const { permissions = {} }: { permissions?: Record<string, string> } = JSON.parse(readFileSync(new URL(file, LOCALES), "utf8"));
    return Object.entries(permissions)
      .filter(([, why]) => [...why].length > most)
      .map(([id, why]) => `${file} ${id}: ${[...why].length} of ${most}`);
  });
  assert.deepEqual(long, []);
});
