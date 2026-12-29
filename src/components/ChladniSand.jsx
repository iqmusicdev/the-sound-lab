// Arena sobre una placa que vibra: los granos huyen de donde vibra y se juntan en las líneas quietas.
// Canvas 2D (sin WebGL). Solo anima mientras los granos se mueven y está en pantalla.
import { useEffect, useRef } from "react";
import { NOTE_FIGURES, START_FIGURE, scatteredSand, settledSand, stepSand } from "../lib/chladni.js";

const PUFF = 2600; // ms que dura el soplido al llegar la placa
const TICK = 1000 / 60; // la física avanza igual en pantallas de 60 o 144 Hz
const DECAY = 0.98; // cuánto dura la vibración de una nota (más cerca de 1 = más tiempo)

export default function ChladniSand({ pulse }) {
  const canvasRef = useRef(null);
  const api = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const count = window.matchMedia("(max-width: 760px)").matches ? 4000 : 10000;
    const grains = settledSand(count, START_FIGURE);
    const seeds = Float32Array.from({ length: count * 2 }, () => Math.random() - 0.5);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let figure = START_FIGURE;
    let energy = 0;
    let puffStart = null;
    let visible = false;
    let frame = null;
    let last = 0;
    let pending = 0;

    function draw(now) {
      frame = null;
      const size = canvas.width;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "rgba(245,245,240,.88)";
      const dot = Math.max(1.2, size / 420);

      let u = 1; // avance del soplido (1 = terminado)
      if (puffStart !== null) {
        u = Math.max(0, (now - puffStart) / PUFF);
        if (u >= 1) puffStart = null;
      }

      pending = Math.min(pending + (last ? now - last : TICK), TICK * 4);
      last = now;
      for (; pending >= TICK; pending -= TICK) {
        // Durante la primera parte del soplido la arena sigue suelta; luego busca su figura.
        if (u > 0.3 && !still) stepSand(grains, figure, energy);
        else if (still && energy > 0.002) stepSand(grains, figure, energy);
        energy *= DECAY;
      }

      const shake = energy * energy * size * 0.012; // la placa vibra con el golpe
      const time = now * 0.001;

      for (let i = 0; i < count; i++) {
        const sx = seeds[i * 2], sy = seeds[i * 2 + 1];
        let x = grains[i * 2];
        let y = grains[i * 2 + 1];
        let lift = 1 + energy * Math.abs(sx) * (i % 5 === 0 ? 4 : 1.2);

        // Ondas del soplido: salen del centro hacia afuera y se apagan.
        if (u < 1) {
          const dx = x - 0.5, dy = y - 0.5;
          const r = Math.hypot(dx, dy) + 0.0001;
          const front = u * 1.9 - r; // distancia por detrás del frente de la onda
          if (front > 0) {
            const wave = Math.sin(front * 26) * Math.exp(-front * 2.6) * (1 - u);
            x += (dx / r) * wave * 0.09;
            y += (dy / r) * wave * 0.09;
            lift += Math.max(0, wave) * 2.2;
          }
        }

        // La arena nunca queda del todo quieta: tiembla suavemente, como si estuviera viva.
        if (!still) {
          const amp = 0.0022 + energy * 0.004;
          x += Math.sin(time * (5 + sy * 3) + sx * 60) * amp;
          y += Math.cos(time * (4 + sx * 3) + sy * 60) * amp;
          if (i % 40 === 0) lift += Math.max(0, Math.sin(time * 2 + sx * 50)) * 1.1; // destellos
        }

        ctx.fillRect(x * (size - dot) + sy * shake, y * (size - dot) + sx * shake, dot * lift, dot * lift);
      }
      if (visible && (!still || energy > 0.002)) frame = requestAnimationFrame(draw);
    }

    const wake = () => {
      if (frame === null && visible) {
        last = 0;
        frame = requestAnimationFrame(draw);
      }
    };

    api.current = (note, strength) => {
      puffStart = null;
      if (note !== null) figure = NOTE_FIGURES[note % NOTE_FIGURES.length];
      energy = Math.max(energy, still ? 0.05 : strength);
      wake();
    };

    // La transición del Lab deja la arena suelta mientras la placa viaja, y sopla al llegar.
    const scatter = () => {
      figure = START_FIGURE;
      energy = 0;
      puffStart = performance.now() + 1e9; // en espera: arena suelta y sin ondas
      grains.set(scatteredSand(count));
      wake();
    };
    const puff = () => {
      if (still) return;
      scatter();
      puffStart = performance.now();
    };
    canvas.addEventListener("tsl:scatter", scatter);
    canvas.addEventListener("tsl:puff", puff);

    const resize = new ResizeObserver(() => {
      canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio));
      wake();
    });
    resize.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    observer.observe(canvas);

    return () => {
      canvas.removeEventListener("tsl:scatter", scatter);
      canvas.removeEventListener("tsl:puff", puff);
      resize.disconnect();
      observer.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (pulse) api.current?.(pulse.note, pulse.strength);
  }, [pulse]);

  return <canvas ref={canvasRef} className="tsl01-sand" aria-hidden="true" />;
}
