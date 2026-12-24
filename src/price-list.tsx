import { canonicalPath } from "./routes";
import { text } from "./cms";
import { useId, useState } from "react";
import { Search, X } from "lucide-react";
import { prices, searchPrices, formatPrice } from "./pricing";
import { telegram, ContactLinks } from "./contact";
export function PopularPrices() {
  return (
    <section
      className="popular-prices container section"
      aria-labelledby="popular-title"
    >
      <div className="price-section-heading">
        <div>
          <p className="eyebrow">
            {text("price-list.3538a1ef2e", "Понятно до визита")}
          </p>
          <h2 id="popular-title">
            {text("price-list.db3defda18", "Популярные работы")}
          </h2>
        </div>
        <a className="text-link" href={canonicalPath("/services")}>
          {text("price-list.a917ca757a", "Все услуги и цены")}
        </a>
      </div>
      <div className="popular-price-grid">
        {["to", "xentry", "pads", "brake-fluid"].map((id, i) => {
          const item = prices.find((p) => p.id === id)!;
          return (
            <a
              className="popular-price-card"
              href={canonicalPath(`/services/${item.service}`)}
              key={id}
            >
              <span className="price-card-index">0{i + 1}</span>
              <h3>{item.name}</h3>
              <strong>{formatPrice(item.price)}</strong>
            </a>
          );
        })}
      </div>
      <p className="price-note">
        {text(
          "price-list.53f4041ba0",
          "Стоимость работ — без запчастей и расходных материалов. Итоговую сумму согласуем с Вами до начала ремонта.",
        )}
      </p>
    </section>
  );
}
export function PriceList({ service }: { service?: string }) {
  const [query, setQuery] = useState("");
  const id = useId();
  const items = searchPrices(query, service);
  if (service && !items.length) {
    return (
      <section className="price-list container section">
        <div className="price-section-heading">
          <div>
            <p className="eyebrow">
              {text("price-list.fe4f4f270d", "Индивидуальные работы")}
            </p>
            <h2>{text("price-list.cca40327e9", "Обсудим Вашу задачу")}</h2>
          </div>
        </div>
        <p className="service-price-explanation">
          {text(
            "price-list.e41d64db57",
            "Опишите, что Вы хотите сделать, или пришлите фотографии. Состав работ и стоимость согласуем с Вами до начала ремонта.",
          )}
        </p>
        <ContactLinks compact />
        <a className="text-link" href={canonicalPath("/services")}>
          {text("price-list.907bdcbc11", "Посмотреть прайс на другие работы")}
        </a>
      </section>
    );
  }
  return (
    <section className="price-list container section" aria-labelledby={id}>
      <div className="price-section-heading">
        <div>
          <p className="eyebrow">
            {text("price-list.4708f9c61a", "Стоимость работ")}
          </p>
          <h2 id={id}>
            {service
              ? text("price-list.54a462dce3", "Цены по направлению")
              : text("price-list.dc7d6256d1", "Найдите нужную работу")}
          </h2>
        </div>
        <p>
          {text(
            "price-list.ecc4ba5567",
            "Выбирать модель и разбираться в категориях не нужно.",
          )}
        </p>
      </div>
      {!service && (
        <div className="price-search">
          <Search size={21} />
          <label className="sr-only" htmlFor={`${id}-search`}>
            {text("price-list.ec23bffbd8", "Найти услугу в прайсе")}
          </label>
          <input
            id={`${id}-search`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={text(
              "price-list.dee71b933e",
              "Например: тормозная жидкость, масло или ТО",
            )}
          />
          {query && (
            <button
              aria-label={text("price-list.a07eccc182", "Очистить поиск")}
              onClick={() => setQuery("")}
            >
              <X size={19} />
            </button>
          )}
        </div>
      )}
      <p className="price-note">
        {text(
          "price-list.a1e1e86414",
          "Цены «от» за работу. Запчасти и расходные материалы оплачиваются отдельно, подбираются по VIN. Точную стоимость согласуем до начала работ.",
        )}
      </p>
      <div className="price-result-count" role="status">
        {query
          ? `Найдено работ: ${items.length}`
          : `${items.length} работ с открытой стоимостью`}
      </div>
      <div className="price-rows">
        {items.map((item) => (
          <article className="price-row" key={item.id}>
            <a href={canonicalPath(`/services/${item.service}`)}>
              {item.name}
              <span>
                {text("price-list.3caffc05c7", "Подробнее о направлении")}
              </span>
            </a>
            <strong>{formatPrice(item.price)}</strong>
            <a
              className="price-chat"
              href={telegram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Обсудить в Telegram: ${item.name}`}
            >
              {text("price-list.0c4d6bf326", "Обсудить")}
            </a>
          </article>
        ))}
      </div>
      {!items.length && (
        <div className="price-empty">
          <h3>{text("price-list.498d663197", "Не нашли нужную работу?")}</h3>
          <p>
            {text(
              "price-list.392e98bd37",
              "Опишите задачу или пришлите фото. Мы занимаемся всеми направлениями ремонта Mercedes-Benz.",
            )}
          </p>
          <ContactLinks compact />
        </div>
      )}
      <p className="price-note price-list-end">
        {text(
          "price-list.46c2539655",
          "Кузовной ремонт, детейлинг, дооснащение и другие индивидуальные задачи — обсудите напрямую с техцентром.",
        )}{" "}
        <a href={telegram} target="_blank" rel="noopener noreferrer">
          {text("price-list.13d182f2d8", "Написать в Telegram")}
        </a>
      </p>
    </section>
  );
}
