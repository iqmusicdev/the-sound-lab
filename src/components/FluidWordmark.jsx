import { useEffect, useRef } from "react";

const PALETTE = [
  [90, 220, 255],
  [132, 105, 255],
  [245, 91, 190],
  [255, 177, 86],
  [104, 235, 177],
];

export default function FluidWordmark() {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    const mask = document.createElement("canvas");
    const maskCtx = mask.getContext("2d");
    let width = 0;
    let height = 0;
    let frame = 0;
    let raf = 0;
    let pointer = { x: 0.5, y: 0.5 };
    let target = { x: 0.5, y: 0.5 };
    let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      mask.width = canvas.width;
      mask.height = canvas.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      maskCtx.clearRect(0, 0, width, height);
      maskCtx.fillStyle = "#fff";
      const fontSize = parseFloat(window.getComputedStyle(wrap.parentElement).fontSize) || 17;
      maskCtx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
      maskCtx.textBaseline = "middle";
      maskCtx.letterSpacing = "-1px";
      maskCtx.fillText("THE SOUND LAB", 0, height / 2 + 0.5);
    };

    const draw = () => {
      frame += reducedMotion ? 0 : 0.006;
      pointer.x += (target.x - pointer.x) * 0.045;
      pointer.y += (target.y - pointer.y) * 0.045;
      ctx.clearRect(0, 0, width, height);

      const drift = reducedMotion ? 0 : frame;
      const centers = [
        [width * (0.16 + Math.sin(drift * 1.1) * 0.13 + (pointer.x - 0.5) * 0.2), height * (0.42 + Math.cos(drift * 0.8) * 0.24 + (pointer.y - 0.5) * 0.16)],
        [width * (0.48 + Math.cos(drift * 0.72) * 0.18 + (pointer.x - 0.5) * 0.28), height * (0.56 + Math.sin(drift * 1.25) * 0.25 + (pointer.y - 0.5) * 0.18)],
        [width * (0.82 + Math.sin(drift * 0.9) * 0.12 + (pointer.x - 0.5) * 0.18), height * (0.38 + Math.cos(drift * 1.05) * 0.2 + (pointer.y - 0.5) * 0.14)],
        [width * (0.68 + Math.cos(drift * 1.3) * 0.2), height * (0.78 + Math.sin(drift * 0.65) * 0.16)],
        [width * (0.28 + Math.sin(drift * 0.6) * 0.18), height * (0.2 + Math.cos(drift * 1.4) * 0.15)],
      ];

      centers.forEach(([x, y], i) => {
        const [r, g, b] = PALETTE[i];
        const radius = Math.max(width * 0.52, height * 2.4);
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, .98)`);
        gradient.addColorStop(0.34, `rgba(${r}, ${g}, ${b}, .58)`);
        gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
      });

      // The wordmark is the alpha stencil: color never escapes the letterforms.
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(mask, 0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
      raf = window.requestAnimationFrame(draw);
    };

    const onPointerMove = (event) => {
      const rect = wrap.getBoundingClientRect();
      target = {
        x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
      };
    };
    const onPointerLeave = () => { target = { x: 0.5, y: 0.5 }; };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    wrap.addEventListener("pointermove", onPointerMove);
    wrap.addEventListener("pointerleave", onPointerLeave);
    raf = window.requestAnimationFrame(draw);

    return () => {
      observer.disconnect();
      wrap.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <span className="fluid-wordmark" ref={wrapRef}>
      <span className="fluid-wordmark-fallback">THE SOUND LAB</span>
      <canvas ref={canvasRef} className="fluid-wordmark-canvas" aria-hidden="true" />
      <span className="fluid-wordmark-dot" aria-hidden="true">.</span>
    </span>
  );
}
