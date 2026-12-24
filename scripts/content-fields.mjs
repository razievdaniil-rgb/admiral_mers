import ts from "typescript";
const services = {
  diagnostics: "Диагностика",
  maintenance: "Техническое обслуживание",
  engine: "Двигатель",
  transmission: "Трансмиссия",
  suspension: "Ходовая и тормоза",
  electrics: "Электрика",
  body: "Кузов",
  climate: "Климат-контроль",
  retrofit: "Дооснащение",
  detailing: "Детейлинг",
};
const functions = {
  Logo: ["Шапка и подвал", "Логотип и подпись"],
  Header: ["Шапка и подвал", "Шапка и меню"],
  Footer: ["Шапка и подвал", "Подвал"],
  ServicesPage: ["Услуги", "Общий список услуг"],
  ServicePage: ["Услуги", "Общие блоки страницы услуги"],
  AboutPage: ["О нас", "Заголовок страницы"],
  ContactsPage: ["Контакты", "Заголовок и описание"],
  BranchCards: ["Контакты", "Карточки филиалов"],
  Map: ["Контакты", "Карта"],
  Privacy: ["Персональные данные", "Текст страницы"],
  CTA: ["Шапка и подвал", "Блок связи"],
  ModelCatalog: ["Главная", "Каталог автомобилей"],
};
export function describeText(file, node, value, id) {
  let page = "Настройки",
    block = "Подписи интерфейса",
    label = "",
    help = "",
    editable = true;
  const ancestors = [];
  for (let p = node.parent; p; p = p.parent) ancestors.push(p);
  const fn = ancestors.find((p) => ts.isFunctionDeclaration(p));
  const functionName = fn?.name?.text;
  const attr = ancestors.find((p) => ts.isJsxAttribute(p));
  const attribute = attr?.name.getText();
  const section = ancestors.find(
    (p) =>
      ts.isJsxElement(p) && p.openingElement.tagName.getText() === "section",
  );
  const cls =
    section?.openingElement.attributes.properties.find(
      (p) => ts.isJsxAttribute(p) && p.name.getText() === "className",
    )?.initializer?.text || "";
  const property = ancestors
    .find((p) => ts.isPropertyAssignment(p))
    ?.name.getText()
    .replaceAll('"', "");
  let service = "";
  for (const p of ancestors) {
    if (ts.isPropertyAssignment(p) && services[p.name.getText()]) {
      service = p.name.getText();
      break;
    }
    if (ts.isObjectLiteralExpression(p)) {
      const item = p.properties.find(
        (q) => ts.isPropertyAssignment(q) && q.name.getText() === "id",
      );
      if (
        item &&
        ts.isStringLiteral(item.initializer) &&
        services[item.initializer.text]
      ) {
        service = item.initializer.text;
        break;
      }
    }
  }
  if (file === "main.tsx" && functions[functionName])
    [page, block] = functions[functionName];
  if (
    file === "main.tsx" &&
    ancestors.some(
      (p) => ts.isVariableDeclaration(p) && p.name.getText() === "nav",
    )
  )
    [page, block] = ["Шапка и подвал", "Пункты меню"];
  if (file === "figma-sections.tsx") {
    page = functionName === "FigmaTimeline" ? "О нас" : "Главная";
    block =
      functionName === "FigmaTimeline" ? "История техцентра" : "Преимущества";
    const blocks = {
      "service-hero": "Первый экран",
      "figma-about": "О техцентре",
      "figma-comfort": "Комфорт и зона ожидания",
      "figma-services": "Направления ремонта",
      "figma-final-cta": "Финальный блок связи",
    };
    for (const [name, title] of Object.entries(blocks))
      if (cls.includes(name)) block = title;
    if (
      ancestors.some(
        (p) =>
          ts.isJsxElement(p) &&
          p.openingElement.attributes.properties.some(
            (a) =>
              ts.isJsxAttribute(a) &&
              a.name.getText() === "className" &&
              a.initializer?.text === "service-hero-copy",
          ),
      )
    )
      block = "Первый экран";
  }
  const defaults = {
    "about-film.tsx": ["Главная", "История техцентра"],
    "team.tsx": ["О нас", "Команда"],
    "branch-showcase.tsx": ["Контакты", "Галереи филиалов"],
    "maintenance-calculator.tsx": ["Калькулятор ТО", "Заголовок и пояснения"],
    "price-list.tsx": ["Услуги", "Прайс и пояснения"],
    "smooth-catalog.tsx": ["Главная", "Каталог автомобилей"],
    "hero-service-hotspots.tsx": ["Главная", "Узлы автомобиля"],
    "service-unit-details.tsx": ["Услуги", "Описание узлов"],
    "news.tsx": ["Новости", "Заголовки раздела"],
    "contact.tsx": ["Контакты", "Телефон и мессенджеры"],
  };
  if (defaults[file]) [page, block] = defaults[file];
  if (file === "data.ts") {
    if (service) {
      [page, block] = ["Услуги", services[service]];
      if (["intro", "works"].includes(property)) editable = false;
    } else if (
      ancestors.some(
        (p) => ts.isVariableDeclaration(p) && p.name.getText() === "history",
      )
    )
      [page, block] = ["О нас", "Этапы истории"];
    else if (
      ancestors.some(
        (p) => ts.isVariableDeclaration(p) && p.name.getText() === "models",
      )
    )
      [page, block] = ["Главная", "Названия автомобилей"];
    else if (
      ancestors.some(
        (p) => ts.isVariableDeclaration(p) && p.name.getText() === "commonFaq",
      )
    )
      [page, block] = ["Услуги", "Общие вопросы и ответы"];
    else [page, block] = ["Контакты", "Адреса и график работы"];
  }
  if (file === "service-content.ts")
    [page, block] = ["Услуги", services[service] || "Описание услуг"];
  if (
    attribute?.startsWith("aria-") ||
    attribute === "placeholder" ||
    [
      "car-assembly.tsx",
      "vehicle-inspector.tsx",
      "category-modal.tsx",
      "xray-image.tsx",
    ].includes(file)
  )
    [page, block] = ["Настройки", "Подписи кнопок и доступность"];
  if (file === "main.tsx" && functionName === "App")
    [page, block] = ["Настройки", "Заголовки вкладок и страница ошибки"];
  const semantic = {
    intro: "Краткое описание",
    title: "Заголовок",
    short: "Название в карточке",
    description: "Описание",
    body: "Текст блока",
    explanation: "Подробное описание",
    preparation: "Как подготовиться к визиту",
    works: "Перечень работ",
    symptoms: "Когда обратиться",
    faq: "Вопросы и ответы",
    address: "Полный адрес",
    note: "Описание филиала",
    name: "Название",
    label: "Подпись",
    imageAlt: "Описание фотографии",
    alt: "Описание фотографии",
    tasks: "Задачи сотрудника",
    subtitle: "Подзаголовок",
    text: "Текст блока",
  };
  label = semantic[property] || "";
  const heading = ancestors.find(
    (p) =>
      ts.isJsxElement(p) && /^h[1-3]$/.test(p.openingElement.tagName.getText()),
  );
  if (heading)
    label =
      heading.openingElement.tagName.getText() === "h1"
        ? "Главный заголовок"
        : "Заголовок блока";
  if (!label) label = value.trim().length < 55 ? value.trim() : "Текст блока";
  if (attribute === "alt") label = "Описание фотографии";
  if (id === "figma-sections.f56ec1c042") {
    page = "Главная";
    block = "Первый экран";
    label = "Главный заголовок";
    help =
      "Текст над автомобилем. Название Mercedes-Benz выводится отдельной строкой.";
  }
  if (id === "figma-sections.780059759f") {
    page = "Главная";
    block = "Первый экран";
    label = "Описание под заголовком";
  }
  if (id === "contacts.phone") label = "Телефон техцентра";
  if (id === "contacts.telegram") label = "Ссылка на Telegram";
  if (id === "contacts.whatsapp") label = "Ссылка на WhatsApp";
  const targets = {
    Главная: "/#/",
    "О нас": "/#/about",
    Контакты: "/#/contacts",
    "Калькулятор ТО": "/#/maintenance-cost",
    Новости: "/news",
    "Персональные данные": "/#/privacy",
  };
  const target =
    page === "Услуги"
      ? `/#/services${service ? "/" + service : ""}`
      : targets[page] || "/#/";
  return {
    page,
    block,
    group: `${page} / ${block}`,
    label,
    help,
    editable,
    target,
  };
}
