import { heroFloat } from "./heroFloat.js";

// Pantalla de carga "afinando": la arena dispersa se junta en una esfera mientras el contador
// sube hasta 256 Hz (la frecuencia inicial del Hero). Al terminar, la esfera viaja hasta el
// sitio de la escultura 3D, aterriza encima y se funde en metal. El HTML y los estilos están en index.html.
const MIN_TIME = 1800; // ms mínimos, para que no sea un parpadeo
const MAX_TIME = 7000; // si algo no carga, el sitio aparece igual
const TRAVEL = 1300; // ms del viaje de la esfera hasta la escultura
const MELT_AT = 1150; // ms en que el metal empieza a aparecer bajo la arena
const MELT = 900; // ms que tarda el metal en aparecer
const EXIT = 2500; // ms en total, hasta que se va el último grano

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = (test) =>
  new Promise((resolve) => {
    const check = () => (test() ? resolve() : setTimeout(check, 60));
    check();
  });
const ease = (t) => t * t * (3 - 2 * t);
const step = (from, length, t) => ease(Math.min(1, Math.max(0, (t - from) / length)));

export function runLoader() {
  const root = document.getElementById("loader");
  if (!root) return;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sandCanvas = root.querySelector(".loader__sand");
  const waveCanvas = root.querySelector(".loader__wave");
  const counter = root.querySelector(".loader__hz");
  const background = root.querySelector(".loader__bg");
  const info = root.querySelector(".loader__info");
  const sand = sandCanvas.getContext("2d");
  const wave = waveCanvas.getContext("2d");

  // Mientras carga no se hace scroll.
  const block = (event) => event.preventDefault();
  root.addEventListener("wheel", block, { passive: false });
  root.addEventListener("touchmove", block, { passive: false });

  // Cada paso es algo que de verdad tiene que estar listo.
  const steps = [
    document.fonts.ready,
    import("../components/SculptureCanvas.jsx"),
    until(() => document.querySelector(".sculpture-stage canvas")).then(() => wait(350)),
    until(() => {
      const media = document.querySelector(".hero-background video, .hero-background img");
      return media && (media.tagName === "IMG" ? media.complete : media.readyState >= 2);
    }),
  ];
  let done = 0;
  steps.forEach((step) => Promise.resolve(step).catch(() => {}).finally(() => done++));

  // Puntos repartidos de forma pareja sobre una esfera.
  const COUNT = window.matchMedia("(max-width: 760px)").matches ? 1500 : 2800;
  const grains = Array.from({ length: COUNT }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / COUNT;
    const r = Math.sqrt(1 - y * y);
    const a = i * 2.39996;
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sx: Math.random() - 0.5, sy: Math.random() - 0.5, d: Math.random() };
  });

  const start = performance.now();
  let shown = 0;
  let exitStart = null;
  let previous = start;

  function size(canvas, ctx) {
    const ratio = Math.min(2, window.devicePixelRatio);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return [w, h];
  }

  // Dónde está la escultura real, con el mismo tamaño y flotación con que se dibuja.
  function sculpture() {
    const box = document.querySelector(".stage-canvas canvas")?.getBoundingClientRect();
    if (!box || window.scrollY > 40 || box.top > window.innerHeight * 0.8) return null;
    const fit = Math.min(1, (4.414 * box.width) / box.height / 3.6);
    const unit = box.height / 4.414; // píxeles por unidad 3D con esta cámara
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 - heroFloat.y * unit, r: 1.28 * fit * 1.017 * unit };
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - previous) / 1000);
    previous = now;
    const elapsed = now - start;
    const real = elapsed > MAX_TIME ? 1 : done / steps.length;
    const goal = Math.min(real, elapsed / MIN_TIME);
    shown += (goal - shown) * Math.min(1, dt * 7);
    if (goal === 1 && shown > 0.995) {
      shown = 1;
      exitStart ??= now + 250;
    }
    const out = exitStart === null ? 0 : Math.max(0, now - exitStart); // ms desde que terminó de cargar
    const finished = still ? out >= 300 : out >= EXIT;

    counter.textContent = String(Math.round(shown * 256)).padStart(3, "0");

    const [w, h] = size(sandCanvas, sand);
    const target = still ? null : sculpture();
    const travel = target ? step(0, TRAVEL, out) : 0;
    const calm = 1 - travel; // al llegar, la superficie queda lisa como el metal
    const base = Math.min(w, h) * 0.17;
    const cx = w / 2 + ((target?.x ?? w / 2) - w / 2) * travel;
    const cy = h * 0.43 + ((target?.y ?? h * 0.43) - h * 0.43) * travel;
    const radius = base + ((target?.r ?? base) - base) * travel;
    const spin = still ? 0 : elapsed * 0.0006;
    const cos = Math.cos(spin), sin = Math.sin(spin);
    sand.fillStyle = "#f5f5f0";
    for (const g of grains) {
      const gather = still ? 1 : ease(Math.min(1, Math.max(0, (shown - g.d * 0.45) / 0.55)));
      const x = g.x * cos + g.z * sin;
      const z = g.z * cos - g.x * sin;
      // La superficie vibra, más cuanto menos afinada está.
      const ripple = still ? 1 : 1 + Math.sin(g.y * 9 + elapsed * 0.006) * (0.03 + 0.09 * (1 - shown)) * calm;
      const px = cx + x * radius * ripple;
      const py = cy + g.y * radius * ripple;
      const looseX = w / 2 + g.sx * w * 1.1 + Math.sin(elapsed * 0.001 + g.d * 20) * 20;
      const looseY = h * 0.43 + g.sy * h * 1.1 + Math.cos(elapsed * 0.001 + g.sx * 30) * 20;
      // Cada grano se funde en el metal en su propio momento.
      const melted = still ? Math.min(1, out / 300) : step(MELT_AT + 250 + g.d * 650, 450, out);
      sand.globalAlpha = (0.2 + 0.7 * (z + 1) * 0.5) * (1 - melted);
      const dot = (1 + (z + 1) * 0.55) * (1 - 0.5 * melted);
      sand.fillRect(looseX + (px - looseX) * gather, looseY + (py - looseY) * gather, dot, dot);
    }
    sand.globalAlpha = 1;

    // Barra de carga: una onda con ruido que se vuelve limpia a medida que se llena.
    const [bw, bh] = size(waveCanvas, wave);
    const line = (to, color, noise) => {
      wave.strokeStyle = color;
      wave.lineWidth = 1.2;
      wave.beginPath();
      for (let x = 0; x <= to; x += 2) {
        const y = bh / 2 + Math.sin(x * 0.09 - elapsed * 0.008) * bh * 0.22 + (Math.random() - 0.5) * noise;
        x ? wave.lineTo(x, y) : wave.moveTo(x, y);
      }
      wave.stroke();
    };
    line(bw, "rgba(245,245,240,.14)", 0);
    line(bw * shown, "#f5f5f0", still ? 0 : (1 - shown) * bh * 0.7);

    // El sitio aparece mientras la esfera viaja; el metal espera a que la arena haya llegado.
    background.style.opacity = 1 - (still ? Math.min(1, out / 300) : step(150, 1100, out));
    info.style.opacity = 1 - Math.min(1, out / 350);
    const metal = document.querySelector(".stage-canvas");
    if (metal) metal.style.opacity = target && !finished ? step(MELT_AT, MELT, out) : "";

    if (!finished) requestAnimationFrame(frame);
    else root.remove();
  }
  requestAnimationFrame(frame);
}
