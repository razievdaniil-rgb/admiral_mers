import ts from "typescript";
import { build } from "esbuild";
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
const groups = {
  main: "Общие элементы и страницы",
  "figma-sections": "Главная и история",
  data: "Контакты и услуги",
  "service-content": "Подробные страницы услуг",
  team: "Команда",
  "about-film": "История",
  "price-list": "Прайс",
  "maintenance-calculator": "Калькулятор",
  contact: "Связь",
  "service-unit-details": "Узлы автомобиля",
  "branch-showcase": "Филиалы",
  "category-modal": "Выбор услуг",
  "smooth-catalog": "Каталог автомобилей",
};
const manifest = {
  texts: {
    "site.description": {
      value:
        "ТехЦентр Адмирал — ремонт и обслуживание только Mercedes-Benz с 1999 года. Два адреса в Москве: Киевская, 14 и Гостиничный проезд, 10А, стр. 1.",
      label: "Описание сайта для поисковых систем",
      group: "Общие элементы и страницы",
    },
  },
  images: {},
};
const imageLabels = {
  "media/branches/kiev-workshop-2.webp": "История — ремзона на Киевской",
  "media/branches/hotel-workshop-3.webp": "История — ремзона на Гостиничном",
  "media/branches/kiev-reception-2.webp": "Комфорт — зона ожидания",
  "media/branches/kiev-reception-1.webp": "Комфорт — кофе и угощения",
  "media/home-imgRectangle11.webp": "История — первый техцентр",
  "media/280-imgRectangle11.webp": "Команда — мастер-приёмщик",
  "media/services/maintenance.webp": "Услуги — техническое обслуживание",
  "media/services/engine.webp": "Услуги и команда — двигатель",
  "media/services/suspension.webp": "Услуги — ходовая и тормоза",
  "media/services/electrics.webp": "Услуги и команда — электрика",
  "media/services/body.webp": "Услуги — кузов",
  "media/services/retrofit.webp": "Услуги — дооснащение",
  "media/services/detailing.webp": "Услуги — детейлинг",
  "media/services/climate.webp": "Услуги — климат-контроль",
  "media/services/transmission.webp": "Услуги — трансмиссия",
};
const money = { "7 750": "to", "3 700": "xentry", "4 550": "pads" };
for (const name of await readdir("src")) {
  if (!/\.tsx?$/.test(name) || ["cms.ts", "bootstrap.ts"].includes(name))
    continue;
  const source = await readFile("src/" + name, "utf8");
  const tree = ts.createSourceFile(
    name,
    source,
    ts.ScriptTarget.Latest,
    true,
    name.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      node.expression.getText(tree) === "text" &&
      node.arguments.length === 2 &&
      ts.isStringLiteral(node.arguments[0]) &&
      ts.isStringLiteral(node.arguments[1])
    ) {
      const id = node.arguments[0].text;
      let value = node.arguments[1].text;
      for (const [amount, key] of Object.entries(money))
        value = value.replaceAll(amount, `{{price:${key}}}`);
      manifest.texts[id] = {
        value,
        label: value.slice(0, 100),
        group: groups[name.replace(/\.tsx?$/, "")] || "Интерфейс сайта",
      };
    }
    if (ts.isStringLiteral(node) && imageLabels[node.text])
      manifest.images[node.text] = {
        label: imageLabels[node.text],
        src: node.text,
        alt: "",
      };
    ts.forEachChild(node, visit);
  }
  visit(tree);
}
const bundle = await build({
  stdin: {
    contents:
      'export { initialPrices } from "./src/pricing"; export { initialBranchPhotos } from "./src/branch-photos";',
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const { initialPrices, initialBranchPhotos } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].text).toString("base64")
);
manifest.media = Object.entries(initialBranchPhotos).flatMap(
  ([branch, photos]) =>
    photos.map((photo) => ({
      src: photo.src,
      preview: photo.preview,
      name: `${branch === "kiev" ? "Киевская" : "Гостиничный проезд"} · ${photo.name} · ${photo.alt}`,
    })),
);
const content = {
  texts: Object.fromEntries(
    Object.entries(manifest.texts).map(([k, v]) => [k, v.value]),
  ),
  prices: Object.fromEntries(
    initialPrices.map((w) => [w.id, { name: w.name, price: w.price }]),
  ),
  images: Object.fromEntries(
    Object.entries(manifest.images).map(([k, v]) => [
      k,
      { src: v.src, alt: v.alt },
    ]),
  ),
  galleries: initialBranchPhotos,
};
await mkdir("server", { recursive: true });
await writeFile(
  "server/seed.json",
  JSON.stringify({ manifest, content }, null, 2),
);
await writeFile("public/content.initial.json", JSON.stringify(content));
console.log(
  `Content: ${Object.keys(content.texts).length} text fields, ${initialPrices.length} prices, ${Object.keys(content.images).length} image slots`,
);
