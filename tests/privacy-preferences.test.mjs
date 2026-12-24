import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const output = await build({ entryPoints: ["src/privacy-preferences.ts"], bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const { parsePreference, PREFERENCE_LIFETIME } = await import("data:text/javascript;base64," + Buffer.from(output.outputFiles[0].text).toString("base64"));
const now = 1_800_000_000_000;
const raw = (extra = {}) => JSON.stringify({ version: 2, maps: false, analytics: false, savedAt: now - 1000, ...extra });
test("external services require an explicit valid choice, never malformed or expired storage", () => {
  for (const value of [null, "", "bad-json", "null", raw({ version: 1 }), raw({ maps: "true" }), raw({ savedAt: now + 1 }), raw({ savedAt: now - PREFERENCE_LIFETIME })]) assert.equal(parsePreference(value, now), null);
  assert.equal(parsePreference(raw(), now).maps, false);
  assert.equal(parsePreference(raw({ maps: true }), now).maps, true);
});
test("the 180-day boundary expires a previous external service permission", () => {
  assert.equal(parsePreference(raw({ maps: true, savedAt: now - PREFERENCE_LIFETIME + 1 }), now).maps, true);
  assert.equal(parsePreference(raw({ maps: true, savedAt: now - PREFERENCE_LIFETIME - 1 }), now), null);
});
