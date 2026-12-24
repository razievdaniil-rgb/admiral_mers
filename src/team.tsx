import { canonicalPath } from "./routes";
import { text, imageAlt } from "./cms";
import { assetUrl, media } from "./assets";
import { telephone } from "./data";
import "./team.css";

const roles = [
  {
    title: text("team.dbb1ded63b", "Мастер-приёмщик"),
    subtitle: text("team.bc52dd6342", "Ваш контакт с техцентром"),
    image: media.service,
    alt: text("team.9d693eeee1", "Иллюстрация обсуждения работ у автомобиля"),
    description: text(
      "team.09895de040",
      "Помогает сформулировать задачу и согласовать работы до начала ремонта.",
    ),
    tasks: [
      text("team.48b361d466", "Уточняет Ваши наблюдения и историю автомобиля"),
      text("team.18d37c950a", "Обсуждает перечень работ, стоимость и сроки"),
      text("team.227445a988", "Объясняет результат и рекомендации при выдаче"),
    ],
  },
  {
    title: text("team.5b4afb8d2e", "Диагност"),
    subtitle: text("team.182dc6b90f", "От симптома к причине"),
    image: "media/services/electrics.webp",
    alt: text(
      "team.2782526eaa",
      "Иллюстрация проверки электрических цепей автомобиля",
    ),
    description: text(
      "team.6165d33e49",
      "Сопоставляет ошибки, параметры и результаты проверки, чтобы определить источник неисправности.",
    ),
    tasks: [
      text("team.80c39b8ca0", "Проверяет системы по Вашему обращению"),
      text("team.1bee34b626", "Работает с диагностическим оборудованием"),
      text(
        "team.b22eb34537",
        "Объясняет, какие проверки и работы нужны дальше",
      ),
    ],
  },
  {
    title: text("team.025ca19d7b", "Мастера по ремонту"),
    subtitle: text("team.1090b9e9eb", "От обслуживания до восстановления"),
    image: "media/services/engine.webp",
    alt: text("team.19d0b0d407", "Иллюстрация работы с механизмом двигателя"),
    description: text(
      "team.b6602f5869",
      "Выполняют согласованное обслуживание и ремонт, проверяют автомобиль после работ.",
    ),
    tasks: [
      text("team.c399e9273f", "Работают по согласованному перечню"),
      text(
        "team.8cfecd937a",
        "Сообщают о дополнительных замечаниях через приёмку",
      ),
      text("team.d55a6ae3ab", "Проверяют результат перед выдачей автомобиля"),
    ],
  },
];

export function TeamSection({ preview = false }: { preview?: boolean }) {
  return (
    <section
      className={`team-section container section${preview ? " team-preview" : ""}`}
      id={preview ? "our-team" : "team"}
      aria-labelledby={preview ? "team-preview-title" : "team-title"}
    >
      <div className="team-section-heading" data-reveal>
        <div>
          <p className="eyebrow">
            {text("team.3b1fba0616", "Люди за работой техцентра")}
          </p>
          <h2 id={preview ? "team-preview-title" : "team-title"}>
            {text("team.e5e53c784d", "Наши сотрудники")}
          </h2>
        </div>
        <p>
          {text(
            "team.a89d6642c3",
            "Знаем Mercedes-Benz и внимательно относимся к Вашей задаче. От первого разговора до выдачи автомобиля.",
          )}
        </p>
      </div>
      <div className="team-role-grid">
        {roles.map((role) => (
          <article className="team-role-card" key={role.title} data-reveal>
            <img
              src={assetUrl(role.image)}
              alt={imageAlt(role.image, role.alt)}
              loading="lazy"
              decoding="async"
              width="720"
              height="480"
            />
            <div className="team-role-copy">
              <p className="team-role-subtitle">{role.subtitle}</p>
              <h3>{role.title}</h3>
              <p>{role.description}</p>
              {!preview && (
                <ul>
                  {role.tasks.map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
      </div>
      <div className="team-section-footer">
        <p>
          {text(
            "team.05550bc685",
            "Иллюстрации направлений работы. Портреты и имена сотрудников добавим позже.",
          )}
        </p>
        {preview ? (
          <a className="button secondary" href={canonicalPath("/about?section=team")}>
            {text("team.7790318535", "Подробнее о команде")}
          </a>
        ) : (
          <a className="button secondary" href={telephone}>
            {text("team.0ab847ee0d", "Обсудить с техцентром")}
          </a>
        )}
      </div>
    </section>
  );
}
