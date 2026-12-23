import {
  PRIVACY_EVENT,
  PRIVACY_KEY,
  readPreference,
} from "./privacy-preferences";
import { canonicalPath } from "./routes";
type Metrika = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
const id = 115109100;
let started = false,
  previous = "",
  installed = false;
function allowed() {
  return (
    !!readPreference()?.analytics &&
    !new URLSearchParams(location.search).has("preview") &&
    !location.pathname.startsWith("/admin")
  );
}
function ym(): Metrika {
  const win = window as Window & { ym?: Metrika };
  if (!win.ym) {
    const queue: Metrika = (...args) => {
      (queue.a ??= []).push(args);
    };
    queue.l = Date.now();
    win.ym = queue;
  }
  return win.ym;
}
export function trackPage() {
  if (!allowed()) return;
  if (!started) {
    started = true;
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://mc.yandex.ru/metrika/tag.js";
    script.id = "admiral-metrika";
    document.head.append(script);
    ym()(id, "init", {
      defer: true,
      ssr: true,
      webvisor: true,
      clickmap: true,
      ecommerce: "dataLayer",
      accurateTrackBounce: true,
      trackLinks: true,
    });
  }
  const url = location.origin + canonicalPath(location.pathname).split("?")[0];
  if (url === previous) return;
  let referer = previous;
  if (!referer && document.referrer) {
    try {
      const u = new URL(document.referrer);
      referer = u.origin + u.pathname;
    } catch {
      /* no referrer */
    }
  }
  ym()(id, "hit", url, { title: document.title, referer });
  previous = url;
}
export function installAnalytics() {
  if (installed) return;
  installed = true;
  const update = () => {
    if (!allowed() && started) {
      ym()(id, "destruct");
      document.getElementById("admiral-metrika")?.remove();
      started = false;
      previous = "";
      location.reload();
      return;
    }
    trackPage();
  };
  addEventListener(PRIVACY_EVENT, update);
  addEventListener("storage", (e) => {
    if (!e.key || e.key === PRIVACY_KEY) update();
  });
}
