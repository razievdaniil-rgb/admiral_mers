import { canonicalPath } from "./routes";
import { setContent, text, type Content } from "./cms";
import "./fonts.css";
async function start() {
  const root = document.getElementById("root")!;
  if (!root.hasChildNodes()) root.textContent = "Загружаем сайт…";
  if (location.hash.startsWith("#/"))
    history.replaceState(null, "", canonicalPath(location.hash.slice(1)));
  try {
    const preview = new URLSearchParams(location.search).get("preview");
    const endpoint = preview
      ? `/api/preview?entity=${encodeURIComponent(preview)}`
      : import.meta.env.VITE_CMS_MODE === "api"
        ? "/api/content"
        : "/content.initial.json";
    const seoEndpoint =
      import.meta.env.VITE_CMS_MODE === "api"
        ? "/api/seo"
        : "/seo.initial.json";
    const seoResponse = await fetch(seoEndpoint, { cache: "no-cache" });
    if (!seoResponse.ok) throw new Error("SEO unavailable");
    (window as Window & { admiralSeo?: unknown }).admiralSeo =
      await seoResponse.json();
    const response = await fetch(endpoint, {
      credentials: "same-origin",
      cache: "no-cache",
    });
    if (!response.ok) throw new Error("content unavailable");
    const data = await response.json();
    if (preview && data.seo)
      (window as Window & { admiralSeo?: unknown }).admiralSeo = data.seo;
    const content: Content = preview ? data.content : data;
    if (!content?.texts || !content.prices || !content.galleries)
      throw new Error("invalid content");
    setContent(content);
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        "content",
        text(
          "site.description",
          "ТехЦентр Адмирал — ремонт и обслуживание только Mercedes-Benz с 1999 года.",
        ),
      );
    if (preview && data.news)
      sessionStorage.setItem("admiral-preview-news", JSON.stringify(data.news));
    else sessionStorage.removeItem("admiral-preview-news");
    await import("./main");
    if (preview) {
      const banner = document.createElement("div");
      banner.textContent = "Предпросмотр черновика — посетители его не видят";
      banner.style.cssText =
        "position:fixed;bottom:0;left:0;right:0;padding:10px;background:#d9e8ef;color:#15242d;z-index:99999;text-align:center;font:14px sans-serif";
      document.body.append(banner);
    }
  } catch {
    root.replaceChildren();
    const message = document.createElement("p");
    message.textContent =
      "Не удалось загрузить содержимое сайта. Проверьте соединение и попробуйте ещё раз.";
    const retry = document.createElement("button");
    retry.textContent = "Повторить загрузку";
    retry.onclick = () => location.reload();
    root.append(message, retry);
  }
}
void start();
