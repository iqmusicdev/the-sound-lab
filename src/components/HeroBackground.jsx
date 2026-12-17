import { useEffect, useState } from "react";

// Video solo en escritorio y sin "reducir movimiento"; en el resto, imagen fija.
const VIDEO_QUERY = "(prefers-reduced-motion: no-preference)";

export default function HeroBackground() {
  const [animate, setAnimate] = useState(() => window.matchMedia(VIDEO_QUERY).matches);

  useEffect(() => {
    const query = window.matchMedia(VIDEO_QUERY);
    const update = () => setAnimate(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const base = import.meta.env.BASE_URL;
  const poster = `${base}video/hero-sand.jpg`;

  return (
    <div className="hero-background" aria-hidden="true">
      {animate ? (
        <video src={`${base}video/hero-sand.mp4`} poster={poster} autoPlay muted loop playsInline />
      ) : (
        <img src={poster} alt="" />
      )}
    </div>
  );
}
