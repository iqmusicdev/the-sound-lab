// Entrada de las secciones ligada al scroll: cada bloque sube y aparece a medida que
// entra en pantalla (y se revierte al volver). Usa "translate" para no pisar otros transform.
import { useEffect } from "react";

const BLOCKS = [
  ".music-heading", ".music-intro", ".music-rings-stage", ".spotify-player",
  ".store-intro", ".store-card", ".lab-intro", ".experiment-card",
  ".about-section > .eyebrow", ".about-content",
].join(",");

const RISE = 60; // píxeles que sube cada bloque
const STAGGER = 45; // retraso entre columnas vecinas, en píxeles de scroll

export function useReveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = [...document.querySelectorAll(BLOCKS)].map((el) => ({ el, offset: 0 }));
    let frame = null;

    function paint() {
      frame = null;
      const vh = window.innerHeight;
      const atEnd = window.scrollY + vh >= document.documentElement.scrollHeight - 2;
      for (const item of items) {
        const box = item.el.getBoundingClientRect();
        const column = box.left > window.innerWidth * 0.6 ? 2 : box.left > window.innerWidth * 0.3 ? 1 : 0;
        const top = box.top - item.offset + column * STAGGER;
        const t = atEnd ? 1 : Math.min(1, Math.max(0, (vh * 0.96 - top) / (vh * 0.3)));
        const eased = t * t * (3 - 2 * t);
        item.offset = (1 - eased) * RISE;
        item.el.style.opacity = eased;
        item.el.style.translate = `0 ${item.offset}px`;
      }
    }
    const request = () => {
      if (frame === null) frame = requestAnimationFrame(paint);
    };

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    // Con teclado, lo que recibe el foco nunca queda invisible.
    const onFocus = () => request();
    document.addEventListener("focusin", onFocus);
    paint();

    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      document.removeEventListener("focusin", onFocus);
      if (frame !== null) cancelAnimationFrame(frame);
      items.forEach(({ el }) => {
        el.style.opacity = "";
        el.style.translate = "";
      });
    };
  }, []);
}
