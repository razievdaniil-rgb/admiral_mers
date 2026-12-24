import { text } from "./cms";
const units: Record<
  string,
  { title: string; description: string; works: string[] }[]
> = {
  transmission: [
    {
      title: text("service-unit-details.d2f483672c", "КПП и РКПП"),
      description: text(
        "service-unit-details.e0f05da93a",
        "Автоматические, механические и роботизированные коробки: определяем источник рывков, задержек и посторонних звуков.",
      ),
      works: [
        text(
          "service-unit-details.48a1706eca",
          "Диагностика переключений и управления",
        ),
        text(
          "service-unit-details.2ab0ce7632",
          "Проверка утечек и обслуживание по данным агрегата",
        ),
        text(
          "service-unit-details.4c8d5b6c69",
          "Ремонт после согласования объёма работ",
        ),
      ],
    },
    {
      title: text("service-unit-details.7182dd431b", "Раздаточная коробка"),
      description: text(
        "service-unit-details.68e476b5d5",
        "Проверяем узлы распределения крутящего момента на полноприводных Mercedes-Benz.",
      ),
      works: [
        text(
          "service-unit-details.e9ad42e2c3",
          "Поиск гула, вибраций и утечек",
        ),
        text(
          "service-unit-details.4cc3d9cba4",
          "Проверка соединений и состояния жидкости",
        ),
        text(
          "service-unit-details.a15faf6f6c",
          "Обслуживание и ремонт по результатам проверки",
        ),
      ],
    },
    {
      title: text(
        "service-unit-details.33eb7e4ae4",
        "Редукторы, мосты и приводы",
      ),
      description: text(
        "service-unit-details.3bd625f077",
        "Разбираемся в источнике шума и люфтов в узлах передачи усилия к колёсам.",
      ),
      works: [
        text(
          "service-unit-details.72805ff7c0",
          "Осмотр редукторов и приводных соединений",
        ),
        text(
          "service-unit-details.56cc29cee9",
          "Проверка состояния уплотнений и креплений",
        ),
        text(
          "service-unit-details.8cf04f0d07",
          "Замена масла и согласованный ремонт",
        ),
      ],
    },
  ],
  electrics: [
    {
      title: text("service-unit-details.941b746611", "Питание и проводка"),
      description: text(
        "service-unit-details.b6602f5869",
        "Проверяем электрические цепи, когда автомобиль не запускается или оборудование работает нестабильно.",
      ),
      works: [
        text(
          "service-unit-details.80b6b4d270",
          "Проверка питания, соединений и проводки",
        ),
        text("service-unit-details.4103f0a4e7", "Поиск утечек тока"),
        text(
          "service-unit-details.d55a6ae3ab",
          "Восстановление согласованных участков цепи",
        ),
      ],
    },
    {
      title: text("service-unit-details.7e46d737fd", "Электронные блоки"),
      description: text(
        "service-unit-details.a2258ffaf9",
        "Сопоставляем ошибки с реальными параметрами и симптомами. Код ошибки сам по себе не означает замену блока.",
      ),
      works: [
        text("service-unit-details.1b365a4dfc", "Компьютерная диагностика"),
        text(
          "service-unit-details.6d271914b4",
          "Проверка связанных датчиков и цепей",
        ),
        text(
          "service-unit-details.a142832c40",
          "Согласование ремонта и настройки",
        ),
      ],
    },
    {
      title: text("service-unit-details.9b5173ba93", "Системы комфорта"),
      description: text(
        "service-unit-details.489ca21917",
        "Находим причины неполадок освещения, стеклоподъёмников и других электрических функций.",
      ),
      works: [
        text("service-unit-details.a85e9db485", "Проверка периодических сбоев"),
        text(
          "service-unit-details.d1f1775ac1",
          "Диагностика подключённого оборудования",
        ),
        text("service-unit-details.9c93522c01", "Проверка функций после работ"),
      ],
    },
  ],
};
export function ServiceUnitDetails({ service }: { service: string }) {
  if (!units[service]) return null;
  return (
    <section className="container section">
      <div className="price-section-heading">
        <div>
          <p className="eyebrow">
            {text("service-unit-details.884787790b", "Подробнее по узлам")}
          </p>
          <h2>
            {service === "transmission"
              ? text("service-unit-details.00e2c609b4", "От коробки до привода")
              : text(
                  "service-unit-details.a0c12d5078",
                  "Электрика: питание, проводка и системы автомобиля",
                )}
          </h2>
        </div>
      </div>
      <div className="service-unit-grid">
        {units[service].map((unit) => (
          <article key={unit.title}>
            <h3>{unit.title}</h3>
            <p>{unit.description}</p>
            <ul>
              {unit.works.map((work) => (
                <li key={work}>{work}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
