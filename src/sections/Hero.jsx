import { lazy, Suspense, useEffect, useRef, useState } from "react";
import SceneBoundary from "../components/SceneBoundary.jsx";
import CymaticControls from "../components/CymaticControls.jsx";
import HeroBackground from "../components/HeroBackground.jsx";
import { createHeroSound } from "../lib/heroSound.js";
import { useJourney, JOURNEY_QUERY } from "../lib/journey.js";

const SculptureCanvas = lazy(() => import("../components/SculptureCanvas.jsx"));
const SandBurst = lazy(() => import("../components/SandBurst.jsx"));

const MAX_ROTATE_Y = 24;
const MAX_ROTATE_X = 18;
const FOLLOW_SPEED = 8;
const AMPLITUDE = 1; // deformación de la figura, fija al 100%
const TRACK_URL = `${import.meta.env.BASE_URL}audio/scape.mp3`;
const SOUND_MODES = ["off", "tone"];

const formatAxis = (n) => (n >= 0 ? "+" : "-") + Math.abs(n).toFixed(2);

export default function Hero() {
  const stageRef = useRef(null);
  const readoutRef = useRef(null);
  const [frequency, setFrequency] = useState(256);
  const [noise, setNoise] = useState(0);
  const [soundMode, setSoundMode] = useState("off");
  const soundRef = useRef(null);
  const sectionRef = useRef(null);
  const journeyRef = useRef(null);
  // El estallido solo existe donde hay viaje de scroll (escritorio, con movimiento).
  const [withBurst, setWithBurst] = useState(() => window.matchMedia(JOURNEY_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(JOURNEY_QUERY);
    const update = () => setWithBurst(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Los controles se ocultan durante el viaje, así que el sonido se apaga con ellos.
  useJourney(journeyRef, sectionRef, stageRef, () => {
    soundRef.current?.play("off");
    setSoundMode("off");
  });

  function changeSound(mode) {
    soundRef.current ??= createHeroSound(TRACK_URL);
    soundRef.current.play(mode, frequency); // dentro del clic, requisito de iOS
    soundRef.current.update(frequency, noise);
    setSoundMode(mode);
  }

  useEffect(() => {
    soundRef.current?.update(frequency, noise);
  }, [frequency, noise]);

  // Se apaga al salir del Hero (para no sonar encima de Music) o al cambiar de pestaña.
  useEffect(() => {
    const off = () => {
      soundRef.current?.play("off");
      setSoundMode("off");
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) off();
    });
    observer.observe(sectionRef.current);
    const onHide = () => document.hidden && off();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, []);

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
    <div ref={journeyRef} className="journey" id="home">
    <section ref={sectionRef} className="hero section-wrap">
      <HeroBackground />
      <div className="hero-copy">
        <p className="eyebrow"><span className="status-dot" /> MUSIC PRODUCER & CREATIVE DEVELOPER</p>
        <h1>Exploring the<br />space between<br /><span>Sound &amp; Design.</span></h1>
        <p className="hero-description">
          An independent creative space by Andrés Restrepo.
          Exploring sound, digital experiences and visual experimentation.
        </p>
        <a className="text-link" href="#music">EXPLORE SELECTED WORK <span>↗</span></a>
      </div>

      <div className="hero-visual">
        <div
          ref={stageRef}
          className="sculpture-stage"
          role="group"
          aria-label="Interactive cymatic sculpture with frequency and noise controls"
        >
          <span className="stage-corner corner-tl" aria-hidden="true" />
          <span className="stage-corner corner-tr" aria-hidden="true" />
          <span className="stage-corner corner-bl" aria-hidden="true" />
          <span className="stage-corner corner-br" aria-hidden="true" />

          <SceneBoundary>
            <Suspense fallback={null}>
              <SculptureCanvas pointer={pointer} frequency={frequency} amplitude={AMPLITUDE} noise={soundMode === "off" ? 0 : noise} sound={soundRef} active={soundMode !== "off"} />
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
          noise={noise}
          onFrequencyChange={setFrequency}
          onNoiseChange={setNoise}
        />

        <div className="stage-switch" role="group" aria-label="Sound source">
          {SOUND_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              className={soundMode === mode ? "on" : ""}
              aria-pressed={soundMode === mode}
              onClick={() => changeSound(mode)}
            >
              {mode.toUpperCase()}
            </button>
          ))}
        </div>

      </div>

      <div className="hero-meta">

        <span>SCROLL TO EXPLORE ↓</span>
        <span>DESIGN / SOUND / CODE</span>
      </div>
    </section>
    {withBurst && (
      <>
        <p className="sr-only">Sound becomes matter.</p>
        <SceneBoundary>
          <Suspense fallback={null}>
            <SandBurst stageRef={stageRef} />
          </Suspense>
        </SceneBoundary>
      </>
    )}
    </div>
  );
}