import { useEffect, useRef } from "react";

// Cuánto gira la escultura como máximo (grados) y qué tan rápido persigue al cursor.
const MAX_ROTATE_Y = 24;
const MAX_ROTATE_X = 18;
const FOLLOW_SPEED = 8;

const formatAxis = (n) => (n >= 0 ? "+" : "-") + Math.abs(n).toFixed(2);

export default function Hero() {
  const stageRef = useRef(null);
  const sculptureRef = useRef(null);
  const readoutRef = useRef(null);

  // target: hacia dónde apunta el cursor. current: dónde está la escultura ahora.
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const stage = stageRef.current;
    const sculpture = sculptureRef.current;
    const readout = readoutRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = null;
    let last = 0;

    function render(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      // Amortiguación independiente de la tasa de refresco.
      const k = 1 - Math.exp(-dt * FOLLOW_SPEED);
      const c = current.current;
      const t = target.current;
      c.x += (t.x - c.x) * k;
      c.y += (t.y - c.y) * k;

      sculpture.style.setProperty("--rotate-y", `${c.x * MAX_ROTATE_Y}deg`);
      sculpture.style.setProperty("--rotate-x", `${c.y * -MAX_ROTATE_X}deg`);
      readout.textContent = `X ${formatAxis(c.x)}  Y ${formatAxis(c.y)}`;

      // Si ya llegó (casi) a su destino, el bucle se duerme.
      if (Math.abs(t.x - c.x) < 0.0005 && Math.abs(t.y - c.y) < 0.0005) {
        c.x = t.x;
        c.y = t.y;
        frame = null;
      } else {
        frame = requestAnimationFrame(render);
      }
    }

    function wake() {
      if (frame === null) {
        last = performance.now();
        frame = requestAnimationFrame(render);
      }
    }

    function onMove(event) {
      if (reduceMotion.matches) return;
      const bounds = stage.getBoundingClientRect();
      target.current.x = (event.clientX - bounds.left) / bounds.width - 0.5;
      target.current.y = (event.clientY - bounds.top) / bounds.height - 0.5;
      wake();
    }

    function onLeave() {
      target.current.x = 0;
      target.current.y = 0;
      wake();
    }

    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);
    stage.addEventListener("pointercancel", onLeave);

    return () => {
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("pointercancel", onLeave);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section className="hero section-wrap" id="home">
      <div className="hero-copy">
        <p className="eyebrow"><span className="status-dot" /> MUSIC PRODUCER & CREATIVE DEVELOPER</p>
        <h1>Exploring the<br />space between<br /><span>sound & design.</span></h1>
        <p className="hero-description">
          An independent creative space by Andrés Restrepo.
          Exploring sound, digital experiences and visual experimentation.
        </p>
        <a className="text-link" href="#projects">EXPLORE SELECTED WORK <span>↗</span></a>
      </div>

      <div
        ref={stageRef}
        className="sculpture-stage"
        role="img"
        aria-label="Interactive abstract sculpture, form study number 001"
      >
        <span className="stage-corner corner-tl" aria-hidden="true" />
        <span className="stage-corner corner-tr" aria-hidden="true" />
        <span className="stage-corner corner-bl" aria-hidden="true" />
        <span className="stage-corner corner-br" aria-hidden="true" />

        <div ref={sculptureRef} className="sculpture">
          <div className="sculpture-core" />
          <div className="sculpture-ring ring-one" />
          <div className="sculpture-ring ring-two" />
          <div className="sculpture-ring ring-three" />
          <div className="sculpture-glow" />
        </div>

        <span className="stage-label">FORM STUDY Nº 001</span>
        <span className="stage-readout" ref={readoutRef} aria-hidden="true">X +0.00  Y +0.00</span>
        <span className="stage-hint">MOVE YOUR CURSOR TO INTERACT</span>
      </div>

      <div className="hero-meta">
        <span>BASED IN BOGOTÁ, COLOMBIA</span>
        <span>SCROLL TO EXPLORE ↓</span>
        <span>DESIGN / SOUND / CODE</span>
      </div>
    </section>
  );
}