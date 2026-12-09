import test from "node:test";
import assert from "node:assert/strict";
import { loadModule } from "./load-module.mjs";
const { estimateMaintenance, maintenanceDraft } = await loadModule(
  "src/maintenance-estimate.ts",
);
test("scheduled maintenance never adds individual work prices a second time", () => {
  assert.equal(estimateMaintenance("scheduled", ["oil", "filter"]), 7750);
});
test("individual work uses approved prices and rejects duplicates or unknown ids", () => {
  assert.equal(estimateMaintenance("individual", ["oil", "filter"]), 4550);
  assert.equal(
    estimateMaintenance("individual", ["oil", "oil", "unknown", "to"]),
    3150,
  );
  assert.equal(estimateMaintenance("individual", []), 0);
});
test("the message draft contains the chosen car, work and the estimate boundaries", () => {
  const draft = maintenanceDraft(
    "individual",
    ["oil", "filter"],
    "S-Класс W140",
  );
  assert.match(draft, /W140/);
  assert.match(draft, /4550/);
  assert.match(draft, /без запчастей/);
  assert.match(draft, /масла и масляного фильтра/);
});
