// Arena sobre una placa que vibra: los granos huyen de donde vibra y se juntan en las líneas quietas.
// Canvas 2D (sin WebGL). Solo anima mientras los granos se mueven y está en pantalla.
import { useEffect, useRef } from "react";

const FIGURES = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [4, 5]];

export default function ChladniSand({ pulse }) {
  const canvasRef = useRef(null);
  const api = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const count = window.matchMedia("(max-width: 760px)").matches ? 1600 : 3000;
    const grains = Float32Array.from({ length: count * 2 }, Math.random);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let [m, n] = FIGURES[2];
    let energy = 1;
    let visible = false;
    let frame = null;

    function draw() {
      frame = null;
      const size = canvas.width;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "rgba(245,245,240,.92)";
      const dot = Math.max(1.5, size / 300);
      for (let i = 0; i < count; i++) {
        let x = grains[i * 2];
        let y = grains[i * 2 + 1];
        const nx = n * Math.PI, mx = m * Math.PI;
        const f = Math.cos(nx * x) * Math.cos(mx * y) - Math.cos(mx * x) * Math.cos(nx * y);
        const gx = -nx * Math.sin(nx * x) * Math.cos(mx * y) + mx * Math.sin(mx * x) * Math.cos(nx * y);
        const gy = -mx * Math.cos(nx * x) * Math.sin(mx * y) + nx * Math.cos(mx * x) * Math.sin(nx * y);
        // Cada grano se acerca a la línea quieta más próxima y rebota según la energía del golpe.
        const pull = (0.07 * f) / (gx * gx + gy * gy + 4);
        const jump = 0.002 + Math.abs(f) * 0.03 * energy;
        x += -gx * pull + (Math.random() - 0.5) * jump;
        y += -gy * pull + (Math.random() - 0.5) * jump;
        grains[i * 2] = x = Math.min(1, Math.max(0, x));
        grains[i * 2 + 1] = y = Math.min(1, Math.max(0, y));
        ctx.fillRect(x * (size - dot), y * (size - dot), dot, dot);
      }
      energy *= 0.95;
      // Tras el último golpe los granos se asientan un momento y luego se detiene.
      if (energy > 0.002 && visible) frame = requestAnimationFrame(draw);
    }

    const wake = () => {
      if (frame === null && visible) frame = requestAnimationFrame(draw);
    };

    api.current = (note, strength) => {
      if (note !== null) [m, n] = FIGURES[note % FIGURES.length];
      energy = Math.max(energy, still ? 0.05 : strength);
      wake();
    };

    const resize = new ResizeObserver(() => {
      canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio));
      energy = Math.max(energy, 0.3);
      wake();
    });
    resize.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    });
    observer.observe(canvas);

    return () => {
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
