import { canonicalPath } from "./routes";
import { useEffect, useRef, useState } from "react";
import {
  PRIVACY_EVENT,
  PRIVACY_KEY,
  PRIVACY_SETTINGS_EVENT,
  readPreference,
  savePreference,
} from "./privacy-preferences";

export function usePrivacyPreference() {
  const [preference, setPreference] = useState(readPreference);
  useEffect(() => {
    const update = () => setPreference(readPreference());
    const storage = (event: StorageEvent) => {
      if (!event.key || event.key === PRIVACY_KEY) update();
    };
    addEventListener(PRIVACY_EVENT, update);
    addEventListener("storage", storage);
    return () => {
      removeEventListener(PRIVACY_EVENT, update);
      removeEventListener("storage", storage);
    };
  }, []);
  return preference;
}

export function PrivacyControls() {
  const preference = usePrivacyPreference();
  const dialog = useRef<HTMLDialogElement>(null);
  const [maps, setMaps] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  useEffect(() => {
    const open = () => {
      setMaps(readPreference()?.maps ?? false);
      setAnalytics(readPreference()?.analytics ?? false);
      dialog.current?.showModal();
    };
    addEventListener(PRIVACY_SETTINGS_EVENT, open);
    return () => removeEventListener(PRIVACY_SETTINGS_EVENT, open);
  }, []);
  const choose = (allow: boolean, statistics = false) => {
    savePreference(allow, statistics);
    dialog.current?.close();
  };
  return (
    <>
      {!preference && (
        <aside
          className="privacy-notice"
          aria-label="Cookies и внешние сервисы"
        >
          <div>
            <strong>Cookies и внешние сервисы</strong>
            <p>
              Необходимые cookies обеспечивают работу сайта. Яндекс Карты и
              Яндекс Метрика с Вебвизором включаются только с отдельного
              разрешения в настройках. Выбор сохраняется на этом устройстве на
              180 дней. <a href={canonicalPath("/cookies")}>Подробнее</a>
            </p>
          </div>
          <div className="privacy-actions">
            <button type="button" onClick={() => choose(false)}>
              Только необходимые
            </button>
            <button
              type="button"
              onClick={() => {
                setMaps(false);
                setAnalytics(false);
                dialog.current?.showModal();
              }}
            >
              Настроить
            </button>
          </div>
        </aside>
      )}
      <dialog
        ref={dialog}
        className="privacy-dialog"
        aria-labelledby="privacy-settings-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <h2 id="privacy-settings-title">Настройки cookies</h2>
        <p>
          Техническая сессия нужна только для входа в админку. Карты и аналитика
          необязательны. Отказ не ограничивает просмотр сайта и адресов.
        </p>
        <label className="privacy-option">
          <input
            type="checkbox"
            checked={maps}
            onChange={(e) => setMaps(e.target.checked)}
          />
          <span>
            <strong>Яндекс Карты</strong>
            <br />
            При включении браузер передаст Яндексу IP-адрес, сведения о браузере
            и странице; сервис может использовать свои cookies.
          </span>
        </label>
        <label className="privacy-option">
          <input
            type="checkbox"
            checked={analytics}
            onChange={(e) => setAnalytics(e.target.checked)}
          />
          <span>
            <strong>Яндекс Метрика и Вебвизор</strong>
            <br />
            Разрешаю передачу Яндексу технических данных, просмотров, кликов и
            записей действий на публичных страницах для анализа работы сайта.
            Счётчик 115109100. Разрешение отдельно от карт; действует 180 дней,
            можно отозвать здесь.
          </span>
        </label>
        <p>
          <a
            href={canonicalPath("/cookies")}
            onClick={() => dialog.current?.close()}
          >
            Правила использования cookies
          </a>{" "}
          ·{" "}
          <a
            href={canonicalPath("/privacy")}
            onClick={() => dialog.current?.close()}
          >
            Политика обработки данных
          </a>
        </p>
        <div className="privacy-actions">
          <button type="button" onClick={() => choose(false, false)}>
            Только необходимые
          </button>
          <button type="button" onClick={() => choose(maps, analytics)}>
            Сохранить выбор
          </button>
          <button type="button" onClick={() => dialog.current?.close()}>
            Закрыть
          </button>
        </div>
      </dialog>
    </>
  );
}

export function MapPermission() {
  return (
    <div className="map-permission">
      <h3>Карта по Вашему выбору</h3>
      <p>
        Для загрузки Яндекс Карт требуется обращение к внешнему сервису.
        Разрешить передачу технических данных и использование cookies карты?
      </p>
      <button type="button" onClick={() => savePreference(true)}>
        Разрешить и загрузить карту
      </button>
      <a href={canonicalPath("/cookies")}>Подробнее о данных карты</a>
    </div>
  );
}
