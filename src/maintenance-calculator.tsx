import { canonicalPath } from "./routes";
import { text } from "./cms";
import { useState } from "react";
import { Calculator } from "lucide-react";
import { models } from "./data";
import { whatsapp, ContactLinks } from "./contact";
import { formatPrice } from "./pricing";
import {
  maintenanceWorks,
  estimateMaintenance,
  maintenanceDraft,
} from "./maintenance-estimate";
import "./maintenance-calculator.css";

export function MaintenanceCalculator() {
  const [mode, setMode] = useState<"scheduled" | "individual">("scheduled");
  const [selected, setSelected] = useState<string[]>(["oil"]);
  const [model, setModel] = useState("");
  const total = estimateMaintenance(mode, selected);
  const hasEstimate =
    mode === "scheduled" ||
    selected.some((id) => maintenanceWorks.some((work) => work.id === id));
  const link = `${whatsapp}?text=${encodeURIComponent(maintenanceDraft(mode, selected, model))}`;
  return (
    <section className="maintenance-calculator container section">
      <a className="text-link" href={canonicalPath("/services")}>
        {text("maintenance-calculator.7ffc2066e2", "Услуги и прайс")}
      </a>
      <p className="eyebrow">
        {text(
          "maintenance-calculator.28ac593455",
          "Обслуживание Mercedes-Benz",
        )}
      </p>
      <h1>{text("maintenance-calculator.4652614c4d", "Рассчитать ТО")}</h1>
      <p className="calculator-intro">
        {text(
          "maintenance-calculator.165940940a",
          "Выберите плановое ТО или отдельные работы. Сразу покажем предварительную стоимость работ; запчасти и расходные материалы считаются отдельно.",
        )}
      </p>
      <div className="calculator-mobile-action">
        <span>
          {text("maintenance-calculator.aedec0d0ca", "Работы")}{" "}
          <strong aria-live="polite">
            {hasEstimate
              ? formatPrice(total)
              : text("maintenance-calculator.5631e5efad", "Выберите работы")}
          </strong>
        </span>
        {hasEstimate && (
          <a href={link} target="_blank" rel="noopener noreferrer">
            {text("maintenance-calculator.b3396bcb59", "Обсудить в WhatsApp")}
          </a>
        )}
      </div>
      <div className="calculator-layout">
        <div className="calculator-options">
          <label className="calculator-model">
            {text("maintenance-calculator.2fe98face8", "Ваш Mercedes")}{" "}
            <span>
              {text(
                "maintenance-calculator.262fbc155d",
                "Необязательно — модель можно уточнить в переписке",
              )}
            </span>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              aria-label={text(
                "maintenance-calculator.914c948388",
                "Модель для расчёта ТО",
              )}
            >
              <option value="">
                {text("maintenance-calculator.77459b9b94", "Выбрать модель")}
              </option>
              {models.map((item) => (
                <optgroup key={item.id} label={item.name}>
                  {item.generations.map((generation) => (
                    <option
                      key={generation}
                      value={`${item.name} ${generation}`}
                    >
                      {item.name} {generation}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <fieldset className="calculator-modes">
            <legend>
              {text(
                "maintenance-calculator.cfb05fff77",
                "Что нужно автомобилю?",
              )}
            </legend>
            <label>
              <input
                type="radio"
                name="maintenance-mode"
                checked={mode === "scheduled"}
                onChange={() => setMode("scheduled")}
              />
              <span>
                <strong>
                  {text("maintenance-calculator.670a7f467e", "Плановое ТО")}
                </strong>
                <small>
                  {text(
                    "maintenance-calculator.4fffe8816a",
                    "От 7 750 ₽ за работу. Состав уточняется по VIN и истории обслуживания.",
                  )}
                </small>
              </span>
            </label>
            <label>
              <input
                type="radio"
                name="maintenance-mode"
                checked={mode === "individual"}
                onChange={() => setMode("individual")}
              />
              <span>
                <strong>
                  {text(
                    "maintenance-calculator.6154e4fabe",
                    "Отдельные работы",
                  )}
                </strong>
                <small>
                  {text(
                    "maintenance-calculator.5f395d0736",
                    "Выберите нужные замены из открытого прайса.",
                  )}
                </small>
              </span>
            </label>
          </fieldset>
          {mode === "individual" && (
            <div className="calculator-inline-total" role="status">
              <span>
                {text("maintenance-calculator.2ca9f63bb0", "Выбранные работы")}
              </span>
              <strong>
                {hasEstimate
                  ? formatPrice(total)
                  : text(
                      "maintenance-calculator.bc20a2aa08",
                      "Выберите работы",
                    )}
              </strong>
            </div>
          )}
          {mode === "individual" && (
            <fieldset className="calculator-works">
              <legend>
                {text("maintenance-calculator.6686fc4c74", "Выберите работы")}
              </legend>
              {maintenanceWorks.map((work) => (
                <label key={work.id}>
                  <input
                    type="checkbox"
                    checked={selected.includes(work.id)}
                    onChange={(e) =>
                      setSelected((current) =>
                        e.target.checked
                          ? [...current, work.id]
                          : current.filter((id) => id !== work.id),
                      )
                    }
                  />
                  <span>{work.name}</span>
                  <strong>{formatPrice(work.price)}</strong>
                </label>
              ))}
            </fieldset>
          )}
        </div>
        <aside
          className="calculator-summary"
          aria-label={text(
            "maintenance-calculator.34ed0cec6e",
            "Предварительный расчёт",
          )}
        >
          <Calculator size={26} strokeWidth={1.4} />
          <p>
            {text(
              "maintenance-calculator.818a291377",
              "Предварительная стоимость работ",
            )}
          </p>
          <strong className="calculator-total" aria-live="polite">
            {hasEstimate
              ? formatPrice(total)
              : text("maintenance-calculator.c73e0da9ae", "Выберите работы")}
          </strong>
          <p className="calculator-note">
            {text(
              "maintenance-calculator.b6cfb9e281",
              "Без запчастей и расходных материалов. Итоговый состав и стоимость согласуем по Вашему автомобилю до начала работ. Плановое ТО и отдельные замены здесь не суммируются.",
            )}
          </p>
          {hasEstimate && (
            <a
              className="button"
              href={link}
              target="_blank"
              rel="noopener noreferrer"
            >
              {text(
                "maintenance-calculator.e1638e7a3c",
                "Обсудить расчёт в WhatsApp",
              )}
            </a>
          )}
          <ContactLinks compact />
          <p className="calculator-note">
            {text(
              "maintenance-calculator.9540fce630",
              "В WhatsApp откроется готовый текст с Вашим выбором. Отправку сообщения подтверждаете Вы.",
            )}
          </p>
        </aside>
      </div>
    </section>
  );
}
