// Viaje de scroll Hero → Music: el Hero queda fijo mientras el scroll mueve la escena.
// journey.p va de 0 (Hero normal) a 1 (esfera disuelta). La escena 3D lo lee cada frame.
import { useEffect } from "react";

export const journey = { p: 0 };

// En móvil y con "reducir movimiento" el Hero se comporta como siempre.
export const JOURNEY_QUERY = "(min-width: 761px) and (prefers-reduced-motion: no-preference)";

const DISTANCE = 1.4; // alturas de pantalla que dura el viaje (más = más lento)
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
    let toCenter = { x: 0, y: 0 };

    const vars = ["--j-ui", "--j-sand", "--j-stay", "--j-zoom", "--j-x", "--j-y"];

    function paint() {
      const p = journey.p;
      const move = ramp(0.05, 0.6, p);
      const set = (k, v) => wrap.style.setProperty(k, v);
      set("--j-ui", 1 - ramp(0.02, 0.3, p));
      // La arena acompaña toda la transición y se funde cuando Music ya está llegando.
      const vh = window.innerHeight;
      const after = (window.scrollY - start - length) / vh; // 0 = fin del viaje, en pantallas
      set("--j-sand", 1 - ramp(-0.3, 0.4, after));
      set("--j-stay", `${Math.min(0.4, Math.max(0, after)) * vh}px`); // no sube con el Hero
      set("--j-zoom", 1 + p * 0.2);
      set("--j-x", `${toCenter.x * move}px`);
      set("--j-y", `${toCenter.y * move}px`);
      wrap.classList.toggle("journey--away", p > 0.2);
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
      if (window.scrollY > start + length * 0.3) onLeaveStart();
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
      const vh = window.innerHeight;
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
