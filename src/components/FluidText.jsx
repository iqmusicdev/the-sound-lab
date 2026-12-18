import { useEffect, useRef } from "react";

// Domain-warped fractal noise produces moving smoke-like filaments,
// clipped to the actual letterforms.
const COLORS = [
  [40, 225, 255],
  [70, 125, 255],
  [154, 91, 255],
  [235, 75, 190],
  [65, 225, 175],
];
const fract = (n) => n - Math.floor(n);
const hash = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const smooth = (t) => t * t * (3 - 2 * t);

function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = smooth(fract(x)), fy = smooth(fract(y));
  const a = hash(ix, iy), b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

function fbm(x, y) {
  let value = 0, amplitude = 0.55, total = 0;
  for (let octave = 0; octave < 4; octave++) {
    value += noise(x, y) * amplitude;
    total += amplitude;
    x = x * 2.03 + 17.1;
    y = y * 2.01 - 9.2;
    amplitude *= 0.5;
  }
  return value / total;
}

export default function FluidText({ children, className = "" }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const output = canvas.getContext("2d", { alpha: true });
    const mask = document.createElement("canvas");
    const maskCtx = mask.getContext("2d");
    const low = document.createElement("canvas");
    const lowCtx = low.getContext("2d", { willReadFrequently: true });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 1, height = 1, dpr = 1, time = 0, raf = 0;
    let pointer = { x: 0.5, y: 0.5 }, target = { x: 0.5, y: 0.5 };
    let pixels;

    const resize = () => {
      const style = window.getComputedStyle(root);
      const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const letterSpacing = parseFloat(style.letterSpacing) || 0;
      const probe = document.createElement("canvas").getContext("2d");
      probe.font = font;
      const label = String(children);
      const measured = probe.measureText(label).width + Math.max(0, label.length - 1) * letterSpacing;
      width = Math.max(2, Math.ceil(measured + 4));
      height = Math.max(2, Math.ceil(parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.12));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      mask.width = canvas.width;
      mask.height = canvas.height;
      maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      maskCtx.clearRect(0, 0, width, height);
      maskCtx.font = font;
      maskCtx.letterSpacing = style.letterSpacing;
      maskCtx.textBaseline = "middle";
      maskCtx.fillStyle = "#fff";
      maskCtx.fillText(label, 1, height / 2 + 0.5);
      low.width = Math.min(240, Math.max(48, Math.ceil(width * 0.45)));
      low.height = Math.min(56, Math.max(24, Math.ceil(height * 0.8)));
      pixels = lowCtx.createImageData(low.width, low.height);
    };

    const draw = () => {
      if (!reduced) time += 0.012;
      pointer.x += (target.x - pointer.x) * 0.035;
      pointer.y += (target.y - pointer.y) * 0.035;
      const w = low.width, h = low.height, data = pixels.data;
      const px = (pointer.x - 0.5) * 1.4;
      const py = (pointer.y - 0.5) * 1.4;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const u = x / w, v = y / h;
          const warpX = fbm(u * 3.1 + time * 0.42 + px, v * 2.2 - time * 0.19 + py);
          const warpY = fbm(u * 2.4 - time * 0.23 - py, v * 3.2 + time * 0.31 + px);
          const field = fbm(u * 5.2 + (warpX - 0.5) * 2.8 + time * 0.22 + px,
            v * 3.8 + (warpY - 0.5) * 3.2 - time * 0.16 + py);
          const filaments = fbm(u * 10.5 + (warpX - 0.5) * 5 + time * 0.35,
            v * 7.5 + (warpY - 0.5) * 5 - time * 0.28);
          const density = Math.max(0, Math.min(1, (field * 0.72 + filaments * 0.48 - 0.48) * 3.2));
          const position = fract(field * 1.65 + warpX * 0.55 + time * 0.035) * COLORS.length;
          const ci = Math.floor(position) % COLORS.length;
          const next = (ci + 1) % COLORS.length;
          const blend = smooth(position - Math.floor(position));
          const offset = (y * w + x) * 4;
          for (let channel = 0; channel < 3; channel++) {
            data[offset + channel] = COLORS[ci][channel] * (1 - blend) + COLORS[next][channel] * blend;
          }
          data[offset + 3] = Math.round(density * 255);
        }
      }

      lowCtx.putImageData(pixels, 0, 0);
      output.clearRect(0, 0, width, height);
      output.drawImage(low, 0, 0, width, height);
      output.globalCompositeOperation = "destination-in";
      output.drawImage(mask, 0, 0, width, height);
      output.globalCompositeOperation = "source-over";
      if (!reduced) raf = window.requestAnimationFrame(draw);
    };

    const move = (event) => {
      const rect = root.getBoundingClientRect();
      target = {
        x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
      };
    };
    const leave = () => { target = { x: 0.5, y: 0.5 }; };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    draw();
    return () => {
      observer.disconnect();
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      window.cancelAnimationFrame(raf);
    };
  }, [children]);

  return (
    <span ref={rootRef} className={`fluid-text ${className}`}>
      <span className="fluid-text__accessible">{children}</span>
      <canvas ref={canvasRef} className="fluid-text__canvas" aria-hidden="true" />
    </span>
  );
}
