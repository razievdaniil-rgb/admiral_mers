import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, writeFile, readFile, rm, access } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { randomBytes } from "node:crypto";
import net from "node:net";
const php =
  process.env.CMS_PHP ||
  (existsSync(".work/php/php.exe") ? resolve(".work/php/php.exe") : "php");
const ready =
  spawnSync(php, [
    "-r",
    'exit(extension_loaded("pdo_sqlite") && extension_loaded("gd") && extension_loaded("zip") ? 0 : 1);',
  ]).status === 0;
test(
  "CMS API: auth, isolated drafts, conflicts, prices, news, safe media, versions and recovery",
  { skip: !ready, timeout: 120000 },
  async () => {
    const dir = await mkdtemp(join(tmpdir(), "admiral-cms-"));
    let server;
    const port = await new Promise((r) => {
      const s = net.createServer();
      s.listen(0, "127.0.0.1", () => {
        const p = s.address().port;
        s.close(() => r(p));
      });
    });
    const config = join(dir, "config.php"),
      origin = `http://127.0.0.1:${port}`;
    const esc = (s) => s.replaceAll("\\", "/").replaceAll("'", "\\'");
    const dsn =
      process.env.CMS_TEST_MYSQL_DSN || "sqlite:" + join(dir, "db.sqlite");
    await writeFile(
      config,
      `<?php return ['dsn'=>'${esc(dsn)}','user'=>'${esc(process.env.CMS_TEST_MYSQL_USER || "")}','password'=>'${esc(process.env.CMS_TEST_MYSQL_PASSWORD || "")}','origin'=>'${origin}','development'=>true,'uploads'=>'${esc(join(dir, "uploads"))}','storage'=>'${esc(join(dir, "backups"))}'];`,
    );
    const env = { ...process.env, CMS_CONFIG: config };
    const cli = (args, input) => {
      const r = spawnSync(php, ["server/cli.php", ...args], {
        env,
        input,
        encoding: "utf8",
      });
      assert.equal(r.status, 0, r.stderr);
      return r.stdout.trim();
    };
    let cookie = "",
      csrf = "";
    async function req(path, body, options = {}) {
      const form = body instanceof FormData;
      const headers = {
        Cookie: cookie,
        Origin: origin,
        ...(body === undefined
          ? {}
          : form
            ? { "X-CSRF-Token": csrf }
            : { "Content-Type": "application/json", "X-CSRF-Token": csrf }),
        ...options.headers,
      };
      const r = await fetch(origin + "/api/" + path, {
        method: body === undefined ? "GET" : "POST",
        headers,
        body:
          body === undefined ? undefined : form ? body : JSON.stringify(body),
      });
      const set = r.headers.get("set-cookie");
      if (set) cookie = set.split(";")[0];
      let data;
      try {
        data = await r.json();
      } catch {
        data = null;
      }
      if (options.status)
        assert.equal(r.status, options.status, JSON.stringify(data));
      else assert.ok(r.ok, `${r.status} ${JSON.stringify(data)}`);
      return { r, data };
    }
    try {
      cli(["install"]);
      const password = randomBytes(24).toString("base64url");
      cli(["admin", "test-admin"], password + "\n");
      server = spawn(
        php,
        ["-S", `127.0.0.1:${port}`, "-t", "dist", "server/router.php"],
        { env, stdio: ["ignore", "ignore", "pipe"] },
      );
      let logs = "";
      server.stderr.on("data", (b) => {
        logs += b;
      });
      for (let i = 0; i < 60; i++) {
        try {
          await fetch(origin + "/api/content");
          break;
        } catch {
          await new Promise((r) => setTimeout(r, 100));
        }
      }
      assert.equal(server.exitCode, null, logs);
      for (const path of [
        "/news",
        "/news/test-article",
        "/news/test-article/",
      ]) {
        const page = await fetch(origin + path);
        assert.equal(page.status, path === "/news" ? 200 : 404, `direct news route: ${path}`);
        assert.match(await page.text(), /id="root"/);
      }
      const initial = (await req("content")).data;
      assert.equal(initial.prices.to.price, 7750);
      await req("documents/content", undefined, { status: 401 });
      const guest = (await req("session")).data;
      csrf = guest.csrf;
      assert.equal(guest.authenticated, false);
      await req(
        "login",
        { username: "test-admin", password },
        { headers: { "X-CSRF-Token": "" }, status: 403 },
      );
      const logged = (await req("login", { username: "test-admin", password }))
        .data;
      csrf = logged.csrf;
      let sd = (await req("documents/seo")).data;
      const seoData = structuredClone(sd.draft);
      seoData['/services/diagnostics/'] = {title:'Диагностика <Мерседес> — проверка SEO',description:'Индивидуальное описание диагностики & сервиса'};
      const originalHtml = await (await fetch(origin+'/services/diagnostics/')).text();
      assert.equal((originalHtml.match(/<h1\b/g)||[]).length,1);
      assert.match(originalHtml,/Чтение ошибок/);
      sd=(await req('documents/seo',{action:'save',revision:sd.revision,data:seoData})).data;
      assert.doesNotMatch(await(await fetch(origin+'/services/diagnostics/')).text(),/проверка SEO/);
      assert.equal((await req('documents/seo')).data.draft['/services/diagnostics/'].title,seoData['/services/diagnostics/'].title);
      await req('documents/seo',{action:'publish',revision:sd.revision});
      const html=await(await fetch(origin+'/services/diagnostics/')).text();
      assert.match(html,/<title>Диагностика &lt;Мерседес&gt; — проверка SEO<\/title>/);
      assert.match(html,/Индивидуальное описание диагностики &amp; сервиса/);
      assert.equal((html.match(/<h1\b/g)||[]).length,1);
      assert.doesNotMatch(html,/<script>alert/);
      assert.match(html,/@graph/);
      assert.match(await(await fetch(origin+'/sitemap.xml')).text(),/services\/to-mercedes\//);
      assert.match(await(await fetch(origin+'/robots.txt')).text(),/Disallow: \/admin/);
      assert.equal((await fetch(origin+'/services/maintenance',{redirect:'manual'})).status,301);
      assert.equal((await fetch(origin+'/missing-page/')).status,404);
      const badSeo=structuredClone(seoData);badSeo['/injected/']={title:'x',description:'y'};
      await req('documents/seo',{action:'save',revision:sd.revision+1,data:badSeo},{status:422});
      let doc = (await req("documents/content")).data;
      const modified = structuredClone(doc.draft);
      modified.prices.to.price = 12345;
      const key = Object.keys(modified.texts)[0];
      modified.texts[key] = "Новый текст <script>alert(1)</script>";
      doc = (
        await req("documents/content", {
          action: "save",
          revision: doc.revision,
          data: modified,
        })
      ).data;
      assert.equal(
        (await req("content")).data.prices.to.price,
        7750,
        "draft must remain private",
      );
      const preview = (await req("preview?entity=content")).data;
      assert.equal(preview.content.prices.to.price, 12345);
      await req(
        "documents/content",
        { action: "save", revision: 1, data: modified },
        { status: 409 },
      );
      const invalid = structuredClone(modified);
      delete invalid.prices.to;
      await req(
        "documents/content",
        { action: "save", revision: doc.revision, data: invalid },
        { status: 422 },
      );
      const invalidPrice = structuredClone(modified);
      for (const price of [-1, 0.5, null, 315000000000]) {
        invalidPrice.prices.to.price = price;
        const rejected = await req(
          "documents/content",
          { action: "save", revision: doc.revision, data: invalidPrice },
          { status: 422 },
        );
        assert.match(rejected.data.error, /100 000 000 ₽/);
        assert.ok(rejected.data.error.includes(invalidPrice.prices.to.name));
      }
      const injected = structuredClone(modified);
      injected.texts["contacts.telegram"] = "javascript:alert(1)";
      await req(
        "documents/content",
        { action: "save", revision: doc.revision, data: injected },
        { status: 422 },
      );
      const priceToken = Object.keys(modified.texts).find((k) =>
        modified.texts[k].includes("{{price:"),
      );
      const brokenToken = structuredClone(modified);
      brokenToken.texts[priceToken] = "999 ₽";
      await req(
        "documents/content",
        { action: "save", revision: doc.revision, data: brokenToken },
        { status: 422 },
      );
      doc = (
        await req("documents/content", {
          action: "publish",
          revision: doc.revision,
        })
      ).data;
      assert.equal((await req("content")).data.prices.to.price, 12345);
      doc = (
        await req("documents/content", {
          action: "restore",
          revision: doc.revision,
          version: 1,
        })
      ).data;
      assert.equal(doc.draft.prices.to.price, 7750);
      assert.equal((await req("content")).data.prices.to.price, 12345);
      // Forged filenames and executable payloads never become accessible uploads.
      let form = new FormData();
      form.append(
        "file",
        new Blob(["<?php echo 1; ?>"], { type: "image/jpeg" }),
        "evil.jpg",
      );
      await req("media", form, { status: 422 });
      // Generate valid PNG through GD to avoid fixture decoder inconsistencies.
      const image = join(dir, "sample.png");
      const generated = spawnSync(php, [
        "-r",
        `$im=imagecreatetruecolor(40,30);imagepng($im,'${esc(image)}');`,
      ]);
      assert.equal(generated.status, 0);
      form = new FormData();
      form.append(
        "file",
        new Blob([await readFile(image)], { type: "image/png" }),
        "приёмка.png",
      );
      const uploaded = (await req("media", form)).data;
      assert.match(uploaded.src, /^\/uploads\/[a-f0-9]{32}\.webp$/);
      await access(join(dir, uploaded.src));
      let news = (await req("admin/news", {})).data;
      await req(
        "documents/" + news.id,
        { action: "publish", revision: news.revision },
        { status: 422 },
      );
      const post = {
        title: "Проверка двигателя",
        slug: "proverka-dvigatelya",
        date: "2026-12-09",
        cover: uploaded.src,
        coverAlt: "Диагностика автомобиля",
        blocks: [
          { type: "paragraph", text: "**Работа** и <script>alert(1)</script>" },
        ],
        gallery: [{ src: uploaded.src, alt: "Ремзона" }],
        video: "https://rutube.ru/video/example/",
      };
      news = (
        await req("documents/" + news.id, {
          action: "save",
          revision: news.revision,
          data: post,
        })
      ).data;
      assert.equal((await req("news")).data.total, 0);
      await req("news/" + post.slug, undefined, { status: 404 });
      news = (
        await req("documents/" + news.id, {
          action: "publish",
          revision: news.revision,
        })
      ).data;
      assert.equal((await req("news")).data.total, 1);
      assert.equal((await req("news/" + post.slug)).data.title, post.title);
      const other = (await req("admin/news", {})).data;
      const savedOther = (
        await req("documents/" + other.id, {
          action: "save",
          revision: other.revision,
          data: post,
        })
      ).data;
      await req(
        "documents/" + other.id,
        { action: "publish", revision: savedOther.revision },
        { status: 409 },
      );
      const unsafe = {
        ...post,
        video: "https://youtube.com.evil.example/video",
      };
      await req(
        "documents/" + news.id,
        { action: "save", revision: news.revision, data: unsafe },
        { status: 422 },
      );
      for (let i = 0; i < 11; i++) {
        news = (
          await req("documents/" + news.id, {
            action: "save",
            revision: news.revision,
            data: { ...post, title: "Публикация " + i },
          })
        ).data;
        news = (
          await req("documents/" + news.id, {
            action: "publish",
            revision: news.revision,
          })
        ).data;
      }
      assert.equal(news.history.length, 10);
      const backup = cli(["backup", "--keep"]);
      await access(backup);
      news = (
        await req("documents/" + news.id, {
          action: "unpublish",
          revision: news.revision,
        })
      ).data;
      await req("news/" + post.slug, undefined, { status: 404 });
      cli(["restore", backup, "--confirm"]);
      assert.equal((await req("news")).data.total, 1);
      await req("documents/content", undefined, { status: 401 });
      const s = (await req("session")).data;
      csrf = s.csrf;
      for (let i = 0; i < 6; i++)
        await req(
          "login",
          { username: "test-admin", password: "incorrect" },
          { status: 401 },
        );
      await req("login", { username: "test-admin", password }, { status: 429 });
      assert.ok(!logs.includes("Fatal error"), logs);
    } finally {
      if (server) {
        server.kill();
        await new Promise((r) => server.once("exit", r));
      }
      await rm(dir, { recursive: true, force: true });
    }
  },
);
