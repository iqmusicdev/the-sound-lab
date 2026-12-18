import { useEffect, useRef, useState } from "react";

// Video en pantallas con movimiento habilitado; imagen fija al reducir movimiento.
const VIDEO_QUERY = "(prefers-reduced-motion: no-preference)";

// hero-sand.mp4 dura 9 s: 8 s de ciclo + 1 s para fundir con la siguiente copia.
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
    let inView = false;
    let active = false;
    let frame = null;

    const schedule = () => {
      if (active && frame === null) frame = requestAnimationFrame(tick);
    };

    const tick = () => {
      frame = null;
      if (!active) return;

      if (!fading && front.currentTime >= LOOP) {
        fading = true;
        back.currentTime = front.currentTime - LOOP;
        front.style.zIndex = 0;
        back.style.zIndex = 1;
        back.play().catch(() => {});
      } else if (fading) {
        const progress = Math.min(1, back.currentTime / FADE);
        back.style.opacity = String(progress);
        if (progress >= 1) {
          front.pause();
          front.currentTime = 0;
          front.style.opacity = "0";
          [front, back] = [back, front];
          fading = false;
        }
      }

      schedule();
    };

    const syncPlayback = () => {
      const shouldPlay = inView && document.visibilityState === "visible";
      if (shouldPlay === active) return;
      active = shouldPlay;

      if (active) {
        front.play().catch(() => {});
        if (fading) back.play().catch(() => {});
        schedule();
      } else {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        first.current?.pause();
        second.current?.pause();
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.01 });

    observer.observe(first.current.parentElement);
    document.addEventListener("visibilitychange", syncPlayback);
    syncPlayback();

    return () => {
      active = false;
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      if (frame !== null) cancelAnimationFrame(frame);
      first.current?.pause();
      second.current?.pause();
    };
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
