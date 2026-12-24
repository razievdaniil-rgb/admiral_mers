import test from "node:test";
import assert from "node:assert/strict";
import { loadModule } from "./load-module.mjs";
const { readPrice } = await loadModule("src/admin/price-input.tsx");
test("price editing accepts pasted ruble amounts and zero, rejects empty, fractional and excessive amounts", () => {
  for (const raw of ["3150", "3 150", "3\u00a0150", "3\u202f150"])
    assert.equal(readPrice(raw), 3150);
  assert.equal(readPrice("0"), 0);
  assert.equal(readPrice("100000000"), 100000000);
  for (const raw of ["", " ", "-1", "3.5", "3,5", "1e3", "315000000000"])
    assert.ok(Number.isNaN(readPrice(raw)), raw);
});
