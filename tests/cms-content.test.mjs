import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { build } from "esbuild";
test("published content hydrates text tokens, shared prices, calculator and branch galleries before rendering", async () => {
  const { content } = JSON.parse(await readFile("server/seed.json", "utf8"));
  content.prices.to = { name: "Новое название ТО", price: 12345 };
  content.prices.oil.price = 0;
  const key = Object.keys(content.texts).find((k) =>
    content.texts[k].includes("{{price:to}}"),
  );
  content.galleries.hotel = [
    {
      name: "Приёмка",
      src: "/uploads/test.webp",
      preview: "/uploads/test-preview.webp",
      alt: "Новая приёмка",
    },
  ];
  const output = await build({
    stdin: {
      contents: `import {setContent,text} from './src/cms';setContent(${JSON.stringify(content)});const pricing=await import('./src/pricing');const estimate=await import('./src/maintenance-estimate');const gallery=await import('./src/branch-photos');export const result={price:pricing.prices.find(p=>p.id==='to'),total:estimate.estimateMaintenance('scheduled',[]),zero:estimate.estimateMaintenance('individual',['oil']),draft:estimate.maintenanceDraft('scheduled',[],'SL'),text:text(${JSON.stringify(key)},''),photos:gallery.branchPhotos.hotel};`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
    target: "es2022",
    logLevel: "silent",
  });
  const { result } = await import(
    "data:text/javascript;base64," +
      Buffer.from(output.outputFiles[0].text).toString("base64")
  );
  assert.equal(result.price.name, "Новое название ТО");
  assert.equal(result.price.price, 12345);
  assert.equal(result.total, 12345);
  assert.equal(result.zero, 0);
  assert.match(result.draft, /12345/);
  assert.match(result.text, /12\s345/);
  assert.equal(result.photos[0].alt, "Новая приёмка");
});
test("all price mentions in content use identifiers and excluded hero assets are not editable photo slots", async () => {
  const { content, manifest } = JSON.parse(
    await readFile("server/seed.json", "utf8"),
  );
  assert.ok(Object.keys(content.texts).length > 600);
  for (const value of Object.values(content.texts))
    assert.doesNotMatch(value, /(7 750|3 700|4 550)\s*₽/);
  for (const path of Object.keys(content.images))
    assert.doesNotMatch(path, /hero-suv|\/xray\//);
  assert.equal(Object.keys(content.prices).length, 26);
  assert.deepEqual(
    Object.keys(manifest.texts).sort(),
    Object.keys(content.texts).sort(),
  );
});

test("editor separates visible page copy from SEO and targets the matching preview page", async () => {
  const { manifest } = JSON.parse(await readFile("server/seed.json", "utf8"));
  const title = manifest.texts["figma-sections.f56ec1c042"];
  assert.equal(title.page, "Главная");
  assert.equal(title.block, "Первый экран");
  assert.equal(title.label, "Главный заголовок");
  assert.equal(title.target, "/#/");
  const seo = manifest.texts["site.description"];
  assert.equal(seo.page, "Настройки");
  assert.match(seo.help, /не выводится видимым текстом/);
  for (const meta of Object.values(manifest.texts)) {
    assert.ok(meta.page && meta.block && meta.label);
    if (meta.page === "Новости") assert.equal(meta.target, "/news");
  }
});
