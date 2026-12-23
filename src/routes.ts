export type SeoEntry = { title: string; description: string };
export type SeoData = Record<string, SeoEntry>;
export const pageRoutes = [
  {
    path: "/",
    legacy: "/",
    label: "Главная",
    title: "Ремонт и обслуживание Mercedes-Benz в Москве — Адмирал",
    description:
      "Техцентр Адмирал: ремонт и обслуживание Mercedes-Benz с 1999 года. Киевская, 14 и Гостиничный проезд, 10А, стр. 1. Запись по телефону +7 (495) 885-65-80.",
  },
  {
    path: "/services/",
    legacy: "/services",
    label: "Все услуги",
    title: "Услуги и цены на ремонт Mercedes-Benz — Адмирал",
    description:
      "Диагностика, ТО и ремонт Mercedes-Benz в Москве. Перечень услуг и стоимость работ техцентра Адмирал. Согласуем ремонт до начала работ.",
  },
  ...[
    ["diagnostics", "diagnostics", "Компьютерная диагностика"],
    ["maintenance", "to-mercedes", "Техническое обслуживание"],
    ["engine", "engine", "Ремонт двигателя"],
    ["transmission", "remont-akpp", "Ремонт трансмиссии"],
    ["suspension", "suspension", "Ходовая и тормоза"],
    ["electrics", "electrics", "Электрика"],
    ["body", "body", "Кузовной ремонт"],
    ["climate", "climate", "Климат-контроль"],
    ["retrofit", "retrofit", "Дооснащение"],
    ["detailing", "detailing", "Детейлинг"],
  ].map(([id, slug, label]) => ({
    path: `/services/${slug}/`,
    legacy: `/services/${id}`,
    id,
    label,
    title: `${label} Mercedes-Benz в Москве — Адмирал`,
    description: `${label} Mercedes-Benz в техцентре Адмирал в Москве. Диагностика по симптомам, согласование стоимости и объёма работ. Два техцентра: Киевская и Гостиничный проезд.`,
  })),
  ...[
    [
      "about",
      "О нас",
      "Техцентр Адмирал — обслуживание Mercedes-Benz с 1999 года",
      "Независимый специализированный техцентр Mercedes-Benz в Москве. История, команда и два адреса сервиса Адмирал.",
    ],
    [
      "contacts",
      "Контакты",
      "Контакты техцентра Адмирал в Москве",
      "Адреса, телефоны и режим работы Адмирал: Киевская, 14 и Гостиничный проезд, 10А, стр. 1. Ежедневно с 09:00 до 20:00.",
    ],
    [
      "maintenance-cost",
      "Калькулятор ТО",
      "Рассчитать стоимость ТО Mercedes-Benz — Адмирал",
      "Предварительный расчёт стоимости технического обслуживания Mercedes-Benz. Выберите работы и уточните итоговую стоимость в техцентре Адмирал.",
    ],
    [
      "news",
      "Новости",
      "Новости и работы техцентра Адмирал",
      "Новости, выполненные работы и материалы о ремонте и обслуживании Mercedes-Benz в техцентре Адмирал.",
    ],
    [
      "privacy",
      "Персональные данные",
      "Политика обработки персональных данных — Адмирал",
      "Цели, основания и порядок обработки персональных данных посетителей сайта техцентра Адмирал. Контакты оператора и права посетителя.",
    ],
    [
      "terms",
      "Пользовательское соглашение",
      "Пользовательское соглашение — Адмирал",
      "Правила использования сайта, информация об услугах и условиях записи в техцентр Адмирал.",
    ],
    [
      "cookies",
      "Cookies",
      "Cookies и внешние сервисы — Адмирал",
      "Управление разрешениями на Яндекс Карты и Яндекс Метрику. Необходимые cookies и правила обработки технических данных.",
    ],
    [
      "requisites",
      "Реквизиты",
      "Реквизиты исполнителя — Адмирал",
      "Реквизиты ИП Ташматова Ибрагима Абдрахмановича, ИНН, ОГРНИП и контакты исполнителя услуг техцентра Адмирал.",
    ],
  ].map(([slug, label, title, description]) => ({
    path: `/${slug}/`,
    legacy: `/${slug}`,
    label,
    title,
    description,
  })),
];
export function canonicalPath(input: string): string {
  const [path, query] = input.replace(/^#/, "").split("?");
  const route = pageRoutes.find(
    (r) =>
      r.path === path ||
      r.legacy === path.replace(/\/$/, "") ||
      r.legacy + "/" === path,
  );
  const normalized =
    route?.path ?? (path === "/" ? "/" : path.replace(/\/$/, "") + "/");
  return normalized + (query ? "?" + query : "");
}
export function internalPath(input: string): string {
  const [path, query] = canonicalPath(input).split("?");
  const legacy =
    pageRoutes.find((r) => r.path === path)?.legacy ?? path.replace(/\/$/, "");
  return legacy + (query ? "?" + query : "");
}
export function defaultSeo(): SeoData {
  return Object.fromEntries(
    pageRoutes.map((r) => [r.path, { title: "", description: "" }]),
  );
}
export function applySeo(path: string, values: SeoData) {
  const canonical = canonicalPath(path).split("?")[0];
  const route = pageRoutes.find((r) => r.path === canonical);
  if (!route) return;
  const entry = values[canonical];
  document.title = entry?.title.trim() || route.title;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", entry?.description.trim() || route.description);
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.append(link);
  }
  link.href = "https://mercedes-admiral.com" + canonical;
}
