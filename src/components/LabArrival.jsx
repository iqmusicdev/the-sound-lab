// Prueba: "La materia se vuelve instrumento".
// La arena vuelve por la derecha, forma una figura de Chladni en una placa grande
// y la placa se acomoda en el TSL-01. Depende solo del scroll: al subir, se devuelve.
// Para quitarlo: borra <LabArrival /> en App.jsx.
import { useEffect, useRef } from "react";
import { JOURNEY_QUERY, ramp } from "../lib/journey.js";
import { scatteredSand } from "../lib/chladni.js";

// Mismo corte que el TSL-01: en el celular se usan menos granos.
const COUNT = window.matchMedia("(max-width: 760px)").matches ? 4000 : 10000;

const mix = (a, b, t) => a + (b - a) * t;

export default function LabArrival() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const journeyWrap = document.querySelector(".journey");
    const lab = document.querySelector("#lab");
    const plate = lab?.querySelector(".tsl01-sand");
    if (!journeyWrap || !plate) return;

    const query = window.matchMedia(JOURNEY_QUERY);
    // El título del Lab aparece cuando la placa ya pasó, para que no se le monte encima.
    const titles = [...lab.querySelectorAll(".lab-intro > *")];
    const showTitles = (value) => titles.forEach((el) => (el.style.opacity = value));
    const points = scatteredSand(COUNT);
    const font = getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily;
    const seeds = Float32Array.from({ length: COUNT * 3 }, Math.random);
    let enabled = false;
    let progress = 0;
    let frame = null;
    let phase = null; // "loose": arena suelta en viaje; "landed": ya sopló

    // Franja de letras gigantes que se desliza; se repite para cubrir todo el ancho.
    function ribbon(text, y, size, shift, outline, alpha, w) {
      if (alpha <= 0) return;
      ctx.font = `700 ${size}px ${font}`;
      ctx.textBaseline = "middle";
      ctx.globalAlpha = alpha;
      const width = ctx.measureText(text).width;
      for (let x = (((shift % width) + width) % width) - width; x < w; x += width) {
        if (outline) {
          ctx.strokeStyle = "#f5f5f0";
          ctx.lineWidth = 1.2;
          ctx.strokeText(text, x, y);
        } else {
          ctx.fillStyle = "#f5f5f0";
          ctx.fillText(text, x, y);
        }
      }
      ctx.globalAlpha = 1;
    }

    // El recorrido empieza cuando el viento termina y acaba donde te deja el menú "Lab".
    function target() {
      const end = lab.getBoundingClientRect().top + window.scrollY;
      const hero = journeyWrap.querySelector(".hero");
      const journeyEnd = journeyWrap.offsetHeight - hero.offsetHeight;
      const start = journeyEnd - window.innerHeight * 0.12;
      return Math.min(1, Math.max(0, (window.scrollY - start) / Math.max(1, end - start)));
    }

    function draw(q) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio);
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Al final la placa real aparece debajo y esta capa se desvanece.
      const arrived = ramp(0.93, 1, q);
      plate.style.opacity = arrived;
      showTitles(ramp(0.86, 1, q));
      canvas.style.opacity = 1 - arrived;
      if (q < 0.9 && phase !== "loose") {
        phase = "loose";
        plate.dispatchEvent(new CustomEvent("tsl:scatter"));
      } else if (q >= 0.985 && phase !== "landed") {
        phase = "landed";
        plate.dispatchEvent(new CustomEvent("tsl:puff"));
      }
      if (q <= 0 || q >= 1) return;

      const big = Math.min(h * 0.68, w * (w < 760 ? 0.8 : 0.6));
      const real = plate.getBoundingClientRect();
      const move = ramp(0.6, 0.95, q);
      const side = mix(big, real.width, move);
      const left = mix((w - big) / 2, real.left, move);
      const top = mix((h - big) / 2 + 30, real.top, move);

      // Letras detrás de la placa: grandes, tenues y lentas.
      const words = ramp(0.3, 0.5, q) * (1 - ramp(0.78, 0.92, q));
      const time = performance.now() * 0.001;
      const size = Math.min(h * 0.24, w * 0.13);
      ribbon("SHAPE THE SOUND — ", h * 0.34, size, -q * w * 0.5 - time * 18, false, words * 0.09, w);
      ribbon("MATTER IN MOTION — ", h * 0.74, size, q * w * 0.5 + time * 18, false, words * 0.09, w);

      // En vuelo la placa está viva (inclinada, flotando); al llegar se aplana.
      const alive = 1 - ramp(0.76, 0.93, q);
      const tiltX = alive * (0.55 + Math.sin(time * 0.7) * 0.1);
      const tiltY = alive * Math.sin(time * 0.55) * 0.38;
      const spin = alive * Math.sin(time * 0.35) * 0.09;
      const centerX = left + side / 2;
      const centerY = top + side / 2 + Math.sin(time * 1.2) * 10 * alive;
      const cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
      const cosY = Math.cos(tiltY), sinY = Math.sin(tiltY);
      const cosZ = Math.cos(spin), sinZ = Math.sin(spin);
      const depth = side * 2.4; // distancia de la cámara
      const out = { x: 0, y: 0, scale: 1 };

      // Proyecta un punto de la placa (u, v desde el centro; z = altura sobre ella) a la pantalla.
      function project(u, v, z) {
        const a = u * cosZ - v * sinZ, b = u * sinZ + v * cosZ;
        const x = a * cosY + z * sinY;
        const zy = z * cosY - a * sinY;
        const y = b * cosX - zy * sinX;
        const scale = depth / (depth - (zy * cosX + b * sinX));
        out.x = centerX + x * scale;
        out.y = centerY + y * scale;
        out.scale = scale;
        return out;
      }

      function face(z) {
        ctx.beginPath();
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v]) => {
          const p = project((u * side) / 2, (v * side) / 2, z);
          ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
      }

      const solid = ramp(0.35, 0.55, q);
      ctx.globalAlpha = solid;
      // Canto de la placa, con su sombra.
      face(-side * 0.035 * alive);
      ctx.fillStyle = "#24242a";
      ctx.shadowColor = "rgba(0,0,0,.85)";
      ctx.shadowBlur = 60 * ratio;
      ctx.shadowOffsetY = 30 * ratio;
      ctx.fill();
      ctx.shadowColor = "transparent";
      face(0);
      ctx.fillStyle = "#0e0e10";
      ctx.fill();
      ctx.strokeStyle = alive > 0.05 ? "#4a4a50" : "#333";
      ctx.stroke();

      ctx.fillStyle = "#f5f5f0";
      const dot = Math.max(1.2, side / 420);
      for (let i = 0; i < COUNT; i++) {
        const delay = seeds[i * 3] * 0.2;
        const t = ramp(delay, delay + 0.36, q);
        if (t <= 0) continue;
        let u = points[i * 2] - 0.5;
        let v = points[i * 2 + 1] - 0.5;
        // Corrientes que arrastran la arena y ondas que recorren la placa desde el centro.
        u += Math.sin(v * 11 + time * 1.7) * 0.025 * alive;
        v += Math.cos(u * 9 - time * 1.4) * 0.025 * alive;
        u = Math.max(-0.5, Math.min(0.5, u));
        v = Math.max(-0.5, Math.min(0.5, v));
        const wave = Math.sin(Math.hypot(u, v) * 30 - time * 4.5) * alive;
        let z = wave * side * 0.028;
        // Algunos granos flotan sobre la placa y caen al llegar.
        const floating = i % 22 === 0;
        if (floating) z += side * alive * (0.06 + seeds[i * 3 + 1] * 0.22 + Math.sin(time * 1.5 + seeds[i * 3 + 2] * 20) * 0.04);
        const p = project(u * side, v * side, z);
        const fromX = w * (1.02 + seeds[i * 3 + 1] * 0.5);
        const fromY = h * (0.1 + seeds[i * 3 + 2] * 0.8);
        const swirl = Math.sin(t * Math.PI) * (seeds[i * 3 + 2] - 0.5) * h * 0.4;
        const size = dot * p.scale * (1 + Math.max(0, wave) * 0.9 + (floating ? alive * 0.8 : 0));
        ctx.globalAlpha = (0.35 + 0.6 * t) * (1 - 0.45 * Math.max(0, -wave));
        ctx.fillRect(mix(fromX, p.x, t), mix(fromY, p.y, t) + swirl, size, size);
      }
      ctx.globalAlpha = 1;
      // Y una franja en contorno que pasa por delante, para dar profundidad.
      ribbon("TSL-01 · SAND MACHINE · ", top + side * 0.8, size * 0.55, -q * w * 1.1 - time * 40, true, words * 0.6, w);
    }

    function tick() {
      const goal = target();
      progress += (goal - progress) * 0.14;
      const settled = Math.abs(goal - progress) < 0.001;
      if (settled) progress = goal;
      draw(progress);
      // Mientras la placa está en vuelo se redibuja, porque su destino se mueve con el scroll.
      // Con la placa en vuelo se sigue animando aunque el scroll se detenga.
      const words = progress > 0.3 && progress < 0.945;
      frame = settled && !words ? null : requestAnimationFrame(tick);
    }

    const wake = () => {
      if (enabled && frame === null) frame = requestAnimationFrame(tick);
    };

    function setup() {
      // Igual que el viaje del Hero: también en móvil, salvo con "reducir movimiento".
      enabled = query.matches;
      lab.classList.toggle("lab--arrival", enabled);
      if (!enabled) {
        plate.style.opacity = "";
        showTitles("");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      progress = target();
      draw(progress);
      wake();
    }

    const observer = new ResizeObserver(setup);
    observer.observe(journeyWrap);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", setup);
    query.addEventListener("change", setup);
    setup();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", setup);
      query.removeEventListener("change", setup);
      if (frame !== null) cancelAnimationFrame(frame);
      lab.classList.remove("lab--arrival");
      plate.style.opacity = "";
      showTitles("");
    };
  }, []);

  return <canvas ref={canvasRef} className="lab-arrival" aria-hidden="true" />;
}
