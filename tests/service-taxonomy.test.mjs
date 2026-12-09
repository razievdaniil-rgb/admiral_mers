import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { loadModule } from "./load-module.mjs";
const { services, allServices } = await loadModule("src/data.ts");
const { media } = await loadModule("src/assets.ts");

test("body repair and climate control are independent directions with distinct content", () => {
  const body = allServices.find((s) => s.id === "body");
  const climate = allServices.find((s) => s.id === "climate");
  assert.ok(body && climate);
  assert.doesNotMatch(
    [body.title, body.intro, ...body.works].join(" "),
    /климат|кондицион|вентиляц|обогрев/i,
  );
  const works = climate.works.join(" ");
  for (const system of [/обогрев/i, /кондицион/i, /вентиля/i])
    assert.match(works, system);
  assert.notEqual(body.image, climate.image);
  assert.equal(
    allServices.find((s) => s.id === "electrics").title,
    "Электрика",
  );
});

test("every service card resolves its own illustration after inserting a direction", async () => {
  assert.equal(new Set(allServices.map((s) => s.id)).size, allServices.length);
  for (const service of services) {
    assert.ok(media.serviceIllustrations[service.id], service.id);
    await access(`public/${media.serviceIllustrations[service.id]}`);
    await access(`public/${service.image}`);
  }
});
