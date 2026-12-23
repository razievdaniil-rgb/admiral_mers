import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
await mkdir(".work", { recursive: true });
const seed = JSON.parse(await readFile("server/seed.json", "utf8"));
// Text references survive publishing: PHP resolves them from the live database.
const tokens = structuredClone(seed.content);
for (const key of Object.keys(tokens.texts))
  tokens.texts[key] = `@@CMS:${key}@@`;
const bundle = await build({
  stdin: {
    contents: `import {setContent} from './src/cms';setContent(${JSON.stringify(tokens)});const d=await import('./src/data');const c=await import('./src/service-content');const r=await import('./src/routes');export const catalog={services:d.allServices,details:c.serviceContent,branches:d.branches,routes:r.pageRoutes};`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  logLevel: "silent",
});
const { catalog } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].text).toString("base64")
);
catalog.fields = Object.fromEntries(
  Object.entries(seed.manifest.texts).map(([id, m]) => [
    id,
    { page: m.page, block: m.block },
  ]),
);
const legalBundle = await build({
  stdin: {
    contents: `import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {LegalPage,legalTitles} from './src/legal';export const legal=Object.fromEntries(Object.keys(legalTitles).map(path=>[path,renderToStaticMarkup(React.createElement(LegalPage,{path}))]));`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: "node",
  format: "esm",
  jsx: "automatic",
  loader: { ".css": "empty" },
  external: ["react", "react-dom/server", "react/jsx-runtime"],
  logLevel: "silent",
});
await writeFile(
  ".work/legal-server-build.mjs",
  legalBundle.outputFiles[0].text,
);
catalog.legal = (
  await import(pathToFileURL(resolve(".work/legal-server-build.mjs")).href)
).legal;
catalog.business = (
  await import(
    "data:text/javascript;base64," +
      Buffer.from(
        (
          await build({
            entryPoints: ["src/business.ts"],
            bundle: true,
            write: false,
            platform: "node",
            format: "esm",
            logLevel: "silent",
          })
        ).outputFiles[0].text,
      ).toString("base64")
  )
).business;
await writeFile("server/routes.json", JSON.stringify(catalog));
await writeFile(
  "public/seo.initial.json",
  JSON.stringify(
    Object.fromEntries(
      catalog.routes.map((r) => [r.path, { title: "", description: "" }]),
    ),
  ),
);
console.log(
  `Server catalogue: ${catalog.routes.length} routes; live content references preserved`,
);
