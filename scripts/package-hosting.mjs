import { cp, mkdir, writeFile, readFile, readdir } from "node:fs/promises";
const destination = "release";
await mkdir(destination + "/private", { recursive: true });
await cp("dist", destination + "/site", { recursive: true });
for (const name of [
  "app.php",
  "accounting.php",
  "seo.php",
  "routes.json",
  "cli.php",
  "backup-daily.php",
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
  'Options -Indexes\nDirectoryIndex page.php\nRewriteEngine On\nRewriteCond %{REQUEST_URI} !^/\\.well-known/acme-challenge/\nRewriteCond %{HTTP_HOST} ^www\\.mercedes-admiral\\.com$ [NC]\nRewriteRule ^ https://mercedes-admiral.com%{REQUEST_URI} [R=301,L]\nRewriteRule ^index\\.html?$ / [R=301,L]\nRewriteRule ^api(?:/.*)?$ api/index.php [QSA,L]\nRewriteRule ^admin/?$ admin/index.html [L]\nRewriteCond %{REQUEST_FILENAME} !-f\nRewriteCond %{REQUEST_FILENAME} !-d\nRewriteRule ^ page.php [QSA,L]\n<FilesMatch "\\.(json|html)$">\nHeader set Cache-Control "no-cache"\n</FilesMatch>\n<FilesMatch "^\\.(user\\.ini|ht)">\nRequire all denied\n</FilesMatch>\n',
);
const index = await readFile(destination + "/site/index.html", "utf8");
const mainCss = (await readdir("dist/assets"))
  .filter((n) => /^main-.*\.css$/.test(n))
  .at(-1);
await writeFile(
  destination + "/private/site-shell.html",
  index.replace(
    "</head>",
    (mainCss ? '<link rel="stylesheet" href="/assets/' + mainCss + '">' : "") +
      "</head>",
  ),
);
if (!index.includes('type="module"')) throw Error("Missing built entry");
console.log(
  "Hosting package ready: release/site is the web root; release/private must be outside it. Uploads and config are persistent, never replace them on deployment.",
);
