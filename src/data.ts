import { text } from "./cms";
import { serviceContent } from "./service-content";

export const phone = text("contacts.phone", "+7 (495) 885-65-80");
export const telephone = `tel:${phone.replace(/[^+0-9]/g, "")}`;
export const opening = new Date("2026-11-15T00:00:00+03:00");
export const branches = [
  {
    id: "kiev",
    name: text("data.a30f4ef421", "Киевская"),
    address: text("data.e0850a775c", "Москва, улица Киевская, 14"),
    short: text("data.1038e0b72d", "Киевская, 14"),
    coords: [37.5586, 55.7427],
    label: text("data.48b361d466", "Наш основной техцентр"),
    note: text(
      "data.4c8d5b6c69",
      "Обслуживание и ремонт в привычном для Вас месте.",
    ),
    new: false,
  },
  {
    id: "hotel",
    name: text("data.a9346b0068", "Гостиничный проезд"),
    address: text(
      "data.5fbc314fb0",
      "Москва, Гостиничный проезд, 10А, строение 1",
    ),
    short: text("data.3de8392541", "Гостиничный проезд, 10А, стр. 1"),
    coords: [37.576763, 55.846965],
    label: text("data.d6723fa996", "Вторая глава нашей истории"),
    note: text(
      "data.bc8db39f61",
      "Ещё один адрес. Та же команда и подход к Вашему Mercedes.",
    ),
    new: true,
  },
];
export function branchStatus(isNew: boolean) {
  return isNew && new Date() < opening
    ? text("data.1bee34b626", "Открытие 15 ноября")
    : text("data.5904c93073", "Ежедневно · 09:00–20:00");
}
export function mapLink(address: string) {
  return `https://yandex.ru/maps/?mode=routes&rtext=~${encodeURIComponent(address)}&rtt=auto`;
}
export type Model = {
  id: string;
  name: string;
  kind: string;
  generations: string[];
};
export const models: Model[] = [
  {
    id: "sl",
    name: "SL",
    kind: text("data.3ac84a0522", "Родстер"),
    generations: ["R129", "R230", "R231", "R232"],
  },
  {
    id: "slk",
    name: "SLK / SLC",
    kind: text("data.afd679cd3f", "Родстер"),
    generations: ["R170", "R171", "R172"],
  },
  {
    id: "a",
    name: text("data.ee14860f6b", "A-Класс"),
    kind: text("data.5b33003a92", "Компактный"),
    generations: ["W168", "W169", "W176", "W177"],
  },
  {
    id: "b",
    name: text("data.5909daa6fb", "B-Класс"),
    kind: text("data.22fc91dc87", "Компактвэн"),
    generations: ["W245", "W246", "W247"],
  },
  {
    id: "c",
    name: text("data.10f15d8a9d", "C-Класс"),
    kind: text("data.96a1a93e19", "Седан / универсал"),
    generations: ["W202", "W203", "W204", "W205", "W206"],
  },
  {
    id: "cla",
    name: "CLA",
    kind: text("data.2f1223e950", "Четырёхдверное купе"),
    generations: ["C117", "C118"],
  },
  {
    id: "cls",
    name: "CLS",
    kind: text("data.4c3aada37c", "Четырёхдверное купе"),
    generations: ["C219", "C218", "C257"],
  },
  {
    id: "e",
    name: text("data.1acc01f346", "E-Класс"),
    kind: text("data.af027c99e4", "Седан / универсал"),
    generations: ["W124", "W210", "W211", "W212", "W213", "W214"],
  },
  {
    id: "s",
    name: text("data.7de25656de", "S-Класс"),
    kind: text("data.740c59b884", "Представительский седан"),
    generations: ["W140", "W220", "W221", "W222", "W223"],
  },
  {
    id: "gla",
    name: "GLA",
    kind: text("data.aabe8732aa", "Компактный кроссовер"),
    generations: ["X156", "H247"],
  },
  {
    id: "glb",
    name: "GLB",
    kind: text("data.af03a51e58", "Кроссовер"),
    generations: ["X247"],
  },
  {
    id: "glc",
    name: "GLC / GLK",
    kind: text("data.5ee36f4005", "Кроссовер"),
    generations: ["X204 (GLK)", "X253 (GLC)", "X254 (GLC)"],
  },
  {
    id: "gle",
    name: "GLE / ML",
    kind: text("data.e2a424edff", "Внедорожник"),
    generations: ["W163 (ML)", "W164 (ML)", "W166 (ML / GLE)", "V167 (GLE)"],
  },
  {
    id: "gls",
    name: "GLS / GL",
    kind: text("data.8a15fadc48", "Полноразмерный внедорожник"),
    generations: ["X164 (GL)", "X166 (GL / GLS)", "X167 (GLS)"],
  },
  {
    id: "g",
    name: text("data.271940834e", "G-Класс"),
    kind: text("data.0d46ebf59e", "Внедорожник"),
    generations: ["W460", "W461", "W463"],
  },
  {
    id: "v",
    name: text("data.7ddc737423", "V-Класс / Vito"),
    kind: text("data.d7e1edcac4", "Минивэн"),
    generations: ["W638", "W639", "W447"],
  },
  {
    id: "sprinter",
    name: "Sprinter",
    kind: text("data.a762afde67", "Коммерческий транспорт"),
    generations: ["W901–W905", "W906", "W907 / W910"],
  },
];
export type Service = {
  id: string;
  title: string;
  short: string;
  intro: string;
  works: string[];
  icon: string;
  image: string;
  imageAlt: string;
  faq: [string, string][];
};
const commonFaq: [string, string][] = [
  [
    text("data.651f3931aa", "Как узнать стоимость?"),
    text(
      "data.a6266efa66",
      "В разделе услуг есть прайс с поиском. Запчасти оплачиваются отдельно. Итоговую стоимость согласуем с Вами до начала ремонта.",
    ),
  ],
  [
    text("data.6c97aad35e", "Нужно ли записываться заранее?"),
    text(
      "data.e0b1056a9c",
      "Да, предварительная запись поможет выбрать удобное время и нужного специалиста. Позвоните в техцентр.",
    ),
  ],
  [
    text("data.f6fea6270c", "Что взять с собой?"),
    text(
      "data.75d93dbee6",
      "Подготовьте документы на автомобиль и, если сохранились, историю обслуживания. VIN поможет точнее определить комплектацию.",
    ),
  ],
];
function enrichService(service: Service): Service {
  const content = serviceContent[service.id];
  return content
    ? {
        ...service,
        intro: content.intro,
        works: content.works,
        faq: [...content.faq, ...service.faq],
      }
    : service;
}
const baseServices: Service[] = [
  {
    id: "diagnostics",
    image: "media/280-imgRectangle11.webp",
    imageAlt: text(
      "data.c9a627fbae",
      "Специалисты проверяют автомобиль с диагностическим оборудованием",
    ),
    title: text("data.6bb731a800", "Компьютерная диагностика"),
    short: text("data.3da8c7b2f0", "Диагностика"),
    icon: "scan",
    intro: text(
      "data.28319e6085",
      "Разбираемся в причине, а не просто стираем ошибку. Начинаем с Ваших наблюдений и проверки автомобиля.",
    ),
    works: [
      text("data.c51f4d33c1", "Считывание ошибок электронных блоков"),
      text("data.36ac58bc96", "Проверка текущих параметров"),
      text("data.dcbff8f66d", "Поиск причины неисправности"),
      text("data.818a291377", "Обсуждение результатов и дальнейших действий"),
    ],
    faq: [
      [
        text("data.a815067c3d", "Сколько стоит компьютерная диагностика?"),
        text(
          "data.e2955c25a1",
          "Компьютерная диагностика Xentry — от 3 700 ₽ за работу. Дополнительные проверки и их стоимость согласуем с Вами заранее.",
        ),
      ],
      ...commonFaq,
    ],
  },
  {
    id: "maintenance",
    image: "media/services/maintenance.webp",
    imageAlt: text(
      "data.9934db2d90",
      "Замена масла и фильтра в двигателе Mercedes-Benz",
    ),
    title: text("data.b1627623a7", "Техническое обслуживание"),
    short: text("data.4429da7081", "Техническое обслуживание"),
    icon: "wrench",
    intro: text(
      "data.ec5ed4cd5e",
      "Регулярный уход с учётом состояния, пробега и истории именно Вашего Mercedes-Benz.",
    ),
    works: [
      text("data.1e391c412e", "Замена масла и фильтров"),
      text("data.bcd7dddaf9", "Осмотр основных узлов"),
      text("data.b903eceaae", "Проверка эксплуатационных жидкостей"),
      text("data.8b013b1be6", "Планирование следующего обслуживания"),
    ],
    faq: commonFaq,
  },
  {
    id: "engine",
    image: "media/services/engine.webp",
    imageAlt: text(
      "data.748595a869",
      "Работа с разобранной головкой блока и механизмом двигателя",
    ),
    title: text("data.08ca8b0156", "Двигатель и трансмиссия"),
    short: text("data.70d0c93f75", "Двигатель и трансмиссия"),
    icon: "engine",
    intro: text(
      "data.c069c53811",
      "От поиска постороннего звука до ремонта агрегата. Объём вмешательства определяем после диагностики.",
    ),
    works: [
      text("data.c9a70fe6cd", "Диагностика двигателя"),
      text("data.afcbb3a0b0", "Проверка систем охлаждения и питания"),
      text("data.32ff847955", "Диагностика и обслуживание трансмиссии"),
      text("data.db64795517", "Ремонт по согласованному перечню"),
    ],
    faq: commonFaq,
  },
  {
    id: "suspension",
    image: "media/services/suspension.webp",
    imageAlt: text(
      "data.ea6dfc7c35",
      "Обслуживание тормозного диска и элементов подвески",
    ),
    title: text("data.e50271b2ab", "Ходовая и тормозная система"),
    short: text("data.f02f814830", "Ходовая и тормоза"),
    icon: "disc",
    intro: text(
      "data.8454508fb3",
      "Комфорт, точность управления и уверенное торможение начинаются с исправной ходовой.",
    ),
    works: [
      text("data.1ff474b06c", "Диагностика подвески"),
      text("data.e5ae436f9a", "Проверка тормозной системы"),
      text("data.d769757046", "Ремонт элементов ходовой"),
      text("data.bbc9488202", "Проверка рулевого управления"),
    ],
    faq: commonFaq,
  },
  {
    id: "electrics",
    image: "media/services/electrics.webp",
    imageAlt: text(
      "data.9e6c26757e",
      "Проверка проводки автомобиля мультиметром",
    ),
    title: text("data.e7bf10c44f", "Электрика"),
    short: text("data.22c670b196", "Электрика"),
    icon: "bolt",
    intro: text(
      "data.acd44c4cd3",
      "Находим связь между симптомом, проводкой и электронными системами автомобиля.",
    ),
    works: [
      text("data.10af234996", "Поиск электрических неисправностей"),
      text("data.46d4b8ad70", "Проверка проводки и соединений"),
      text("data.08d521440e", "Диагностика электронных блоков"),
      text("data.1498a27661", "Проверка систем комфорта"),
    ],
    faq: commonFaq,
  },
  {
    id: "body",
    image: "media/services/body.webp",
    imageAlt: text(
      "data.449bd374c8",
      "Восстановление металлической кузовной панели",
    ),
    title: text("data.46e3af8acb", "Кузовной ремонт"),
    short: text("data.fcb55bd7a8", "Кузов"),
    icon: "car",
    intro: text(
      "data.54a91e5d88",
      "Осматриваем повреждения кузова и согласуем восстановление деталей и покрытия.",
    ),
    works: [
      text("data.6dc32ae01e", "Осмотр кузова и оценка работ"),
      text("data.c9bf201844", "Кузовной ремонт"),
      text("data.2da680724b", "Восстановление кузовных деталей"),
      text("data.5826126bc3", "Восстановление лакокрасочного покрытия"),
    ],
    faq: commonFaq,
  },
  {
    id: "retrofit",
    image: "media/services/retrofit.webp",
    imageAlt: text(
      "data.8aafdc7139",
      "Установка электронного оборудования в салоне автомобиля",
    ),
    title: text("data.10e61d185a", "Дооснащение Mercedes-Benz"),
    short: text("data.e15ebcc90b", "Дооснащение"),
    icon: "settings",
    intro: text(
      "data.957d334103",
      "Обсуждаем желаемые функции и проверяем возможность установки под конкретный автомобиль.",
    ),
    works: [
      text("data.f60dfcd2ab", "Подбор вариантов дооснащения"),
      text("data.79c56d5769", "Проверка совместимости по VIN"),
      text("data.a40c943151", "Установка согласованного оборудования"),
      text("data.196499f197", "Настройка и проверка функций"),
    ],
    faq: commonFaq,
  },
  {
    id: "detailing",
    image: "media/services/detailing.webp",
    imageAlt: text(
      "data.aee98c562f",
      "Машинная полировка лакокрасочного покрытия",
    ),
    title: text("data.13b92326ae", "Детейлинг"),
    short: text("data.575247f7b8", "Детейлинг"),
    icon: "sparkles",
    intro: text(
      "data.21cce305b2",
      "Внимание к поверхностям и деталям, из которых складывается ощущение ухоженного автомобиля.",
    ),
    works: [
      text("data.a2fd53e8b8", "Осмотр лакокрасочного покрытия"),
      text("data.17918fe6a9", "Уход за кузовом"),
      text("data.1b457162ac", "Уход за салоном"),
      text("data.ec87f1ab58", "Подбор защитных составов"),
    ],
    faq: commonFaq,
  },
];
baseServices.splice(6, 0, {
  id: "climate",
  image: "media/services/climate.webp",
  imageAlt: text(
    "data.feeb4bc4b8",
    "Проверка температуры воздуха и работы климат-контроля в салоне",
  ),
  title: text("data.4fe7e6f170", "Климат-контроль"),
  short: text("data.d630d3deb6", "Климат-контроль"),
  icon: "snowflake",
  intro: text(
    "data.929c524a9a",
    "Система обогрева, система кондиционирования и система вентиляции салона — отдельное направление обслуживания.",
  ),
  works: [
    text("data.eb7046437a", "Проверка обогрева салона"),
    text("data.92830841b2", "Диагностика кондиционера"),
    text("data.360a93c2ff", "Проверка вентиляции и управления климатом"),
  ],
  faq: commonFaq,
});
export const services = baseServices.map(enrichService);
export const transmission: Service = enrichService({
  id: "transmission",
  image: "media/services/transmission.webp",
  imageAlt: text(
    "data.6d2d7450bc",
    "Ремонт автоматической коробки передач на рабочем столе",
  ),
  title: text("data.220827bba8", "Ремонт трансмиссии"),
  short: text("data.d0ffa3b8cf", "Трансмиссия"),
  icon: "settings",
  intro: text(
    "data.88552e1c2d",
    "Проверяем работу коробки передач и трансмиссии, чтобы определить причину изменений в поведении автомобиля.",
  ),
  works: [
    text("data.d3c549ceb0", "Диагностика трансмиссии"),
    text("data.0f31c318c8", "Проверка утечек и состояния жидкости"),
    text("data.aae878c9b3", "Обслуживание коробки передач"),
    text("data.bd27d7b3ae", "Согласование ремонта после диагностики"),
  ],
  faq: commonFaq,
});
export const allServices = [...services, transmission];
export const history = [
  {
    year: "1999",
    title: text("data.e7cdd6b8bd", "Началось с любви к Mercedes."),
    body: text(
      "data.9646f275f1",
      "Первый техцентр на улице Адмирала Макарова, 26. Там мы работали 25 лет — знакомились с владельцами и изучали их автомобили.",
    ),
  },
  {
    year: text("data.f8b161fb51", "Киевская"),
    title: text("data.226674fce2", "Новый адрес. Тот же Адмирал."),
    body: text(
      "data.8854bd1452",
      "Мы переехали на Киевскую, 14 и сохранили главное: специализацию на Mercedes-Benz и личное отношение к каждому обращению.",
    ),
  },
  {
    year: "15.11.2026",
    title: text("data.0d4112730f", "Становимся ближе."),
    body: text(
      "data.eb444c0a20",
      "Вторая точка — на Гостиничном проезде, 10А, строение 1. Продолжаем историю, которая началась в 1999 году.",
    ),
  },
];
