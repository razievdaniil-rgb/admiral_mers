import { cp, mkdir, writeFile, readFile } from "node:fs/promises";
const destination = "release";
await mkdir(destination + "/private", { recursive: true });
await cp("dist", destination + "/site", { recursive: true });
for (const name of [
  "app.php",
  "cli.php",
  "schema.sql",
  "seed.json",
  "config.example.php",
  ".htaccess",
])
  await cp("server/" + name, destination + "/private/" + name);
await mkdir(destination + "/site/uploads", { recursive: true });
await writeFile(
  destination + "/site/uploads/.htaccess",
  'Options -Indexes\n<FilesMatch "\\.(php[0-9]?|phtml|phar|cgi|pl|py|sh|html?)$">\nRequire all denied\n</FilesMatch>\n',
);
await writeFile(
  destination + "/site/.htaccess",
  'Options -Indexes\nRewriteEngine On\nRewriteRule ^api(?:/.*)?$ api/index.php [QSA,L]\nRewriteRule ^admin/?$ admin/index.html [L]\n<FilesMatch "\\.(json|html)$">\nHeader set Cache-Control "no-cache"\n</FilesMatch>\n',
);
const index = await readFile(destination + "/site/index.html", "utf8");
if (!index.includes('type="module"')) throw Error("Missing built entry");
console.log(
  "Hosting package ready: release/site is the web root; release/private must be outside it. Uploads and config are persistent, never replace them on deployment.",
);
