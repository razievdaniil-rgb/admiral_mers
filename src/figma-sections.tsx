import { canonicalPath } from "./routes";
import { text, imageAlt } from "./cms";
import { NewsFeed } from "./news";
import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Tv,
  Plus,
  Calculator,
  Cookie,
} from "lucide-react";
import { gsap } from "gsap";
import { PopularPrices } from "./price-list";
import { telegram, ContactLinks } from "./contact";
import { AboutFilm } from "./about-film";
import { HeroAtmosphere } from "./hero-atmosphere";
import { assetUrl, media } from "./assets";
import { history, services } from "./data";
import { BranchShowcase } from "./branch-showcase";
import { CrossfadeImage } from "./crossfade-image";
import { XrayImage } from "./xray-image";
import { HeroServiceHotspots } from "./hero-service-hotspots";
import { TeamSection } from "./team";
const picture = (path: string, alt: string, className = "") => (
  <img
    className={className}
    src={assetUrl(path)}
    alt={imageAlt(path, alt)}
    loading="lazy"
    decoding="async"
  />
);
export function FigmaTimeline() {
  const [active, setActive] = useState(0);
  return (
    <section className="figma-history container">
      <div
        className="history-tabs"
        role="tablist"
        aria-label={text("figma-sections.3b22524037", "История техцентра")}
      >
        {history.map((h, i) => (
          <button
            key={h.year}
            id={`history-tab-${i}`}
            role="tab"
            aria-selected={active === i}
            aria-controls={`history-panel-${i}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                e.preventDefault();
                const next =
                  (i + (e.key === "ArrowRight" ? 1 : -1) + history.length) %
                  history.length;
                setActive(next);
                document.getElementById(`history-tab-${next}`)?.focus();
              }
            }}
          >
            <span className="history-tab-point" />
            <strong>{h.year}</strong>
            <span>
              {
                [
                  text("figma-sections.b20a51d1d0", "Адмирала Макарова, 26"),
                  text("figma-sections.8efb3a6025", "Киевская, 14"),
                  text("figma-sections.d58cabc830", "Вторая точка"),
                ][i]
              }
            </span>
          </button>
        ))}
      </div>
      <div
        className="history-scene"
        role="tabpanel"
        id={`history-panel-${active}`}
        aria-labelledby={`history-tab-${active}`}
      >
        <figure>
          <CrossfadeImage
            src={assetUrl(
              active === 0
                ? media.history
                : active === 1
                  ? media.workshop
                  : media.hotelWorkshop,
            )}
            alt={
              active === 0
                ? text("figma-sections.4e58abd487", "Прежний техцентр Адмирал")
                : active === 1
                  ? text(
                      "figma-sections.5b00a7bb92",
                      "Ремонтная зона на Киевской",
                    )
                  : text(
                      "figma-sections.4e016e8932",
                      "Ремонтная зона на Гостиничном проезде",
                    )
            }
          />
          <figcaption>
            {active === 2
              ? text(
                  "figma-sections.1ff006fc1f",
                  "Техцентр на Гостиничном проезде.",
                )
              : history[active].year}
          </figcaption>
        </figure>
        <div className="history-scene-copy" key={active}>
          <span className="history-large-year">{history[active].year}</span>
          <h3>{history[active].title}</h3>
          <p>{history[active].body}</p>
          <div className="history-nav">
            <button
              className="icon-button"
              aria-label={text(
                "figma-sections.1b5a245cf5",
                "Предыдущий этап истории",
              )}
              onClick={() => setActive((active + 2) % 3)}
            >
              <ChevronLeft />
            </button>
            <span>{active + 1} / 3</span>
            <button
              className="icon-button"
              aria-label={text(
                "figma-sections.dd6103b473",
                "Следующий этап истории",
              )}
              onClick={() => setActive((active + 1) % 3)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
export function ApproachCards() {
  const items = [
    [
      text("figma-sections.03f65a290e", "Только Mercedes"),
      text(
        "figma-sections.b3119b7d9c",
        "Одна марка. Внимание к особенностям каждого поколения.",
      ),
    ],
    [
      text("figma-sections.cfc30c6ec0", "Оснащение техцентра"),
      text(
        "figma-sections.c3b109c7b1",
        "Диагностика и ремонт в специализированной ремзоне.",
      ),
    ],
    [
      text("figma-sections.059f5e543b", "Опыт мастеров"),
      text(
        "figma-sections.133806ca08",
        "Занимаемся автомобилями Mercedes-Benz с 1999 года.",
      ),
    ],
    [
      text("figma-sections.ec8b19be39", "Индивидуальный подход"),
      text(
        "figma-sections.d81c15506d",
        "Учитываем историю, состояние автомобиля и Ваши задачи.",
      ),
    ],
    [
      text("figma-sections.1ae2f3fe57", "Подбор запчастей"),
      text(
        "figma-sections.b8e5918871",
        "Варианты и стоимость согласуем перед началом работ.",
      ),
    ],
    [
      text("figma-sections.e6785e32be", "Честность и открытость"),
      text(
        "figma-sections.07df47f485",
        "Объясняем причину неисправности и обсуждаем решение.",
      ),
    ],
  ];
  return (
    <div className="approach-sculptures">
      {items.map(([title, text], i) => (
        <details className="sculpture-card approach-sculpture" key={title}>
          <summary>
            <div className="sculpture-base" />
            {picture(media.approachIllustrations[i], "", "sculpture-image")}
            <h3>{title}</h3>
            <Plus size={17} />
          </summary>
          <p>{text}</p>
        </details>
      ))}
    </div>
  );
}
export function FigmaHome() {
  const root = useRef<HTMLDivElement>(null);
  const car = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion:no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap
          .timeline()
          .from(".fhero-subtitle", { autoAlpha: 0, y: 8, duration: 0.8 })
          .from(
            ".fhero-title",
            { y: 14, autoAlpha: 0, duration: 1.1, ease: "power3.out" },
            0.15,
          )
          .from(".fhero-actions", { autoAlpha: 0, y: 8, duration: 0.8 }, 0.35)
          .from(
            ".service-hero-car",
            { autoAlpha: 0, y: 16, duration: 1.2, ease: "power3.out" },
            0.15,
          );
      }, root);
      return () => ctx.revert();
    });
    return () => mm.revert();
  }, []);
  return (
    <div className="figma-home" ref={root}>
      <section className="service-hero">
        <HeroAtmosphere />
        <div className="container service-hero-grid">
          <div className="service-hero-copy">
            <p className="eyebrow fhero-subtitle">
              {text(
                "figma-sections.ec95dcd9fe",
                "Москва · Только Mercedes-Benz · С 1999 года",
              )}
            </p>
            <h1 className="fhero-title">
              {text("figma-sections.f56ec1c042", "Ремонт и обслуживание ")}
              <span>Mercedes-Benz</span>
            </h1>
            <p className="service-hero-description">
              {text(
                "figma-sections.780059759f",
                "ТО и ремонт любой сложности. Двигатель, ходовая, электрика, кузов и детейлинг.",
              )}
            </p>
            <div className="fhero-actions">
              <ContactLinks compact />
              <div className="hero-quick-actions">
                <a className="hero-maintenance-link" href={canonicalPath("/maintenance-cost")}>
                  <Calculator size={17} />
                  {text("figma-sections.56e459e337", "Рассчитать ТО")}
                </a>
                <a className="text-link" href={canonicalPath("/services")}>
                  {text("figma-sections.f1268e501b", "Услуги и цены ")}
                  <ArrowRight size={17} />
                </a>
              </div>
            </div>
          </div>
          <div className="service-hero-visual" ref={car}>
            <span className="hero-visual-label" aria-hidden="true">
              MERCEDES-BENZ ONLY
            </span>
            <XrayImage
              className="service-hero-car"
              src={media.hero}
              cutaway="media/xray/hero-suv.webp"
              alt={text(
                "figma-sections.b39b7ba7e0",
                "Белый внедорожник Mercedes-Benz — ремонт и обслуживание в техцентре Адмирал",
              )}
              priority
              showControls={false}
            >
              <HeroServiceHotspots />
            </XrayImage>
            <div
              className="hero-service-links"
              aria-label={text(
                "figma-sections.9a47f769d7",
                "Услуги для Вашего автомобиля",
              )}
            >
              <a href={canonicalPath("/services/maintenance")}>
                <span>
                  {text("figma-sections.e79c3af820", "ТО Mercedes-Benz")}
                </span>
                <strong>
                  {text("figma-sections.52cd9c241a", "от 7 750 ₽")}
                </strong>
              </a>
              <a href={canonicalPath("/services/diagnostics")}>
                <span>
                  {text("figma-sections.6538560694", "Диагностика Xentry")}
                </span>
                <strong>
                  {text("figma-sections.cbc5659035", "от 3 700 ₽")}
                </strong>
              </a>
              <a href={canonicalPath("/services/suspension")}>
                <span>
                  {text("figma-sections.ea6e74b671", "Ходовая и тормоза")}
                </span>
                <strong>
                  {text("figma-sections.f87d55b553", "Колодки от 4 550 ₽")}
                </strong>
              </a>
              <a href={canonicalPath("/services/detailing")}>
                <span>{text("figma-sections.b9d7ccd5bd", "Детейлинг")}</span>
                <strong>
                  {text("figma-sections.3e096cd603", "Кузов и салон")}
                </strong>
              </a>
            </div>
            <p className="hero-price-note">
              {text(
                "figma-sections.ae53a42438",
                "Цены за работу. Запчасти и материалы — отдельно.",
              )}
            </p>
          </div>
        </div>
        <div className="container hero-bottomline">
          <span>
            {text(
              "figma-sections.9c83df45cd",
              "27 лет специализации на Mercedes-Benz",
            )}
          </span>
          <a href={canonicalPath("/contacts")}>
            {text("figma-sections.a2f4daa4e9", "Два техцентра в Москве")}
          </a>
        </div>
      </section>
      <PopularPrices />
      <section className="figma-who container section" id="intro">
        <div className="figma-centered-heading" data-reveal>
          <h2>{text("figma-sections.225e15bcc1", "О НАС")}</h2>
          <p>
            {text(
              "figma-sections.4c3ea13a3e",
              "Профильный сервис только для Mercedes-Benz с 1999 года.",
            )}
            <br />
            {text(
              "figma-sections.e451794b85",
              "27 лет опыта, внимание к автомобилю и понятный разговор с владельцем.",
            )}
          </p>
        </div>
        <AboutFilm />
        <div className="figma-facts" data-reveal>
          <span>
            <strong>27</strong>
            {text("figma-sections.32502c3ae0", "лет опыта")}
          </span>
          <span>
            <strong>1999</strong>
            {text("figma-sections.b42debe01f", "год основания")}
          </span>
          <span>
            <strong>2</strong>
            {text("figma-sections.a4ec286372", "адреса в Москве")}
          </span>
        </div>
        <a href={canonicalPath("/about")} className="text-link">
          {text("figma-sections.adfcd2dc82", "Больше о техцентре")}
        </a>
      </section>
      <BranchShowcase />
      <TeamSection preview />
      <section className="figma-service-section container section">
        <div className="figma-centered-heading" data-reveal>
          <h2>
            {text("figma-sections.7db0f55c35", "ВСЁ ДЛЯ ВАШЕГО MERCEDES")}
          </h2>
          <p>
            {text(
              "figma-sections.756127cf2e",
              "Техника, кузов, климат-контроль, электрика, дооснащение и детейлинг.",
            )}
            <br />
            {text(
              "figma-sections.3444765fb5",
              "Выберите направление — обсудим работы для Вашего автомобиля.",
            )}
          </p>
        </div>
        <div className="figma-service-links">
          {services.map((s) => (
            <a
              href={canonicalPath(`/services/${s.id}`)}
              className="sculpture-card"
              key={s.id}
            >
              <div className="sculpture-base" />
              {picture(media.serviceIllustrations[s.id], "", "sculpture-image")}
              <h3>{s.short}</h3>
            </a>
          ))}
        </div>
        <a className="button" href={canonicalPath("/services")}>
          {text("figma-sections.dda65809b4", "Смотреть услуги и цены")}
        </a>
      </section>
      <section className="figma-comfort container">
        <div data-reveal>
          <h2>
            {text("figma-sections.aa3225c1d9", "ВАШ КОМФОРТ —")}
            <br />
            {text("figma-sections.2c3a956461", "ТОЖЕ ЧАСТЬ СЕРВИСА")}
          </h2>
          <p>
            {text(
              "figma-sections.92aded40fb",
              "Обсудите задачу с приёмщиком и расположитесь в зоне ожидания. Пока автомобиль в работе — кофе, угощения и ролики об обслуживании Mercedes-Benz.",
            )}
          </p>
        </div>
        <div className="figma-amenities">
          <span>
            <Coffee strokeWidth={1} />
            {text("figma-sections.be6b814755", "Кофе")}
          </span>
          <span>
            <Tv strokeWidth={1} />
            {text("figma-sections.0a4b160097", "Видео о Mercedes-Benz")}
          </span>
          <span>
            <Cookie strokeWidth={1} />
            {text("figma-sections.df53ef5a41", "Угощения")}
          </span>
        </div>
        <div className="comfort-gallery" data-reveal>
          <figure>
            {picture(
              media.kievReception,
              text(
                "figma-sections.f8e5affd8a",
                "Приёмка и зона ожидания техцентра на Киевской",
              ),
              "comfort-photo",
            )}
            <figcaption>
              {text("figma-sections.8975ffb674", "Приёмка на Киевской")}
            </figcaption>
          </figure>
          <figure>
            {picture(
              media.kievHospitality,
              text(
                "figma-sections.6da250517b",
                "Кофейная зона для гостей техцентра на Киевской",
              ),
              "comfort-photo",
            )}
            <figcaption>
              {text("figma-sections.c449ab03a6", "Кофе и угощения для Вас")}
            </figcaption>
          </figure>
        </div>
      </section>
      <NewsFeed preview />
      <section className="figma-final-cta container section" data-reveal>
        <h2>
          {text("figma-sections.02d0ac1478", "ВАШ МЕРСЕДЕС —")}
          <br />
          {text("figma-sections.2938402642", "НАША ОТВЕТСТВЕННОСТЬ")}
        </h2>
        <p className="brand-principle">
          {text("figma-sections.979751a8db", "Лучшее — в каждой детали.")}
        </p>
        <a
          className="button"
          href={telegram}
          target="_blank"
          rel="noopener noreferrer"
        >
          {text("figma-sections.8cf0d43011", "Написать в Telegram")}
        </a>
      </section>
    </div>
  );
}
