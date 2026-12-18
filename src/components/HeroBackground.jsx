import { useEffect, useRef, useState } from "react";

// Video en todas las pantallas; imagen fija solo con "reducir movimiento".
const VIDEO_QUERY = "(prefers-reduced-motion: no-preference)";

// hero-sand.mp4 dura 9 s: 8 s de ciclo + 1 s que repite el comienzo.
// En ese segundo extra, una segunda copia arranca desde cero y aparece encima.
const LOOP = 8;
const FADE = 1;

const layer = (first) => ({ position: "absolute", inset: 0, opacity: first ? 1 : 0, zIndex: 0 });

export default function HeroBackground() {
  const [animate, setAnimate] = useState(() => window.matchMedia(VIDEO_QUERY).matches);
  const first = useRef(null);
  const second = useRef(null);

  useEffect(() => {
    const query = window.matchMedia(VIDEO_QUERY);
    const update = () => setAnimate(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!animate) return;
    let front = first.current;
    let back = second.current;
    let fading = false;
    let frame;

    const tick = () => {
      if (!fading && front.currentTime >= LOOP) {
        fading = true;
        back.currentTime = front.currentTime - LOOP;
        front.style.zIndex = 0;
        back.style.zIndex = 1;
        back.play().catch(() => {});
      } else if (fading) {
        const progress = Math.min(1, back.currentTime / FADE);
        back.style.opacity = progress;
        if (progress === 1) {
          front.pause();
          front.currentTime = 0;
          front.style.opacity = 0;
          [front, back] = [back, front];
          fading = false;
        }
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate]);

  const base = import.meta.env.BASE_URL;
  const poster = `${base}video/hero-sand.jpg`;
  const src = `${base}video/hero-sand.mp4`;

  return (
    <div className="hero-background" aria-hidden="true">
      {animate ? (
        <>
          <video ref={first} src={src} poster={poster} style={layer(true)} autoPlay muted playsInline preload="auto" />
          <video ref={second} src={src} style={layer(false)} muted playsInline preload="auto" />
        </>
      ) : (
        <img src={poster} alt="" />
      )}
    </div>
  );
}
