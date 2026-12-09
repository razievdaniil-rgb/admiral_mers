import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { loadModule } from "./load-module.mjs";
const { branchPhotos } = await loadModule("src/branch-photos.ts");
test("all seventeen client photographs belong to their confirmed branch and resolve locally", async () => {
  assert.equal(branchPhotos.kiev.length, 11);
  assert.equal(branchPhotos.hotel.length, 6);
  const all = Object.values(branchPhotos).flat();
  assert.equal(new Set(all.map((p) => p.src)).size, 17);
  for (const [branch, photos] of Object.entries(branchPhotos)) {
    for (const photo of photos) {
      assert.match(photo.src, new RegExp(`/branches/${branch}-`));
      await access(`public/${photo.src}`);
      await access(`public/${photo.preview}`);
    }
  }
  assert.equal(branchPhotos.kiev.filter((p) => p.name === "Ремзона").length, 6);
  assert.equal(
    branchPhotos.hotel.filter((p) => p.name === "Ремзона").length,
    2,
  );
  assert.equal(branchPhotos.kiev.filter((p) => p.name === "Приёмка").length, 3);
  const hotelReception = branchPhotos.hotel.filter((p) => p.name === "Приёмка");
  assert.equal(hotelReception.length, 1);
  assert.equal(hotelReception[0].src, "media/branches/hotel-reception-1.webp");
});
