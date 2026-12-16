import { lazy, Suspense, useEffect, useRef, useState } from "react";
import CssSculpture from "../components/CssSculpture.jsx";
import SceneBoundary from "../components/SceneBoundary.jsx";
import CymaticControls from "../components/CymaticControls.jsx";

const SculptureCanvas = lazy(() => import("../components/SculptureCanvas.jsx"));

const MAX_ROTATE_Y = 24;
const MAX_ROTATE_X = 18;
const FOLLOW_SPEED = 8;

const formatAxis = (n) => (n >= 0 ? "+" : "-") + Math.abs(n).toFixed(2);

export default function Hero() {
  const stageRef = useRef(null);
  const readoutRef = useRef(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [variant, setVariant] = useState("liquid");
  const [frequency, setFrequency] = useState(256);
  const [amplitude, setAmplitude] = useState(0.65);

  // target: hacia dónde apunta el cursor. pointer: valor suavizado, compartido con la escena 3D.
  const target = useRef({ x: 0, y: 0 });
  const pointer = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    const stage = stageRef.current;
    const readout = readoutRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = null;
    let last = 0;

    function render(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const k = 1 - Math.exp(-dt * FOLLOW_SPEED);
      const c = pointer.current;
      const t = target.current;
      c.x += (t.x - c.x) * k;
      c.y += (t.y - c.y) * k;

      stage.style.setProperty("--rotate-y", `${c.x * MAX_ROTATE_Y}deg`);
      stage.style.setProperty("--rotate-x", `${c.y * -MAX_ROTATE_X}deg`);
      readout.textContent = `X ${formatAxis(c.x)}  Y ${formatAxis(c.y)}`;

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
      pointer.current.active = true;
      wake();
    }

    function onLeave() {
      target.current.x = 0;
      target.current.y = 0;
      pointer.current.active = false;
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

      <div className="hero-visual">
        <div
          ref={stageRef}
          className="sculpture-stage"
          role="group"
          aria-label="Interactive cymatic sculpture with frequency and amplitude controls"
        >
          <span className="stage-corner corner-tl" aria-hidden="true" />
          <span className="stage-corner corner-tr" aria-hidden="true" />
          <span className="stage-corner corner-bl" aria-hidden="true" />
          <span className="stage-corner corner-br" aria-hidden="true" />

          {!sceneReady && <CssSculpture />}
          <SceneBoundary>
            <Suspense fallback={null}>
              <SculptureCanvas variant={variant} pointer={pointer} frequency={frequency} amplitude={amplitude} onReady={() => setSceneReady(true)} />
            </Suspense>
          </SceneBoundary>

          <div className="stage-frequency" aria-live="polite">
            <span className="stage-frequency-value">{Math.round(frequency)} <small>HZ</small></span>
            <span className="stage-frequency-caption">CYMATIC FREQUENCY</span>
          </div>

          <span className="stage-readout" ref={readoutRef} aria-hidden="true">X +0.00  Y +0.00</span>
        </div>

        <CymaticControls
          frequency={frequency}
          amplitude={amplitude}
          onFrequencyChange={setFrequency}
          onAmplitudeChange={setAmplitude}
        />

        <div className="stage-switch" role="group" aria-label="Sculpture form">
          <button type="button" aria-pressed={variant === "liquid"} className={variant === "liquid" ? "on" : ""} onClick={() => setVariant("liquid")}>RESONANCE</button>
          <button type="button" aria-pressed={variant === "rings"} className={variant === "rings" ? "on" : ""} onClick={() => setVariant("rings")}>RINGS</button>
        </div>
      </div>

      <div className="hero-meta">

        <span>SCROLL TO EXPLORE ↓</span>
        <span>DESIGN / SOUND / CODE</span>
      </div>
    </section>
  );
}