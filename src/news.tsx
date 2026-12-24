import { trackPage } from "./analytics";
import { useEffect, useState, Fragment } from "react";
import { text, type News } from "./cms";
import { assetUrl } from "./assets";
import "./news.css";
type Feed = { items: News[]; total: number; pages: number; page: number };
export function InlineText({ value }: { value: string }) {
  return (
    <>
      {value
        .split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g)
        .map((part, i) => {
          if (part.startsWith("**"))
            return <strong key={i}>{part.slice(2, -2)}</strong>;
          if (part.startsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
          const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/);
          if (link) {
            try {
              const url = new URL(link[2]);
              if (url.protocol === "https:" && !url.username && !url.password)
                return (
                  <a
                    key={i}
                    href={url.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {link[1]}
                  </a>
                );
            } catch {
              /* render as text */
            }
          }
          return <Fragment key={i}>{part}</Fragment>;
        })}
    </>
  );
}
function NewsCard({ item }: { item: News }) {
  return (
    <article className="news-card">
      <a href={`/news/${item.slug}`}>
        <img src={assetUrl(item.cover)} alt={item.coverAlt} loading="lazy" />
        <time dateTime={item.date}>
          {new Date(item.date + "T12:00:00").toLocaleDateString("ru-RU")}
        </time>
        <h3>{item.title}</h3>
        <span>Читать материал</span>
      </a>
    </article>
  );
}
export function NewsFeed({ preview = false }: { preview?: boolean }) {
  const [page, setPage] = useState(1),
    [feed, setFeed] = useState<Feed | null>(null),
    [error, setError] = useState(false),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    setFeed(null);
    if (import.meta.env.VITE_CMS_MODE !== "api") {
      setFeed({ items: [], total: 0, pages: 0, page: 1 });
      return;
    }
    fetch(`/api/news?page=${page}`, {
      signal: controller.signal,
      cache: "no-cache",
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(setFeed)
      .catch((e) => {
        if (e.name !== "AbortError") setError(true);
      });
    return () => controller.abort();
  }, [page, retry]);
  if (preview && feed?.total === 0) return null;
  return (
    <section className="container section news-feed">
      <div className="news-heading">
        <div>
          <p className="eyebrow">{text("news.eyebrow", "Жизнь техцентра")}</p>
          {preview ? (
            <h2>{text("news.title", "Новости и наши работы")}</h2>
          ) : (
            <h1>{text("news.title", "Новости и наши работы")}</h1>
          )}
        </div>
        {preview && (
          <a className="text-link" href="/news">
            Все новости
          </a>
        )}
      </div>
      {error ? (
        <p role="alert">
          Не удалось загрузить новости.{" "}
          <button onClick={() => setRetry(retry + 1)}>Повторить</button>
        </p>
      ) : !feed ? (
        <p aria-live="polite">Загружаем новости…</p>
      ) : !feed.items.length ? (
        <p>Здесь появятся новости и работы техцентра.</p>
      ) : (
        <div className="news-grid">
          {(preview ? feed.items.slice(0, 3) : feed.items).map((item) => (
            <NewsCard key={item.id} item={item} />
          ))}
        </div>
      )}
      {!preview && feed && feed.pages > 1 && (
        <nav aria-label="Страницы новостей" className="news-pagination">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Предыдущая
          </button>
          <span>
            {page} / {feed.pages}
          </span>
          <button
            disabled={page >= feed.pages}
            onClick={() => setPage(page + 1)}
          >
            Следующая
          </button>
        </nav>
      )}
    </section>
  );
}
export function NewsPage({ slug }: { slug: string }) {
  const [news, setNews] = useState<News | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setNews(null);
    setError("");
    const draft = new URLSearchParams(location.search)
      .get("preview")
      ?.startsWith("news:")
      ? sessionStorage.getItem("admiral-preview-news")
      : null;
    if (draft) {
      setNews(JSON.parse(draft));
      return;
    }
    fetch(`/api/news/${encodeURIComponent(slug)}`, {
      signal: controller.signal,
      cache: "no-cache",
    })
      .then(async (r) => {
        if (!r.ok)
          throw Error(
            r.status === 404
              ? "Новость не найдена."
              : "Не удалось загрузить новость.",
          );
        return r.json();
      })
      .then(setNews)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [slug]);
  useEffect(() => {
    if (news) {
      document.title = news.seoTitle?.trim() || `${news.title} — Адмирал`;
      document
        .querySelector('meta[name="description"]')
        ?.setAttribute(
          "content",
          news.seoDescription?.trim() ||
            (news.blocks[0]?.text || news.title).slice(0, 160),
        );
      let c = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (!c) {
        c = document.createElement("link");
        c.rel = "canonical";
        document.head.append(c);
      }
      c.href = "https://mercedes-admiral.com/news/" + news.slug + "/";
      trackPage();
    }
  }, [news]);
  return (
    <article className="container section news-article">
      <a className="text-link" href="/news">
        Все новости
      </a>
      {error ? (
        <p role="alert">{error}</p>
      ) : !news ? (
        <p>Загружаем материал…</p>
      ) : (
        <>
          <time dateTime={news.date}>
            {new Date(news.date + "T12:00:00").toLocaleDateString("ru-RU")}
          </time>
          <h1>{news.title}</h1>
          {news.cover && (
            <img
              className="news-cover"
              src={assetUrl(news.cover)}
              alt={news.coverAlt}
            />
          )}
          <div className="news-body">
            {news.blocks.map((block, i) =>
              block.type === "heading" ? (
                <h2 key={i}>
                  <InlineText value={block.text} />
                </h2>
              ) : block.type === "quote" ? (
                <blockquote key={i}>
                  <InlineText value={block.text} />
                </blockquote>
              ) : block.type === "list" ? (
                <ul key={i}>
                  {block.text
                    .split("\n")
                    .filter(Boolean)
                    .map((line, j) => (
                      <li key={j}>
                        <InlineText value={line} />
                      </li>
                    ))}
                </ul>
              ) : (
                <p key={i}>
                  <InlineText value={block.text} />
                </p>
              ),
            )}
          </div>
          {news.gallery.length > 0 && (
            <div className="news-gallery">
              {news.gallery.map((photo, i) => (
                <figure key={i}>
                  <img
                    src={assetUrl(photo.src)}
                    alt={photo.alt}
                    loading="lazy"
                  />
                  <figcaption>{photo.alt}</figcaption>
                </figure>
              ))}
            </div>
          )}
          {news.video && (
            <a
              className="button"
              href={news.video}
              target="_blank"
              rel="noopener noreferrer"
            >
              Смотреть видео
            </a>
          )}
        </>
      )}
    </article>
  );
}
