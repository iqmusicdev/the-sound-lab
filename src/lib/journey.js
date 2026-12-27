// Viaje de scroll Hero → Music: el Hero queda fijo mientras el scroll mueve la escena.
// journey.p va de 0 (Hero normal) a 1 (la frase ya se la llevó el viento). La escena 3D lo lee cada frame.
import { useEffect } from "react";

export const journey = { p: 0 };

// Con "reducir movimiento" o en pantallas muy bajas (móvil acostado) el Hero se comporta como siempre.
export const JOURNEY_QUERY = "(min-height: 520px) and (prefers-reduced-motion: no-preference)";

export const isSmall = () => window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;

// Momentos del viaje, en fracciones de journey.p (0 a 1).
export const TIMELINE = {
  ui: [0.01, 0.13], // se van textos y controles
  move: [0.02, 0.22], // la esfera viaja al centro
  charge: [0.02, 0.24], // se vuelve cimática: sube frecuencia y ruido
  inhale: [0.21, 0.28], // se contrae un instante antes de romperse
  dissolve: [0.275, 0.34], // la superficie se rompe
  burst: [0.28, 0.48], // los granos salen por toda la pantalla
  gather: [0.47, 0.66], // escriben la frase
  solid: [0.66, 0.72], // la arena se funde en el título sólido
  melt: [0.77, 0.82], // el título vuelve a ser arena
  wind: [0.82, 0.99], // el viento se la lleva
};

const DISTANCE = 2.6; // alturas de pantalla que dura el viaje (más = más lento)
const FOLLOW = 0.14; // suavizado: cuánto se acerca al scroll en cada frame

const clamp = (x) => Math.min(1, Math.max(0, x));
export const ramp = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function useJourney(wrapRef, sectionRef, stageRef, onLeaveStart) {
  useEffect(() => {
    const wrap = wrapRef.current;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const query = window.matchMedia(JOURNEY_QUERY);
    let frame = null;
    let start = 0;
    let length = 1;
    let vh = window.innerHeight;
    let vw = 0;
    let toCenter = { x: 0, y: 0 };

    const vars = ["--j-ui", "--j-sand", "--j-stay", "--j-zoom", "--j-x", "--j-y"];

    function paint() {
      const p = journey.p;
      const move = ramp(...TIMELINE.move, p);
      const set = (k, v) => wrap.style.setProperty(k, v);
      set("--j-ui", 1 - ramp(...TIMELINE.ui, p));
      // La arena acompaña toda la transición y se funde cuando Music ya está llegando.
      const after = (window.scrollY - start - length) / vh; // 0 = fin del viaje, en pantallas
      set("--j-sand", 1 - ramp(-0.3, 0.4, after));
      set("--j-stay", `${Math.min(0.4, Math.max(0, after)) * vh}px`); // no sube con el Hero
      // Al estallar, la onda empuja la arena del fondo.
      const push = Math.exp(-(((p - 0.33) / 0.045) ** 2));
      set("--j-zoom", 1 + p * 0.2 + push * 0.1);
      set("--j-x", `${toCenter.x * move}px`);
      set("--j-y", `${toCenter.y * move}px`);
      wrap.classList.toggle("journey--away", p > TIMELINE.ui[1] - 0.02);
    }

    function tick() {
      const target = clamp((window.scrollY - start) / length);
      journey.p += (target - journey.p) * FOLLOW;
      const settled = Math.abs(target - journey.p) < 0.001;
      if (settled) journey.p = target;
      paint();
      frame = settled ? null : requestAnimationFrame(tick);
    }

    function onScroll() {
      if (!query.matches) return;
      if (window.scrollY > start + length * 0.12) onLeaveStart();
      if (frame === null) frame = requestAnimationFrame(tick);
    }

    function layout() {
      const on = query.matches;
      wrap.classList.toggle("journey--on", on);
      if (!on) {
        journey.p = 0;
        wrap.style.height = "";
        section.style.top = "";
        vars.forEach((v) => wrap.style.removeProperty(v));
        wrap.classList.remove("journey--away");
        return;
      }
      // En el celular la barra del navegador cambia el alto al hacer scroll: se ignora para que no salte.
      if (window.innerWidth !== vw || !isSmall() || Math.abs(window.innerHeight - vh) > 160) vh = window.innerHeight;
      vw = window.innerWidth;
      // Si el Hero es más alto que la pantalla, se fija cuando ya se ha visto entero.
      const top = Math.min(0, vh - section.offsetHeight);
      section.style.top = `${top}px`;
      length = vh * DISTANCE;
      wrap.style.height = `${section.offsetHeight + length}px`;
      start = wrap.getBoundingClientRect().top + window.scrollY - top;
      // Distancia desde el escenario hasta el centro de la pantalla, ya con el Hero fijo.
      const s = section.getBoundingClientRect();
      // offsetLeft/Top se miden desde el Hero y no incluyen el desplazamiento del viaje.
      const cx = s.left + stage.offsetLeft + stage.offsetWidth / 2;
      const cy = top + stage.offsetTop + stage.offsetHeight / 2;
      toCenter = { x: document.documentElement.clientWidth / 2 - cx, y: vh / 2 - cy };
      journey.p = clamp((window.scrollY - start) / length);
      paint();
    }

    const observer = new ResizeObserver(layout);
    observer.observe(section);
    window.addEventListener("resize", layout);
    window.addEventListener("scroll", onScroll, { passive: true });
    query.addEventListener("change", layout);
    layout();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", layout);
      window.removeEventListener("scroll", onScroll);
      query.removeEventListener("change", layout);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);
}
