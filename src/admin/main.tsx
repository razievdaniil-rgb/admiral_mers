import { canonicalPath, pageRoutes, type SeoData } from "../routes";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  FileText,
  Newspaper,
  Image,
  Banknote,
  LogOut,
  ExternalLink,
  Plus,
  ChevronUp,
  ChevronDown,
  X,
  Upload,
  Check,
  Settings2,
} from "lucide-react";
import type { Content, News, NewsBlock } from "../cms";
import "../fonts.css";
import "./style.css";
import { MAX_PRICE, PriceInput } from "./price-input";
import { Accounting } from "./accounting";
type Role = "superadmin" | "admin" | "accountant";
type Session = { authenticated: boolean; csrf: string; role: Role | null; username: string | null };

type Doc<T = Content | News | SeoData> = {
  id: string;
  revision: number;
  draft: T;
  published: T | null;
  history: { revision: number; created_at: string }[];
};
type Media = { src: string; preview: string; name: string };
type Manifest = {
  media: Media[];
  texts: Record<
    string,
    {
      label: string;
      value: string;
      group: string;
      page: string;
      block: string;
      help?: string;
      editable: boolean;
      target?: string;
    }
  >;
  images: Record<string, { label: string; src: string; alt: string }>;
};
let token = "";
async function api<T>(path: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  const response = await fetch("/api/" + path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers:
      body === undefined
        ? {}
        : form
          ? { "X-CSRF-Token": token }
          : { "Content-Type": "application/json", "X-CSRF-Token": token },
    body: body === undefined ? undefined : form ? body : JSON.stringify(body),
  });
  let value;
  try {
    value = await response.json();
  } catch {
    throw Error(
      "Сервер недоступен. Проверьте соединение и повторите действие.",
    );
  }
  if (!response.ok)
    throw Error(value.error || "Не удалось выполнить действие.");
  return value;
}
const clone = <T,>(v: T): T => structuredClone(v);
const url = (path: string) => (path.startsWith("/") ? path : "/" + path);
function Field({
  label,
  value,
  onChange,
  required = false,
  hint,
  rows = 2,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  hint?: string;
  rows?: number;
}) {
  return (
    <label className="field">
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      <textarea
        aria-label={label}
        rows={rows}
        value={value}
        required={required}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}
function MediaPicker({
  manifest,
  onPick,
  onClose,
}: {
  manifest: Manifest;
  onPick: (m: Media) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    [files, setFiles] = useState<Media[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const opener = document.activeElement as HTMLElement;
    ref.current?.showModal();
    api<Media[]>("media")
      .then(setFiles)
      .catch((e) => setError(e.message));
    return () => {
      ref.current?.close();
      opener?.focus();
    };
  }, []);
  const seedFiles = Object.entries(manifest.images).map(([src, m]) => ({
    src,
    preview: src,
    name: m.label,
  }));
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      data.append("file", file);
      const added = await api<Media>("media", data);
      setFiles((v) => [added, ...v]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      className="media-dialog"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <header>
        <div>
          <h2>Выберите фотографию</h2>
          <p>JPEG, PNG или WebP · до 10 МБ и 12 Мп</p>
        </div>
        <button
          className="icon"
          aria-label="Закрыть медиатеку"
          onClick={onClose}
        >
          <X />
        </button>
      </header>
      <label className="upload">
        <Upload size={18} />
        {busy ? "Обрабатываем изображение…" : "Загрузить фотографию"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={(e) => void upload(e.target.files?.[0])}
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="media-grid">
        {[
          ...new Map(
            [...files, ...manifest.media, ...seedFiles].map((item) => [
              item.src,
              item,
            ]),
          ).values(),
        ].map((m, i) => (
          <button
            key={m.src + i}
            onClick={() => {
              onPick(m);
              onClose();
            }}
          >
            <img src={url(m.preview)} alt="" />
            <span>{m.name}</span>
          </button>
        ))}
      </div>
    </dialog>
  );
}
function RichField({
  block,
  onChange,
}: {
  block: NewsBlock;
  onChange: (b: NewsBlock) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  function wrap(before: string, after = before) {
    const el = ref.current!;
    const start = el.selectionStart,
      end = el.selectionEnd;
    const selected = block.text.slice(start, end) || "текст";
    onChange({
      ...block,
      text:
        block.text.slice(0, start) +
        before +
        selected +
        after +
        block.text.slice(end),
    });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + before.length,
        start + before.length + selected.length,
      );
    });
  }
  return (
    <div className="rich-field">
      <div className="format-toolbar">
        <label>
          Тип текста
          <select
            value={block.type}
            onChange={(e) =>
              onChange({ ...block, type: e.target.value as NewsBlock["type"] })
            }
          >
            <option value="paragraph">Абзац</option>
            <option value="heading">Подзаголовок</option>
            <option value="list">Список</option>
            <option value="quote">Цитата</option>
          </select>
        </label>
        <button aria-label="Выделить полужирным" onClick={() => wrap("**")}>
          <strong>Ж</strong>
        </button>
        <button aria-label="Выделить курсивом" onClick={() => wrap("*")}>
          <em>К</em>
        </button>
        <button onClick={() => wrap("[", "](https://example.com)")}>
          Ссылка
        </button>
      </div>
      <textarea
        ref={ref}
        rows={5}
        aria-label="Текст новости"
        value={block.text}
        onChange={(e) => onChange({ ...block, text: e.target.value })}
      />
      {block.type === "list" && <small>Каждый пункт с новой строки.</small>}
    </div>
  );
}
function slugify(value: string) {
  const chars: Record<string, string> = {
    а: "a",
    б: "b",
    в: "v",
    г: "g",
    д: "d",
    е: "e",
    ё: "e",
    ж: "zh",
    з: "z",
    и: "i",
    й: "y",
    к: "k",
    л: "l",
    м: "m",
    н: "n",
    о: "o",
    п: "p",
    р: "r",
    с: "s",
    т: "t",
    у: "u",
    ф: "f",
    х: "h",
    ц: "ts",
    ч: "ch",
    ш: "sh",
    щ: "sch",
    ъ: "",
    ы: "y",
    ь: "",
    э: "e",
    ю: "yu",
    я: "ya",
  };
  return [...value.toLowerCase()]
    .map((c) => chars[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 140);
}

function ConfirmPublication({
  action,
  busy,
  onCancel,
  onConfirm,
}: {
  action: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement;
    ref.current?.showModal();
    return () => {
      ref.current?.close();
      opener?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id="confirm-title">
        {action === "publish"
          ? "Опубликовать изменения?"
          : "Снять новость с публикации?"}
      </h2>
      <p>
        {action === "publish"
          ? "Сохранённый черновик станет виден посетителям сайта."
          : "Новость исчезнет из списка и будет недоступна по прежней ссылке."}
      </p>
      <div className="row-actions">
        <button autoFocus disabled={busy} onClick={onCancel}>
          Отмена
        </button>
        <button className="primary" disabled={busy} onClick={onConfirm}>
          {busy ? "Подождите…" : "Подтвердить"}
        </button>
      </div>
    </dialog>
  );
}
function Admin() {
  const [session, setSession] = useState<boolean | null>(null),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState("");
  const [manifest, setManifest] = useState<Manifest | null>(null),
    [contentDoc, setContentDoc] = useState<Doc<Content> | null>(null),
    [content, setContent] = useState<Content | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [accountingDirty, setAccountingDirty] = useState(false);
  const [section, setSection] = useState("pages"),
    [group, setGroup] = useState("Главная / Первый экран"),
    [search, setSearch] = useState("");
  const [newsList, setNewsList] = useState<Doc<News>[]>([]),
    [newsDoc, setNewsDoc] = useState<Doc<News> | null>(null),
    [news, setNews] = useState<News | null>(null);
  const [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [pick, setPick] = useState<((m: Media) => void) | null>(null),
    [confirmAction, setConfirmAction] = useState<string | null>(null),
    [history, setHistory] = useState(false);
  const [seoDoc, setSeoDoc] = useState<Doc<SeoData> | null>(null);
  const [seo, setSeo] = useState<SeoData | null>(null);
  const [seoPath, setSeoPath] = useState("/");
  const isAccounting = section === "orders" || section === "expenses";
  const current =
    isAccounting ? null : section === "settings" ? seoDoc : section === "news" ? newsDoc : contentDoc;
  const draft =
    section === "settings" ? seo : section === "news" ? news : content;
  const dirty = accountingDirty ||
    (!!current && JSON.stringify(current.draft) !== JSON.stringify(draft));
  useEffect(() => {
    if (isAccounting && !accountingDirty) setError("");
  }, [isAccounting, accountingDirty]);
  const unpublished =
    !!current &&
    JSON.stringify(current.draft) !== JSON.stringify(current.published);
  useEffect(() => {
    api<Session>("session")
      .then((v) => {
        token = v.csrf;
        setRole(v.role);
        if (v.role === "accountant") setSection("orders");
        setSession(v.authenticated);
      })
      .catch((e) => {
        setError(e.message);
        setSession(false);
      });
  }, []);
  async function load() {
    const [m, c, n, sd] = await Promise.all([
      api<Manifest>("manifest"),
      api<Doc<Content>>("documents/content"),
      api<Doc<News>[]>("admin/news"),
      api<Doc<SeoData>>("documents/seo"),
    ]);
    setSeoDoc(sd);
    setSeo(clone(sd.draft));
    setManifest(m);
    setContentDoc(c);
    setContent(clone(c.draft));
    setNewsList(n);
    setGroup("Главная / Первый экран");
  }
  useEffect(() => {
    if (session && (role === "superadmin" || role === "admin")) void load().catch((e) => setError(e.message));
  }, [session, role]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [section, newsDoc?.id]);
  useEffect(() => {
    const listener = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    addEventListener("beforeunload", listener);
    return () => removeEventListener("beforeunload", listener);
  }, [dirty]);
  function leave(action: () => void) {
    if (dirty) {
      setError(
        isAccounting ? "Сначала сохраните запись или отмените изменения в форме." : "Сначала сохраните черновик или отмените несохранённые изменения.",
      );
      return;
    }
    setError("");
    setNotice("");
    setHistory(false);
    action();
  }
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const v = await api<Session>("login", {
        username,
        password,
      });
      token = v.csrf;
      setPassword("");
      setRole(v.role);
      setSection(v.role === "accountant" ? "orders" : "pages");
      setSession(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function act(action: string, version?: number) {
    if (!current) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (
        action === "save" &&
        section !== "news" &&
        section !== "settings" &&
        content
      ) {
        for (const work of Object.values(content.prices)) {
          if (
            !Number.isSafeInteger(work.price) ||
            work.price < 0 ||
            work.price > MAX_PRICE
          )
            throw Error(
              `«${work.name}»: введите целую сумму от 0 до 100 000 000 ₽.`,
            );
        }
      }
      const result = await api<Doc>("documents/" + current.id, {
        action,
        revision: current.revision,
        ...(action === "save" ? { data: draft } : {}),
        ...(version ? { version } : {}),
      });
      if (section === "settings") {
        setSeoDoc(result as Doc<SeoData>);
        setSeo(clone(result.draft as SeoData));
      } else if (section === "news") {
        setNewsDoc(result as Doc<News>);
        setNews(clone(result.draft as News));
        setNewsList(await api("admin/news"));
      } else {
        setContentDoc(result as Doc<Content>);
        setContent(clone(result.draft as Content));
      }
      setNotice(
        action === "publish"
          ? "Опубликовано. Изменения видны после обновления сайта."
          : action === "unpublish"
            ? "Новость снята с публикации."
            : action === "restore"
              ? "Версия восстановлена в черновик. Проверьте её перед публикацией."
              : "Черновик сохранён. Посетители пока не видят изменения.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setConfirmAction(null);
    }
  }
  function changeContent(update: (c: Content) => void) {
    setError("");
    setContent((c) => {
      const next = clone(c!);
      update(next);
      return next;
    });
    setNotice("");
  }
  function changeNews(update: (n: News) => void) {
    setNews((n) => {
      const next = clone(n!);
      update(next);
      return next;
    });
    setNotice("");
  }
  async function openNews(id: string) {
    setBusy(true);
    setError("");
    try {
      const d = await api<Doc<News>>("documents/" + id);
      setNewsDoc(d);
      setNews(clone(d.draft));
      setHistory(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function createNews() {
    setBusy(true);
    setError("");
    try {
      const d = await api<Doc<News>>("admin/news", {});
      setNewsDoc(d);
      setNews(clone(d.draft));
      setNewsList(await api("admin/news"));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function preview() {
    if (!current) return;
    const raw =
      section === "settings"
        ? seoPath
        : section === "news"
          ? "/news/" + (news?.slug || "preview") + "/"
          : Object.values(manifest?.texts ?? {}).find((m) => m.group === group)
              ?.target || "/";
    const target = canonicalPath(
      raw.includes("#/") ? raw.slice(raw.indexOf("#") + 1) : raw,
    );
    window.open(
      target +
        (target.includes("?") ? "&" : "?") +
        "preview=" +
        encodeURIComponent(current.id),
      "_blank",
      "noopener,noreferrer",
    );
  }
  function move<T>(items: T[], index: number, direction: number) {
    const target = index + direction;
    if (target >= 0 && target < items.length)
      [items[index], items[target]] = [items[target], items[index]];
  }
  const cmsNavigation = [
    { id: "pages", name: "Тексты сайта", icon: FileText },
    { id: "prices", name: "Прайс-лист", icon: Banknote },
    { id: "photos", name: "Фотографии", icon: Image },
    { id: "news", name: "Новости", icon: Newspaper },
    { id: "settings", name: "SEO страниц", icon: Settings2 },
  ];
  const navigation = role === "accountant" ? [] : cmsNavigation;
  const canAccount = role === "superadmin" || role === "accountant";
  if (session === null)
    return (
      <div className="login">
        <p>Проверяем вход…</p>
      </div>
    );
  if (!session)
    return (
      <main className="login">
        <form onSubmit={login}>
          <img src="/media/admiral-wordmark.svg" alt="Адмирал" />
          <p className="eyebrow">Управление сайтом</p>
          <h1>Добро пожаловать</h1>
          <p>Войдите, чтобы изменить содержимое сайта.</p>
          <label className="field">
            <span>Логин</span>
            <input
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Пароль</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="primary" disabled={busy}>
            {busy ? "Входим…" : "Войти"}
          </button>
          <a href="/">Вернуться на сайт</a>
          <small>
            Если забыли пароль, обратитесь к администратору хостинга.
          </small>
        </form>
      </main>
    );
  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <a href="/" className="admin-brand">
          <img src="/media/admiral-wordmark.svg" alt="Адмирал" />
          <span>Управление сайтом</span>
        </a>
        <nav aria-label="Разделы админки">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={section === item.id ? "active" : ""}
              onClick={() =>
                leave(() => {
                  setSection(item.id);
                  if (item.id === "pages") setGroup("Главная / Первый экран");
                  if (item.id === "settings")
                    setGroup("Настройки / Поисковые системы");
                  setSearch("");
                })
              }
            >
              <item.icon size={19} />
              {item.name}
            </button>
          ))}
          {canAccount && <div className="accounting-nav"><p>Бухгалтерия</p>{[{ id: "orders", name: "Заказ-наряды" }, { id: "expenses", name: "Расходы" }].map(item => <button key={item.id} className={section === item.id ? "active" : ""} onClick={() => leave(() => setSection(item.id))}><Banknote size={19} />{item.name}</button>)}</div>}
        </nav>
        <div className="sidebar-bottom">
          <a href="/" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={17} />
            Открыть сайт
          </a>
          <button
            onClick={() =>
              leave(() => {
                void api("logout", {})
                  .then(() => location.reload())
                  .catch((e) => setError(e.message));
              })
            }
          >
            <LogOut size={17} />
            Выйти
          </button>
        </div>
      </aside>
      <main className="admin-main">
        <header className="workspace-header">
          <div>
            <p className="eyebrow">ТехЦентр Адмирал</p>
            <h1>{isAccounting ? "Бухгалтерия / " + (section === "orders" ? "Заказ-наряды" : "Расходы") : navigation.find((n) => n.id === section)?.name}</h1>
          </div>
          <span className={"status " + (dirty || unpublished ? "draft" : "")}>
            <span />
            {dirty
              ? "Есть несохранённые изменения"
              : unpublished
                ? "Есть неопубликованный черновик"
                : isAccounting ? "Данные сохраняются сразу" : "Изменения опубликованы"}
          </span>
        </header>
        {error && (
          <div className="notice error" role="alert">
            {error}
            <button onClick={() => setError("")} aria-label="Закрыть сообщение">
              <X size={16} />
            </button>
          </div>
        )}
        {notice && (
          <div className="notice success" role="status">
            <Check size={18} />
            {notice}
          </div>
        )}
        {isAccounting && canAccount ? (
          <Accounting kind={section as "orders" | "expenses"} request={api} onDirty={setAccountingDirty} />
        ) : !manifest || !content ? (
          <section className="panel">
            <p>Загружаем содержимое…</p>
            <button
              disabled={busy}
              onClick={() => void load().catch((e) => setError(e.message))}
            >
              Повторить загрузку
            </button>
          </section>
        ) : (
          <>
            {section === "pages" && (
              <>
                <p className="section-intro">
                  Выберите страницу и блок, который хотите изменить. Начните с
                  «Главная → Первый экран», чтобы поменять главный заголовок.
                </p>
                {section === "pages" && (
                  <nav className="page-picker" aria-label="Страницы сайта">
                    {[
                      "Главная",
                      "Услуги",
                      "О нас",
                      "Контакты",
                      "Калькулятор ТО",
                      "Новости",
                      "Шапка и подвал",
                      "Персональные данные",
                    ].map((page) => (
                      <button
                        key={page}
                        className={
                          group.startsWith(page + " / ") ? "selected" : ""
                        }
                        onClick={() => {
                          const first =
                            Object.values(manifest.texts).find(
                              (m) =>
                                m.page === page && m.block === "Первый экран",
                            ) ||
                            Object.values(manifest.texts).find(
                              (m) => m.page === page && m.editable,
                            );
                          if (first) setGroup(first.group);
                          setSearch("");
                        }}
                      >
                        {page}
                      </button>
                    ))}
                  </nav>
                )}
                <div className="filter-bar">
                  <label>
                    Блок страницы
                    <select
                      value={group}
                      onChange={(e) => setGroup(e.target.value)}
                    >
                      {[
                        ...new Set(
                          Object.values(manifest.texts)
                            .filter(
                              (v) =>
                                v.editable && v.page === group.split(" / ")[0],
                            )
                            .map((v) => v.group),
                        ),
                      ].map((g) => (
                        <option key={g} value={g}>
                          {g.split(" / ")[1]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Найти текст на этой странице
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Например, диагностика"
                    />
                  </label>
                </div>
                <div className="panel fields-panel">
                  {Object.entries(manifest.texts)
                    .filter(
                      ([id, m]) =>
                        m.editable &&
                        m.page === group.split(" / ")[0] &&
                        (search || m.group === group) &&
                        (!search ||
                          (m.label + " " + content.texts[id])
                            .toLowerCase()
                            .includes(search.toLowerCase())),
                    )
                    .map(([id, m]) => (
                      <Field
                        key={id}
                        label={m.label}
                        value={content.texts[id]}
                        rows={content.texts[id].length > 180 ? 4 : 2}
                        hint={
                          m.value.includes("{{price:")
                            ? "Вставка {{price:…}} подставляет актуальную цену. Сохраните её в тексте."
                            : m.help || (search ? m.block : undefined)
                        }
                        onChange={(v) =>
                          changeContent((c) => {
                            c.texts[id] = v;
                          })
                        }
                      />
                    ))}
                </div>
              </>
            )}
            {section === "settings" && seo && (
              <section className="panel fields-panel">
                <p>
                  Выберите страницу. Пустое поле использует автоматический
                  вариант. Title и Description не меняют видимый заголовок H1.
                  Новостные SEO-поля находятся в редакторе конкретной новости.
                </p>
                <label className="field">
                  <span>Страница и адрес</span>
                  <select
                    value={seoPath}
                    onChange={(e) => setSeoPath(e.target.value)}
                  >
                    {pageRoutes.map((r) => (
                      <option key={r.path} value={r.path}>
                        {r.label} — {r.path}
                      </option>
                    ))}
                  </select>
                </label>
                <p>
                  <a href={seoPath} target="_blank" rel="noreferrer">
                    Открыть страницу {seoPath}
                  </a>
                </p>
                {(["title", "description"] as const).map((field) => (
                  <Field
                    key={seoPath + field}
                    label={
                      field === "title"
                        ? "SEO Title — тег <title>"
                        : "SEO Description — метаописание"
                    }
                    value={seo[seoPath]?.[field] || ""}
                    rows={field === "title" ? 2 : 4}
                    hint={
                      "Автоматически: " +
                      (pageRoutes.find((r) => r.path === seoPath)?.[field] ||
                        "") +
                      " · Введено символов: " +
                      (seo[seoPath]?.[field].length || 0)
                    }
                    onChange={(v) => {
                      setError("");
                      setSeo((current) => ({
                        ...current!,
                        [seoPath]: { ...current![seoPath], [field]: v },
                      }));
                    }}
                  />
                ))}
              </section>
            )}
            {section === "prices" && (
              <>
                <p className="section-intro">
                  Стоимость работ в рублях. Изменения применятся к прайсу,
                  карточкам и калькулятору одновременно. Целые суммы от 0 до 100
                  000 000 ₽. Можно вставлять числа с пробелами, например 3 150.
                </p>
                <section className="panel price-table">
                  <div className="table-heading">
                    <span>Наименование работы</span>
                    <span>Цена от, ₽</span>
                  </div>
                  {Object.entries(content.prices).map(([id, work]) => (
                    <div className="price-row" key={id}>
                      <label className="sr-only" htmlFor={"name-" + id}>
                        Название работы
                      </label>
                      <input
                        id={"name-" + id}
                        value={work.name}
                        onChange={(e) =>
                          changeContent((c) => {
                            c.prices[id].name = e.target.value;
                          })
                        }
                      />
                      <PriceInput
                        id={id}
                        name={work.name}
                        value={work.price}
                        onChange={(price) =>
                          changeContent((c) => {
                            c.prices[id].price = price;
                          })
                        }
                      />
                    </div>
                  ))}
                </section>
              </>
            )}
            {section === "photos" && (
              <>
                <p className="section-intro">
                  Изображения автоматически оптимизируются. Меняйте порядок
                  стрелками; удаление из галереи не удаляет файл из сохранённых
                  версий.
                </p>
                {Object.entries(content.galleries).map(([branch, photos]) => (
                  <section className="panel gallery-editor" key={branch}>
                    <div className="panel-heading">
                      <h2>
                        {branch === "kiev" ? "Киевская" : "Гостиничный проезд"}
                      </h2>
                      <button
                        onClick={() =>
                          setPick(
                            () => (m: Media) =>
                              changeContent((c) => {
                                c.galleries[branch].push({
                                  name: "Фасад",
                                  src: m.src,
                                  preview: m.preview,
                                  alt: m.name,
                                });
                              }),
                          )
                        }
                      >
                        <Plus size={16} />
                        Добавить фото
                      </button>
                    </div>
                    {photos.map((photo, i) => (
                      <div className="photo-row" key={i}>
                        <img src={url(photo.preview)} alt="" />
                        <div>
                          <label className="field">
                            <span>Категория</span>
                            <select
                              value={photo.name}
                              onChange={(e) =>
                                changeContent((c) => {
                                  c.galleries[branch][i].name = e.target.value;
                                })
                              }
                            >
                              {["Фасад", "Ремзона", "Приёмка"].map((k) => (
                                <option key={k}>{k}</option>
                              ))}
                            </select>
                          </label>
                          <Field
                            label="Описание фотографии"
                            value={photo.alt}
                            onChange={(v) =>
                              changeContent((c) => {
                                c.galleries[branch][i].alt = v;
                              })
                            }
                          />
                          <div className="row-actions">
                            <button
                              onClick={() =>
                                setPick(
                                  () => (m: Media) =>
                                    changeContent((c) => {
                                      Object.assign(c.galleries[branch][i], {
                                        src: m.src,
                                        preview: m.preview,
                                      });
                                    }),
                                )
                              }
                            >
                              Заменить
                            </button>
                            <button
                              aria-label="Поднять фото"
                              disabled={i === 0}
                              onClick={() =>
                                changeContent((c) =>
                                  move(c.galleries[branch], i, -1),
                                )
                              }
                            >
                              <ChevronUp size={16} />
                            </button>
                            <button
                              aria-label="Опустить фото"
                              disabled={i === photos.length - 1}
                              onClick={() =>
                                changeContent((c) =>
                                  move(c.galleries[branch], i, 1),
                                )
                              }
                            >
                              <ChevronDown size={16} />
                            </button>
                            <button
                              disabled={photos.length === 1}
                              onClick={() =>
                                changeContent((c) => {
                                  c.galleries[branch].splice(i, 1);
                                })
                              }
                            >
                              Убрать из галереи
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </section>
                ))}
                <section className="panel">
                  <h2>Фотографии на страницах</h2>
                  <div className="image-slots">
                    {Object.entries(content.images).map(([slot, image]) => (
                      <div key={slot}>
                        <img src={url(image.src)} alt="" />
                        <Field
                          label={manifest.images[slot].label}
                          value={image.alt}
                          hint="Описание для посетителей с программой чтения с экрана."
                          onChange={(v) =>
                            changeContent((c) => {
                              c.images[slot].alt = v;
                            })
                          }
                        />
                        <button
                          onClick={() =>
                            setPick(
                              () => (m: Media) =>
                                changeContent((c) => {
                                  c.images[slot].src = m.src;
                                }),
                            )
                          }
                        >
                          Заменить фотографию
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}
            {section === "news" && (
              <>
                <div className="panel-heading">
                  <p className="section-intro">
                    Новости техцентра и выполненные работы.
                  </p>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => leave(() => void createNews())}
                  >
                    <Plus size={16} />
                    Новая новость
                  </button>
                </div>
                <div className="news-workspace">
                  <section className="panel news-list">
                    <h2>Все материалы</h2>
                    {!newsList.length && (
                      <p>Пока нет новостей. Создайте первый материал.</p>
                    )}
                    {newsList.map((n) => (
                      <button
                        key={n.id}
                        className={n.id === newsDoc?.id ? "selected" : ""}
                        onClick={() => leave(() => void openNews(n.id))}
                      >
                        <strong>{n.draft.title || "Без названия"}</strong>
                        <span>
                          {n.published ? "Опубликовано" : "Черновик"} ·{" "}
                          {n.draft.date}
                        </span>
                      </button>
                    ))}
                  </section>
                  {news && (
                    <section className="panel news-editor">
                      <Field
                        label="SEO Title новости"
                        value={news.seoTitle || ""}
                        hint="Пустое поле — название новости"
                        onChange={(v) =>
                          changeNews((n) => {
                            n.seoTitle = v;
                          })
                        }
                      />
                      <Field
                        label="SEO Description новости"
                        value={news.seoDescription || ""}
                        hint="Пустое поле — начало текста новости"
                        onChange={(v) =>
                          changeNews((n) => {
                            n.seoDescription = v;
                          })
                        }
                      />
                      <Field
                        label="Заголовок"
                        value={news.title}
                        required
                        onChange={(v) =>
                          changeNews((n) => {
                            if (
                              !newsDoc?.published &&
                              (!n.slug || n.slug === slugify(n.title))
                            )
                              n.slug = slugify(v);
                            n.title = v;
                          })
                        }
                      />
                      <label className="field">
                        <span>Ссылка на новость</span>
                        <div className="news-link-input">
                          <span>/news/</span>
                          <input
                            aria-label="Ссылка на новость"
                            placeholder="Заполнится из заголовка"
                            value={news.slug}
                            required
                            onChange={(e) => {
                              const value = e.target.value;
                              changeNews((n) => {
                                n.slug = value;
                              });
                            }}
                          />
                        </div>
                        <small>
                          {newsDoc?.published
                            ? "Это ссылка, по которой читатели открывают статью. После публикации сохраните её, чтобы старые ссылки работали."
                            : "Создаётся автоматически из заголовка. При желании можно изменить: латинские буквы, цифры и дефисы."}
                        </small>
                      </label>
                      <label className="field">
                        <span>Дата</span>
                        <input
                          type="date"
                          value={news.date}
                          onChange={(e) =>
                            changeNews((n) => {
                              n.date = e.target.value;
                            })
                          }
                        />
                      </label>
                      <div className="cover-editor">
                        {news.cover && <img src={url(news.cover)} alt="" />}
                        <button
                          onClick={() =>
                            setPick(
                              () => (m: Media) =>
                                changeNews((n) => {
                                  n.cover = m.src;
                                  n.coverAlt = n.coverAlt || m.name;
                                }),
                            )
                          }
                        >
                          {news.cover ? "Заменить обложку" : "Выбрать обложку"}
                        </button>
                      </div>
                      <Field
                        label="Описание обложки"
                        value={news.coverAlt}
                        required
                        onChange={(v) =>
                          changeNews((n) => {
                            n.coverAlt = v;
                          })
                        }
                      />
                      <h2>Текст материала</h2>
                      <small>
                        Полужирный текст, курсив и HTTPS-ссылки доступны в
                        панели форматирования. HTML не выполняется.
                      </small>
                      {news.blocks.map((block, i) => (
                        <div className="block-editor" key={i}>
                          <RichField
                            block={block}
                            onChange={(b) =>
                              changeNews((n) => {
                                n.blocks[i] = b;
                              })
                            }
                          />
                          <div className="row-actions">
                            <button
                              disabled={i === 0}
                              aria-label="Поднять текст"
                              onClick={() =>
                                changeNews((n) => move(n.blocks, i, -1))
                              }
                            >
                              <ChevronUp size={16} />
                            </button>
                            <button
                              disabled={i === news.blocks.length - 1}
                              aria-label="Опустить текст"
                              onClick={() =>
                                changeNews((n) => move(n.blocks, i, 1))
                              }
                            >
                              <ChevronDown size={16} />
                            </button>
                            <button
                              onClick={() =>
                                changeNews((n) => {
                                  n.blocks.splice(i, 1);
                                })
                              }
                            >
                              Убрать абзац
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() =>
                          changeNews((n) => {
                            n.blocks.push({ type: "paragraph", text: "" });
                          })
                        }
                      >
                        <Plus size={16} />
                        Добавить абзац
                      </button>
                      <h2>Фотографии к материалу</h2>
                      {news.gallery.map((photo, i) => (
                        <div className="news-photo" key={i}>
                          <img src={url(photo.src)} alt="" />
                          <Field
                            label="Подпись и описание"
                            value={photo.alt}
                            onChange={(v) =>
                              changeNews((n) => {
                                n.gallery[i].alt = v;
                              })
                            }
                          />
                          <button
                            onClick={() =>
                              changeNews((n) => {
                                n.gallery.splice(i, 1);
                              })
                            }
                          >
                            Убрать фото
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() =>
                          setPick(
                            () => (m: Media) =>
                              changeNews((n) => {
                                n.gallery.push({ src: m.src, alt: m.name });
                              }),
                          )
                        }
                      >
                        <Plus size={16} />
                        Добавить фото
                      </button>
                      <Field
                        label="Ссылка на видео"
                        value={news.video}
                        hint="YouTube, Rutube, VK Видео или Vimeo. Видео откроется по ссылке."
                        onChange={(v) =>
                          changeNews((n) => {
                            n.video = v;
                          })
                        }
                      />
                    </section>
                  )}
                </div>
              </>
            )}
            {current && draft && (
              <footer className="publication-bar">
                <div>
                  <strong>
                    {section === "news"
                      ? "Публикация новости"
                      : section === "settings"
                        ? "Публикация SEO"
                        : "Публикация содержимого сайта"}
                  </strong>
                  <small>
                    {section === "news"
                      ? "Публикуется только выбранная новость."
                      : section === "settings"
                        ? "SEO публикуется отдельно от текстов и цен."
                        : "Тексты, цены и фотографии публикуются вместе."}
                  </small>
                </div>
                <div className="publication-actions">
                  <button disabled={busy} onClick={() => setHistory(!history)}>
                    История
                  </button>
                  {dirty && (
                    <button
                      disabled={busy}
                      onClick={() => {
                        if (section === "settings")
                          setSeo(clone(seoDoc!.draft));
                        else if (section === "news")
                          setNews(clone(newsDoc!.draft));
                        else setContent(clone(contentDoc!.draft));
                        setError("");
                      }}
                    >
                      Отменить правки
                    </button>
                  )}
                  <button
                    disabled={busy || !dirty}
                    onClick={() => void act("save")}
                  >
                    Сохранить черновик
                  </button>
                  <button disabled={busy || dirty} onClick={preview}>
                    Предпросмотр <ExternalLink size={14} />
                  </button>
                  {section === "news" && current.published && (
                    <button
                      disabled={busy || dirty}
                      onClick={() => setConfirmAction("unpublish")}
                    >
                      Снять с публикации
                    </button>
                  )}
                  <button
                    className="primary"
                    disabled={busy || dirty || !unpublished}
                    onClick={() => setConfirmAction("publish")}
                  >
                    {busy ? "Подождите…" : "Опубликовать"}
                  </button>
                </div>
                {dirty && (
                  <small className="save-hint">
                    Для предпросмотра и публикации сначала сохраните черновик.
                  </small>
                )}
              </footer>
            )}
            {history && current && (
              <section className="panel history-panel">
                <h2>История публикаций</h2>
                <p>
                  Восстановление создаёт черновик. Посетители увидят его только
                  после публикации.
                </p>
                {current.history.map((v) => (
                  <div key={v.revision}>
                    <time>
                      {new Date(v.created_at).toLocaleString("ru-RU")}
                    </time>
                    <button
                      disabled={busy || dirty}
                      onClick={() => void act("restore", v.revision)}
                    >
                      Восстановить в черновик
                    </button>
                  </div>
                ))}
              </section>
            )}
          </>
        )}
        {pick && manifest && (
          <MediaPicker
            manifest={manifest}
            onPick={pick}
            onClose={() => setPick(null)}
          />
        )}
        {confirmAction && (
          <ConfirmPublication
            action={confirmAction}
            busy={busy}
            onCancel={() => setConfirmAction(null)}
            onConfirm={() => void act(confirmAction)}
          />
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<Admin />);
