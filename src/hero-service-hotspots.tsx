import { canonicalPath } from "./routes";
import { text } from "./cms";
import { Plus } from "lucide-react";

// Positions follow the white SUV's registered 1335 × 701 exterior/cutaway pair.
const parts = [
  {
    id: "transmission",
    title: text(
      "hero-service-hotspots.4a8596a779",
      "КПП, раздатка и редукторы",
    ),
    label: text("hero-service-hotspots.d48ff4b2f6", "Трансмиссия"),
    left: 42,
    top: 63,
    width: 16,
    height: 12,
  },
  {
    id: "engine",
    title: text("hero-service-hotspots.1038e0b72d", "Ремонт двигателя"),
    label: text("hero-service-hotspots.355d8c0ee4", "Двигатель"),
    left: 58,
    top: 29,
    width: 28,
    height: 23,
  },
  {
    id: "suspension",
    title: text("hero-service-hotspots.1e5ee5e58c", "Ходовая и тормоза"),
    label: text(
      "hero-service-hotspots.0604cd3138",
      "Переднее колесо и подвеска",
    ),
    left: 27,
    top: 59,
    width: 20,
    height: 27,
  },
  {
    id: "body",
    title: text("hero-service-hotspots.1b3c33580f", "Кузовной ремонт"),
    label: text("hero-service-hotspots.92a6a32f99", "Кузов"),
    left: 12,
    top: 38,
    width: 19,
    height: 20,
  },
  {
    id: "electrics",
    title: text("hero-service-hotspots.9b6c13f0d1", "Электрика"),
    label: text("hero-service-hotspots.87c7965a1c", "Электрика"),
    left: 32,
    top: 9,
    width: 30,
    height: 22,
  },
];

export function HeroServiceHotspots() {
  return (
    <div
      className="hero-service-hotspots"
      role="group"
      aria-label={text(
        "hero-service-hotspots.b281bc2c61",
        "Услуги по узлам автомобиля",
      )}
    >
      {parts.map((part) => (
        <a
          key={part.id}
          href={canonicalPath(`/services/${part.id}`)}
          className={`hero-part hero-part-${part.id}`}
          aria-label={`${part.label}: ${part.title}`}
          style={{
            left: `${part.left}%`,
            top: `${part.top}%`,
            width: `${part.width}%`,
            height: `${part.height}%`,
          }}
        >
          <span className="hero-part-marker" aria-hidden="true">
            <Plus size={14} />
          </span>
          <span className="hero-part-label">
            <strong>{part.title}</strong>
            <span>
              {text("hero-service-hotspots.681d124002", "Подробнее об услуге")}
            </span>
          </span>
        </a>
      ))}
    </div>
  );
}
