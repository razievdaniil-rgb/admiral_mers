import { installAnalytics, trackPage } from "./analytics";
import { canonicalPath, internalPath, applySeo, type SeoData } from "./routes";
import { text, imageAlt } from "./cms";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ChevronLeft,
  Plus,
  X,
  Menu,
  Phone,
  MapPin,
  ScanLine,
  Wrench,
  Cog,
  Disc3,
  Zap,
  CarFront,
  Settings2,
  Sparkles,
  Snowflake,
  Check,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./fonts.css";
import {
  allServices,
  branches,
  branchStatus,
  mapLink,
  phone,
  services,
  telephone,
  type Service,
} from "./data";
import { assetUrl, media } from "./assets";
import "./style.css";
import { FigmaHome, FigmaTimeline, ApproachCards } from "./figma-sections";
import "./figma.css";
import "./motion-polish.css";
import "./ux-refinement.css";
import "./xray-image.css";
import { SmoothScroll, scrollToSection } from "./smooth-scroll";
import { SmoothCatalog } from "./smooth-catalog";
import { CategoryModal } from "./category-modal";
import { serviceContent } from "./service-content";
import "./service-content.css";
import "./form-polish.css";
import "./premium-motion.css";
import { telegram, ContactLinks } from "./contact";
import { PriceList } from "./price-list";
import "./service-first.css";
import { MaintenanceCalculator } from "./maintenance-calculator";
import { ServiceUnitDetails } from "./service-unit-details";
import { TeamSection } from "./team";
import "./page-density.css";
import "./contact-controls.css";
import "./comfort-gallery.css";
import "./interaction-polish.css";
import "./visual-consistency.css";
import { NewsFeed, NewsPage } from "./news";
import { BusinessFooter, LegalPage, legalTitles } from "./legal";
import {
  MapPermission,
  PrivacyControls,
  usePrivacyPreference,
} from "./privacy-controls";

gsap.registerPlugin(ScrollTrigger);
installAnalytics();
type Booking = { service?: string; model?: string; branch?: string };
const icons = {
  scan: ScanLine,
  wrench: Wrench,
  engine: Cog,
  disc: Disc3,
  bolt: Zap,
  car: CarFront,
  settings: Settings2,
  sparkles: Sparkles,
  snowflake: Snowflake,
};
const nav = [
  ["/", text("main.13b4088f2f", "Главная")],
  ["/services", text("main.fb4a379d44", "Услуги")],
  ["/about", text("main.6eac02c2ab", "О нас")],
  ["/contacts", text("main.ed823ec32c", "Контакты")],
  ["/news", text("news.nav", "Новости")],
];

function Logo({ since: _since = false }: { since?: boolean }) {
  return (
    <a
      href={canonicalPath("/")}
      className="logo"
      aria-label={text(
        "main.016562d2d3",
        "Адмирал — ремонт и обслуживание Mercedes-Benz с 1999 года. На главную",
      )}
    >
      <img
        src={assetUrl("media/admiral-wordmark.svg")}
        width="223"
        height="22"
        alt={text("main.74bb05d20f", "Адмирал")}
      />
      <span className="logo-descriptor">
        {text("main.aabe8732aa", "Ремонт и обслуживание Mercedes-Benz")}
        <br />
        {text("main.b553e6af4f", "с 1999 года")}
      </span>
    </a>
  );
}
function BookButton({
  children = text("main.cceba0e36b", "Написать в Telegram"),
  booking,
  className = "",
}: {
  children?: React.ReactNode;
  booking?: Booking;
  className?: string;
}) {
  const context = [
    booking?.service &&
      allServices.find((s) => s.id === booking.service)?.short,
    booking?.model,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <a
      className={`button ${className}`}
      href={telegram}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={context ? `Написать в Telegram: ${context}` : undefined}
    >
      {children}
    </a>
  );
}
function Image({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  return src ? (
    <img
      className={className}
      src={assetUrl(src)}
      alt={imageAlt(src, alt)}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
    />
  ) : (
    <div className={`image-fallback ${className}`} aria-hidden="true">
      <span>MERCEDES-BENZ ONLY</span>
    </div>
  );
}
function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="eyebrow">
      <span />
      {children}
    </p>
  );
}
function Header({ route }: { route: string }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [route]);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const background = [
      document.querySelector("main"),
      document.querySelector("footer"),
      document.querySelector(".mobile-contact-dock"),
    ].filter(Boolean) as HTMLElement[];
    background.forEach((el) => (el.inert = true));
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.querySelector(".contact-popover:popover-open")) return;
        setOpen(false);
        toggle.current?.focus();
      }
      if (e.key === "Tab") {
        const items = [
          ...document.querySelectorAll<HTMLElement>(".header a,.header button"),
        ].filter((el) => el.getClientRects().length > 0);
        const first = items[0],
          last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = previous;
      background.forEach((el) => (el.inert = false));
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <header className="header">
      <div className="header-inner container">
        <Logo since />
        <nav
          className="desktop-nav"
          aria-label={text("main.67d9df3bfa", "Основная навигация")}
        >
          {nav.map(([path, label]) => (
            <a
              key={path}
              href={path === "/news" ? "/news" : canonicalPath(path)}
              aria-current={
                (path === "/" ? route === "/" : route.startsWith(path))
                  ? "page"
                  : undefined
              }
            >
              {label}
            </a>
          ))}
        </nav>
        <a className="header-phone" href={telephone}>
          <span>{text("main.e56b47d284", "Ежедневно · 09:00–20:00")}</span>
          {phone}
        </a>
        <a
          className="mobile-call"
          href={telephone}
          aria-label={text("main.77a37eb9ac", "Позвонить в Адмирал")}
        >
          <Phone size={19} />
        </a>
        <div className="header-book">
          <ContactLinks compact />
        </div>
        <button
          ref={toggle}
          className="icon-button menu-toggle"
          aria-label={
            open
              ? text("main.37353e9f8e", "Закрыть меню")
              : text("main.a78a64d5ca", "Открыть меню")
          }
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav
          id="mobile-menu"
          className="mobile-menu"
          aria-label={text("main.798f2ac257", "Мобильная навигация")}
        >
          {nav.map(([path, label]) => (
            <a
              key={path}
              href={path === "/news" ? "/news" : canonicalPath(path)}
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}
          <a
            href={canonicalPath("/maintenance-cost")}
            onClick={() => setOpen(false)}
          >
            {text("main.5da237693b", "Рассчитать ТО")}
          </a>
          <ContactLinks compact />
          <p>
            {text(
              "main.7bf6d2e213",
              "Ремонт и обслуживание Mercedes-Benz с 1999 года.",
            )}
          </p>
        </nav>
      )}
    </header>
  );
}
function Footer() {
  return (
    <footer className="footer container">
      <div className="footer-top">
        <Logo />
        <nav aria-label={text("main.9467ff7ac5", "Навигация в подвале")}>
          {nav.map(([path, label]) => (
            <a
              key={path}
              href={path === "/news" ? "/news" : canonicalPath(path)}
            >
              {label}
            </a>
          ))}
        </nav>
        <a href={telephone}>{phone}</a>
      </div>
      <ContactLinks />
      <BusinessFooter />
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()}{" "}
          {text("main.db6b1352e5", " ТехЦентр Адмирал")}
        </span>
        <span>
          {text(
            "main.2da680724b",
            "Независимый специализированный сервис Mercedes-Benz",
          )}
        </span>
        <a href={canonicalPath("/privacy")}>
          {text("main.3dd993106e", "О персональных данных")}
        </a>
      </div>
    </footer>
  );
}
function Intro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <section className="page-intro container">
      <div className="breadcrumbs">
        <a href={canonicalPath("/")}>{text("main.db2c44ae61", "Главная")}</a>
        <span>/</span>
        <span>{eyebrow}</span>
      </div>
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1>{title}</h1>
      {description && <p className="lead">{description}</p>}
    </section>
  );
}
function CTA() {
  return (
    <section className="cta-section container" data-reveal>
      <Eyebrow>{text("main.c08a1a2684", "Обсудим Ваш автомобиль")}</Eyebrow>
      <h2>
        {text("main.16d0382287", "Ваш Мерседес —")}
        <br />
        <span>{text("main.fcd4e25bb2", "наша ответственность")}</span>
      </h2>
      <div className="cta-bottom">
        <p>
          {text("main.f83911c5da", "Расскажите, что беспокоит автомобиль.")}
          <br />
          {text("main.d755e62154", "Вместе определим следующий шаг.")}
        </p>
        <ContactLinks compact />
      </div>
    </section>
  );
}
function BranchCards() {
  return (
    <div className="branch-grid">
      {branches.map((b) => (
        <article className="branch-card" key={b.id} data-reveal>
          <div className="branch-top">
            <MapPin size={22} />
            <span className={b.new ? "branch-status new" : "branch-status"}>
              {branchStatus(b.new)}
            </span>
          </div>
          <p className="eyebrow">{b.label}</p>
          <h3>{b.name}</h3>
          <p>{b.address.replace(text("main.ed5154e169", "Москва, "), "")}</p>
          <div className="branch-actions">
            <a href={mapLink(b.address)} target="_blank" rel="noreferrer">
              {text("main.63adeada66", "Маршрут")}
            </a>
            <BookButton booking={{ branch: b.id }} className="text-button">
              {text("main.adfcd2dc82", "Записаться")}
            </BookButton>
          </div>
        </article>
      ))}
    </div>
  );
}
function ServiceGrid({
  selectedModel = "",
  compact = false,
}: {
  selectedModel?: string;
  compact?: boolean;
}) {
  const [active, setActive] = useState<string | null>(null);
  const service = services.find((s) => s.id === active);
  return (
    <>
      <div className={`service-grid ${compact ? "compact" : ""}`}>
        {services.map((s) => (
          <article className="service-card" key={s.id} data-reveal>
            <button
              className="service-toggle"
              aria-haspopup="dialog"
              onClick={() => setActive(s.id)}
            >
              <Image
                src={media.serviceIllustrations[s.id]}
                alt=""
                className="service-illustration"
              />
              <span>{s.short}</span>
              <Plus className="service-plus" size={18} />
            </button>
          </article>
        ))}
      </div>
      {service && (
        <CategoryModal
          service={service}
          model={selectedModel}
          onClose={() => setActive(null)}
        />
      )}
    </>
  );
}
function Timeline() {
  return <FigmaTimeline />;
}
function Home() {
  return <FigmaHome />;
}
function Catalog() {
  return (
    <SmoothCatalog
      renderServices={(model) => <ServiceGrid selectedModel={model} />}
    />
  );
}
function ServicesPage() {
  const shortcutLabels: Record<string, string> = {
    maintenance: text("main.374b36513e", "ТО"),
    diagnostics: text("main.db18d8ca11", "Диагностика"),
    engine: text("main.685449ce01", "Двигатель"),
    transmission: text("main.85d9b36d61", "КПП и привод"),
    suspension: text("main.3523d49f10", "Ходовая"),
    electrics: text("main.744b839702", "Электрика"),
    body: text("main.9419f662cc", "Кузов"),
    climate: text("main.c50d6df0a0", "Климат-контроль"),
    retrofit: text("main.f970895d9e", "Дооснащение"),
    detailing: text("main.cd9d4710b0", "Детейлинг"),
  };
  const catalog = useRef<HTMLElement>(null);
  const showCatalog = () => {
    if (!catalog.current) return;
    scrollToSection(catalog.current);
    catalog.current.querySelector("select")?.focus({ preventScroll: true });
  };
  return (
    <>
      <Intro
        eyebrow={text("main.6f44067acf", "Услуги")}
        title={text("main.ba97db3b10", "Услуги для Вашего Mercedes")}
        description={text(
          "main.d0c72868aa",
          "ТО, диагностика, ремонт агрегатов, кузов, климат-контроль и детейлинг. Найдите нужную работу или свяжитесь с нами напрямую.",
        )}
      />
      <nav
        className="container service-shortcuts"
        aria-label={text("main.ae2f4d68fe", "Быстрый выбор направления")}
      >
        <button
          className="catalog-shortcut"
          onClick={showCatalog}
          aria-controls="mercedes-catalog"
        >
          <CarFront size={17} />
          {text("main.b0c87d71de", "Выбрать Mercedes")}
        </button>
        {allServices.map((s) => (
          <a
            href={canonicalPath(`/services/${s.id}`)}
            key={s.id}
            aria-label={s.short}
            title={s.short}
          >
            {shortcutLabels[s.id] || s.short}
          </a>
        ))}
      </nav>
      <PriceList />
      <section className="container section direct-directions">
        <div className="price-section-heading">
          <div>
            <p className="eyebrow">
              {text("main.ec7e719b88", "От ТО до кузовного ремонта")}
            </p>
            <h2>{text("main.176ba6ef47", "Все направления")}</h2>
          </div>
        </div>
        <ServiceGrid />
      </section>
      <section className="container section supported-models">
        <p className="eyebrow">
          {text("main.ac98873548", "Только Mercedes-Benz. Любого поколения.")}
        </p>
        <h2>
          {text("main.fdddba02b7", "От W140 и SL до современных моделей")}
        </h2>
        <p>
          {text(
            "main.5c035fd112",
            "Обслуживаем и классические, и новые Mercedes-Benz. Если Вашего кузова нет на витрине, это не ограничивает запись в сервис.",
          )}
        </p>
      </section>
      <section className="optional-catalog" ref={catalog} id="mercedes-catalog">
        <div className="container catalog-section-heading">
          {text("main.b7ccca6c9d", "Модели Mercedes-Benz")}
        </div>
        <Catalog />
      </section>
      <CTA />
    </>
  );
}
function FAQ({ items }: { items: [string, string][] }) {
  return (
    <section className="faq section container">
      <div data-reveal>
        <Eyebrow>{text("main.e230fbcc0f", "Перед визитом")}</Eyebrow>
        <h2>
          {text("main.08d24d2a64", "Есть")}
          <br />
          <span>{text("main.2f66461912", "вопросы?")}</span>
        </h2>
        <a href={telephone} className="text-link">
          {text("main.a85b8ef2ea", "Обсудить с мастером")}
        </a>
      </div>
      <div className="faq-list">
        {items.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={22} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
function ServicePage({ service, model }: { service: Service; model: string }) {
  const Icon = icons[service.icon as keyof typeof icons];
  const content = serviceContent[service.id];
  return (
    <>
      <nav className="container breadcrumbs" aria-label="Хлебные крошки">
        <a href="/">Главная</a>
        <span> / </span>
        <a href="/services/">Услуги</a>
        <span> / {service.title}</span>
      </nav>
      <section className="service-detail container">
        <div className="service-photo" data-reveal>
          <Image src={service.image} alt={service.imageAlt} eager />
          <span>
            <Icon size={26} />
            {service.short}
          </span>
        </div>
        <div className="service-detail-copy" data-reveal>
          <h1>{service.title}</h1>
          <p className="service-detail-intro">{service.intro}</p>
          {model && (
            <p className="selected-model">
              <CarFront size={18} />
              {model}
            </p>
          )}
          <div className="service-detail-actions">
            <BookButton booking={{ service: service.id, model }}>
              {text("main.8f9e8700a9", "Обсудить")}{" "}
              {service.id === "maintenance"
                ? text("main.710835b51d", "обслуживание")
                : text("main.9fcf466b74", "работы")}
            </BookButton>
            {service.id === "maintenance" && (
              <a
                className="button secondary"
                href={canonicalPath("/maintenance-cost")}
              >
                {text("main.be7768e12d", "Рассчитать ТО")}
              </a>
            )}
            {service.id === "engine" && (
              <div className="service-related-links">
                <a href={canonicalPath("/services/transmission")}>
                  {text("main.66e4b26a83", "КПП, РКПП, раздатка и редукторы")}
                </a>
              </div>
            )}
          </div>
          <Eyebrow>{text("main.cd43fbcf2e", "Что можем сделать")}</Eyebrow>
          <ul>
            {service.works.map((w) => (
              <li key={w}>
                <Check size={18} />
                {w}
              </li>
            ))}
          </ul>
          <p>
            {text(
              "main.67629d9e39",
              "Стоимость, сроки и объём работ согласуем после диагностики. Без ремонта, о котором Вы не договаривались.",
            )}
          </p>
          <a className="back-link" href={canonicalPath("/services")}>
            <ChevronLeft size={17} />
            {text("main.201b7ed6b0", "К списку услуг")}
          </a>
        </div>
      </section>
      <PriceList service={service.id} />
      <ServiceUnitDetails service={service.id} />
      {content && (
        <section
          className="service-guidance container section"
          aria-label={text("main.aa174c2dab", "Подробнее об услуге")}
        >
          <div data-reveal>
            <Eyebrow>{text("main.2c83d636c2", "Когда обратиться")}</Eyebrow>
            <h2>{text("main.5c4473caac", "Знакомая ситуация?")}</h2>
            <ul className="service-symptoms">
              {content.symptoms.map((symptom, index) => (
                <li key={symptom}>
                  <span aria-hidden="true">0{index + 1}</span>
                  {symptom}
                </li>
              ))}
            </ul>
          </div>
          <div className="service-guidance-copy" data-reveal>
            <Eyebrow>
              {text("main.10d02852df", "От обращения к решению")}
            </Eyebrow>
            <h2>{text("main.d35a6e3087", "Сначала разбираемся в задаче")}</h2>
            <p>{content.explanation}</p>
            <h3>{text("main.eb410a532a", "Перед визитом")}</h3>
            <p>{content.preparation}</p>
            <a className="text-link" href={telephone}>
              {text("main.611d13cd82", "Обсудить с техцентром")}
            </a>
          </div>
        </section>
      )}
      <section className="process container section">
        <Eyebrow>{text("main.57f5d8e279", "Понятный порядок")}</Eyebrow>
        <div>
          {[
            [
              "01",
              text("main.c5c9f0cb03", "Обсуждаем задачу"),
              text(
                "main.8eba98f0d2",
                "Уточняем модель, историю и Ваши наблюдения.",
              ),
            ],
            [
              "02",
              text("main.e092270550", "Проверяем и согласуем"),
              text(
                "main.ecd8ff751a",
                "Определяем объём работ, обсуждаем стоимость и сроки.",
              ),
            ],
            [
              "03",
              text("main.d19a2ed62a", "Выполняем работы"),
              text(
                "main.ed76eadd53",
                "Работаем по согласованному перечню и проверяем результат.",
              ),
            ],
          ].map(([n, t, d]) => (
            <article key={n} data-reveal>
              <span>{n}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </article>
          ))}
        </div>
      </section>
      <FAQ items={service.faq} />
      <CTA />
    </>
  );
}
function AboutPage() {
  return (
    <div className="figma-about">
      <Intro
        eyebrow={text("main.913823f033", "О нас")}
        title={text("main.935e655429", "О НАС")}
        description={text(
          "main.50ffc96e61",
          "Профильный сервис Mercedes-Benz с 1999 года. Наш путь, команда и подход к работе.",
        )}
      />
      <section className="container about-history-section">
        <Timeline />
      </section>
      <TeamSection />
      <section className="section principles container">
        <div className="figma-centered-heading">
          <h2>{text("main.0652201f81", "НАШ ПОДХОД")}</h2>
        </div>
        <ApproachCards />
      </section>
      <CTA />
    </div>
  );
}
function Map() {
  const preference = usePrivacyPreference();
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );
    if (host.current) observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const points = branches
    .map((b, i) => `${b.coords.join(",")},pm2${i ? "gr" : "wt"}m${i + 1}`)
    .join("~");
  return (
    <div className="map-frame" ref={host}>
      {visible && preference?.maps && (
        <iframe
          title={text(
            "main.9c9457f79c",
            "Карта Яндекса: два техцентра Адмирал в Москве",
          )}
          src={`https://yandex.ru/map-widget/v1/?ll=37.569%2C55.795&z=11&pt=${encodeURIComponent(points)}`}
          loading="lazy"
          allowFullScreen
        />
      )}
      {!preference?.maps && <MapPermission />}
      <a
        className="map-fallback"
        href={`https://yandex.ru/maps/?pt=${encodeURIComponent(points)}&z=11`}
        target="_blank"
        rel="noreferrer"
      >
        {text("main.36593f5c7b", "Открыть обе точки в Яндекс Картах")}
      </a>
    </div>
  );
}
function ContactsPage() {
  return (
    <>
      <Intro
        eyebrow={text("main.dc80c8e5e1", "Контакты")}
        title={text("main.ef10b76ed6", "Два техцентра в Москве")}
        description={text(
          "main.319980ebea",
          "Выберите удобный техцентр. Перед визитом позвоните — поможем с записью и подскажем, как проехать.",
        )}
      />
      <section className="container contact-section">
        <ContactLinks />
        <BranchCards />
        <Map />
        <p className="map-note">
          {text(
            "main.e25cf35ed8",
            "Метки показывают адреса зданий. Схему въезда в ремзону уточните по телефону.",
          )}
        </p>
      </section>
      <CTA />
    </>
  );
}
function readRoute() {
  return internalPath(location.pathname + location.search);
}
function App() {
  const [route, setRoute] = useState(readRoute);
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const change = () => {
      if (location.hash.startsWith("#/"))
        history.replaceState(null, "", canonicalPath(location.hash.slice(1)));
      setRoute(readRoute());
    };
    const navigate = (event: MouseEvent) => {
      const a = (event.target as Element)?.closest?.("a");
      if (
        !a ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        a.target ||
        a.hasAttribute("download")
      )
        return;
      const url = new URL(a.href, location.href);
      if (
        url.origin !== location.origin ||
        url.hash ||
        url.pathname.startsWith("/admin") ||
        url.pathname.startsWith("/api")
      )
        return;
      event.preventDefault();
      history.pushState(null, "", canonicalPath(url.pathname + url.search));
      change();
    };
    document.addEventListener("click", navigate);
    addEventListener("hashchange", change);
    addEventListener("popstate", change);
    return () => {
      document.removeEventListener("click", navigate);
      removeEventListener("hashchange", change);
      removeEventListener("popstate", change);
    };
  }, []);
  const path = route.split("?")[0];
  const model =
    new URLSearchParams(route.split("?")[1] || "").get("model") || "";
  const service = allServices.find((s) => path === `/services/${s.id}`);
  useEffect(() => {
    document.title = `${service?.title || { "/": text("main.71f97060bc", "Только Mercedes-Benz с 1999 года"), "/services": text("main.3098d3986d", "Услуги"), "/maintenance-cost": text("main.0319f71416", "Рассчитать ТО"), "/about": text("main.db09c18b43", "О нас"), "/contacts": text("main.a4ff4ad76e", "Контакты"), "/privacy": text("main.50841fcd1e", "О персональных данных") }[path] || text("main.9a9d812f67", "Страница не найдена")} — ТехЦентр Адмирал`;

    window.scrollTo({ top: 0, behavior: "instant" });
    if (legalTitles[path])
      document.title = `${legalTitles[path]} — ТехЦентр Адмирал`;
    if (path === "/news") document.title = "Новости — ТехЦентр Адмирал";
    applySeo(
      location.pathname,
      (window as Window & { admiralSeo?: SeoData }).admiralSeo || {},
    );
    if (!path.startsWith("/news/")) queueMicrotask(trackPage);
    if (!first.current) main.current?.focus({ preventScroll: true });
    first.current = false;
    if (
      path === "/about" &&
      new URLSearchParams(route.split("?")[1] || "").get("section") === "team"
    ) {
      const timer = window.setTimeout(() => {
        const team = document.getElementById("team");
        if (team) {
          ScrollTrigger.refresh();
          scrollToSection(team, true);
        }
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [route, path, service]);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) =>
          gsap.from(el, {
            opacity: el.getBoundingClientRect().top < innerHeight ? 1 : 0,
            y: 10,
            duration: 0.65,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 94%", once: true },
          }),
        );
        gsap.utils.toArray<HTMLElement>(".timeline-item").forEach((el) =>
          gsap.from(el, {
            "--line-progress": 0,
            scrollTrigger: {
              trigger: el,
              start: "top 85%",
              end: "bottom 60%",
              scrub: true,
            },
          }),
        );
      });
    }, main);
    const timer = setTimeout(() => ScrollTrigger.refresh(), 300);
    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
  }, [path]);
  return (
    <>
      <SmoothScroll />
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        {text("main.15f603c2eb", "К содержимому")}
      </a>
      <Header route={path} />
      <main
        ref={main}
        id="main"
        tabIndex={-1}
        key={path}
        className={path === "/" ? undefined : "page-arrival"}
      >
        {path === "/" ? (
          <Home />
        ) : path === "/services" ? (
          <ServicesPage />
        ) : path === "/maintenance-cost" ? (
          <MaintenanceCalculator />
        ) : path === "/about" ? (
          <AboutPage />
        ) : path === "/contacts" ? (
          <ContactsPage />
        ) : path === "/news" ? (
          <NewsFeed />
        ) : path.startsWith("/news/") ? (
          <NewsPage slug={path.slice(6)} />
        ) : legalTitles[path] ? (
          <LegalPage path={path} />
        ) : service ? (
          <ServicePage service={service} model={model} />
        ) : (
          <>
            <Intro
              eyebrow="404"
              title={text("main.184ae75b90", "Эта дорога ведёт обратно.")}
              description={text(
                "main.c06c6ede67",
                "Страница не найдена. Откройте главную или раздел услуг.",
              )}
            />
            <div className="container section">
              <a className="button" href={canonicalPath("/")}>
                {text("main.b8f5e7571b", "На главную")}
                <ArrowRight />
              </a>
            </div>
          </>
        )}
      </main>
      <Footer />
      <PrivacyControls />
      <div className="mobile-contact-dock">
        <ContactLinks compact />
      </div>
    </>
  );
}
const root =
  import.meta.hot?.data.root ?? createRoot(document.getElementById("root")!);
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
