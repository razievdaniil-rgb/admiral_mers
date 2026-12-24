import { canonicalPath } from "./routes";
import { text, imageAlt } from "./cms";
import { useEffect, useId, useRef, useState } from "react";
import { Pause, Play, ArrowUpRight } from "lucide-react";
import { assetUrl, media } from "./assets";

const chapters = [
  {
    label: text("about-film.b4bbe448fd", "С 1999 года"),
    title: text("about-film.9b87151232", "Здесь начался наш путь"),
    text: text(
      "about-film.a30f4ef421",
      "Адмирала Макарова, 26. Здесь мы работали 25 лет — с командой, увлечённой Mercedes-Benz.",
    ),
    image: media.history,
    alt: text(
      "about-film.37b7351017",
      "Прежний техцентр Адмирал на Адмирала Макарова",
    ),
    duration: 8500,
  },
  {
    label: text("about-film.3a8f6d79cd", "Киевская, 14"),
    title: text("about-film.0604cd3138", "Опыт в каждой детали"),
    text: text(
      "about-film.5ef6514ed3",
      "Сегодня наш основной техцентр находится на Киевской. Та же специализация — только Mercedes-Benz.",
    ),
    image: media.workshop,
    alt: text("about-film.172e1676ed", "Ремонтная зона техцентра на Киевской"),
    duration: 8500,
  },
  {
    label: text("about-film.64d095f2fe", "Два адреса"),
    title: text("about-film.54006483f0", "Продолжаем движение"),
    text: text(
      "about-film.d72a11d264",
      "Вторая точка — Гостиничный проезд, 10А, строение 1.",
    ),
    image: media.hotelWorkshop,
    alt: text(
      "about-film.533eb9a890",
      "Ремонтная зона техцентра на Гостиничном проезде",
    ),
    duration: 8500,
  },
];

export function AboutFilm() {
  const root = useRef<HTMLElement>(null);
  const id = useId();
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [reading, setReading] = useState(false);
  const cameras = useRef<Animation[]>([]);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const running = playing && visible && !reduced && !reading;
  useEffect(() => {
    const images = root.current?.querySelectorAll<HTMLImageElement>(
      ".about-film-shot > img",
    );
    cameras.current = Array.from(images || [], (image, i) => {
      const animation = image.animate(
        [
          {
            transform: i === 1 ? "scale(1.07) translateX(-1%)" : "scale(1.025)",
          },
          {
            transform: i === 1 ? "scale(1.025) translateX(1%)" : "scale(1.085)",
          },
        ],
        { duration: 11000, fill: "both", easing: "cubic-bezier(.2,.35,.45,1)" },
      );
      animation.pause();
      return animation;
    });
    return () => cameras.current.forEach((a) => a.cancel());
  }, []);
  useEffect(() => {
    cameras.current.forEach((a) => a.pause());
    const camera = cameras.current[current];
    if (camera) camera.currentTime = 0;
  }, [current]);
  useEffect(() => {
    const camera = cameras.current[current];
    if (running) camera?.play();
    else camera?.pause();
  }, [current, running]);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(query.matches);
    query.addEventListener("change", change);
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting && !document.hidden),
      { threshold: 0.25 },
    );
    if (root.current) observer.observe(root.current);
    const visibility = () =>
      setVisible(
        !document.hidden &&
          !!root.current &&
          root.current.getBoundingClientRect().bottom > 0 &&
          root.current.getBoundingClientRect().top < innerHeight,
      );
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      query.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(
      () => setCurrent((c) => (c + 1) % chapters.length),
      chapters[current].duration,
    );
    return () => clearTimeout(timer);
  }, [current, running]);
  return (
    <section
      className={`about-film ${running ? "is-playing" : "is-paused"}`}
      ref={root}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setReading(true);
      }}
      onPointerLeave={() => setReading(false)}
      onFocus={() => setReading(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setReading(false);
      }}
      aria-label={text(
        "about-film.58421036b7",
        "История техцентра в фотографиях",
      )}
    >
      <div className="about-film-screen">
        {chapters.map((chapter, i) => (
          <div
            key={chapter.label}
            id={`${id}-${i}`}
            className={`about-film-shot ${current === i ? "is-active" : ""} ${i === 2 ? "is-network" : ""}`}
            aria-hidden={current !== i}
          >
            <img
              src={assetUrl(chapter.image)}
              alt={imageAlt(chapter.image, chapter.alt)}
              loading="lazy"
            />
            <div className="about-film-shade" />
            <div className="about-film-copy">
              <span>{chapter.label}</span>
              <h3>{chapter.title}</h3>
              <p>{chapter.text}</p>
            </div>
            {i === 2 && (
              <div className="about-film-addresses">
                <div>
                  <i />
                  <strong>
                    {text("about-film.35a08ecb0a", "Киевская, 14")}
                  </strong>
                  <span>
                    {text("about-film.44864c96fa", "Основной техцентр")}
                  </span>
                </div>
                <span className="about-film-route" />
                <div>
                  <i />
                  <strong>
                    {text("about-film.83a78b3a43", "Гостиничный проезд")}
                  </strong>
                  <span>
                    {text("about-film.62ef88b54c", "Второй техцентр")}
                  </span>
                </div>
              </div>
            )}
          </div>
        ))}
        <a
          className="about-film-link"
          href={canonicalPath("/about")}
          aria-label={text(
            "about-film.80dd61da7c",
            "Подробнее об истории Адмирала",
          )}
        >
          <ArrowUpRight size={20} />
        </a>
      </div>
      <div className="about-film-controls">
        <div
          className="about-film-chapters"
          role="group"
          aria-label={text("about-film.b746356b9c", "Этапы истории")}
        >
          {chapters.map((chapter, i) => (
            <button
              key={chapter.label}
              aria-pressed={current === i}
              aria-controls={`${id}-${i}`}
              onClick={() => {
                setCurrent(i);
                setPlaying(false);
              }}
            >
              <span className="about-film-progress">
                <i
                  key={`${current}-${running}`}
                  style={{ animationDuration: `${chapter.duration}ms` }}
                />
              </span>
              {chapter.label}
            </button>
          ))}
        </div>
        {!reduced && (
          <button
            className="about-film-play"
            aria-label={
              playing
                ? text("about-film.77acc467d7", "Остановить историю")
                : text("about-film.277fb86052", "Продолжить историю")
            }
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause size={17} /> : <Play size={17} />}
          </button>
        )}
      </div>
    </section>
  );
}
