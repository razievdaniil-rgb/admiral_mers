// Run once when introducing the CMS. Stable keys remain in source thereafter.
import ts from "typescript";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const skip = new Set([
  "cms.ts",
  "branch-photos.ts",
  "pricing.ts",
  "catalog-vehicles.json",
  "vite-env.d.ts",
]);
for (const name of await readdir("src")) {
  if (!/\.tsx?$/.test(name) || skip.has(name)) continue;
  const path = `src/${name}`,
    source = await readFile(path, "utf8");
  if (source.includes('from "./cms"')) continue;
  const tree = ts.createSourceFile(
    path,
    source,
    ts.ScriptTarget.Latest,
    true,
    name.endsWith("tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const edits = [];
  function call(node, value) {
    const key =
      name.replace(/\.tsx?$/, "") +
      "." +
      createHash("sha256").update(String(node.pos)).digest("hex").slice(0, 10);
    return `text(${JSON.stringify(key)}, ${JSON.stringify(value)})`;
  }
  function visit(node) {
    if (ts.isJsxText(node)) {
      // Match React's whitespace normalization for multiline JSX text.
      const lines = node.text.replace(/\r/g, "").split("\n");
      const value = lines
        .map((s, i) =>
          s
            .replace(/\t/g, " ")
            .replace(i > 0 ? /^ +/ : /^$/, "")
            .replace(i < lines.length - 1 ? / +$/ : /^$/, ""),
        )
        .filter(Boolean)
        .join(" ");
      if (/[А-Яа-яЁё]/.test(value))
        edits.push({
          start: node.getStart(tree),
          end: node.end,
          value: `{${call(node, value)}}`,
        });
      return;
    }
    if (
      ts.isStringLiteral(node) &&
      /[А-Яа-яЁё]/.test(node.text) &&
      !ts.isLiteralTypeNode(node.parent) &&
      !(ts.isPropertyAssignment(node.parent) && node.parent.name === node) &&
      !ts.isImportDeclaration(node.parent)
    ) {
      const wrapped = call(node, node.text);
      edits.push({
        start: node.getStart(tree),
        end: node.end,
        value: ts.isJsxAttribute(node.parent) ? `{${wrapped}}` : wrapped,
      });
      return;
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  if (!edits.length) continue;
  let result = source;
  for (const edit of edits.sort((a, b) => b.start - a.start))
    result = result.slice(0, edit.start) + edit.value + result.slice(edit.end);
  await writeFile(path, 'import { text } from "./cms";\n' + result);
}
