import { useEffect, useRef, useState } from "react";
import ChladniSand from "./ChladniSand.jsx";
import { savePoster } from "../lib/poster.js";
import { createTsl01, NOTES, STEPS, TRACKS, startPattern } from "../lib/tsl01.js";

const emptyPattern = () => TRACKS.map(() => Array(STEPS).fill(false));
const KNOBS = [
  ["tempo", "TEMPO", 110, 135, 1, (v) => `${v} BPM`],
  ["cutoff", "FILTER", 0, 1, 0.01, (v) => `${Math.round(v * 100)}%`],
  ["drive", "DRIVE", 0, 1, 0.01, (v) => `${Math.round(v * 100)}%`],
];

export default function Tsl01() {
  const [pattern, setPattern] = useState(startPattern);
  const [knobs, setKnobs] = useState({ tempo: 126, cutoff: 0.5, drive: 0.25 });
  const [wave, setWave] = useState("sawtooth");
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(-1);
  const [pulse, setPulse] = useState(null);
  const [lit, setLit] = useState(-1);
  const engine = useRef(null);
  const state = useRef(null);
  const box = useRef(null);
  state.current = { pattern, wave, ...knobs };

  function getEngine() {
    // Se crea con el primer clic: los navegadores bloquean el audio sin interacción.
    engine.current ??= createTsl01(
      () => state.current,
      (s) => {
        setStep(s);
        // La arena salta con el bombo y con el bajo.
        const { pattern: p } = state.current;
        if (s >= 0 && (p[0][s] || p[3][s])) setPulse({ note: null, strength: p[0][s] ? 0.7 : 0.35 });
      }
    );
    return engine.current;
  }

  function stop() {
    engine.current?.stop();
    setPlaying(false);
  }

  function toggle() {
    if (playing) return stop();
    getEngine().start();
    setPlaying(true);
  }

  function press(i) {
    getEngine().play(NOTES[i].freq);
    setPulse({ note: i, strength: 1 });
    setLit(i);
    setTimeout(() => setLit(-1), 160);
  }

  useEffect(() => {
    engine.current?.apply();
  }, [knobs]);

  useEffect(() => {
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) stop(); // no sigue sonando si te vas de la sección
    });
    observer.observe(box.current);
    const onHide = () => document.hidden && stop();
    const onKey = (event) => {
      if (!visible || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const i = NOTES.findIndex((note) => note.key === event.key.toLowerCase());
      if (i >= 0) press(i);
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("keydown", onKey);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("keydown", onKey);
      engine.current?.dispose();
      engine.current = null;
    };
  }, []);

  const paint = (t, s) =>
    setPattern((p) => p.map((track, i) => (i === t ? track.map((on, j) => (j === s ? !on : on)) : track)));

  return (
    <div className="tsl01" ref={box}>
      <div className="tsl01-head">
        <span>TSL-01 / SAND MACHINE</span>
        <span>PRESS PLAY · TAP THE GRID · PLAY THE KEYS</span>
      </div>

      <div className="tsl01-body">
        <ChladniSand pulse={pulse} />

        <div className="tsl01-panel">
          <div className="tsl01-row">
            <button type="button" className={`tsl01-play ${playing ? "on" : ""}`} onClick={toggle}>
              {playing ? "STOP" : "PLAY"}
            </button>
            <button type="button" onClick={() => setWave(wave === "sawtooth" ? "square" : "sawtooth")}>
              WAVE: {wave === "sawtooth" ? "SAW" : "SQUARE"}
            </button>
            <button type="button" onClick={() => setPattern(emptyPattern())}>CLEAR</button>
            <button type="button" onClick={() => setPattern(startPattern())}>RESET</button>
            <button type="button" onClick={() => savePoster({ sand: box.current.querySelector(".tsl01-sand"), pattern, tempo: knobs.tempo, wave })}>
              SAVE YOUR PATTERN ↓
            </button>
          </div>

          <div className="tsl01-grid">
            {TRACKS.map((name, t) => (
              <div className="tsl01-track" key={name}>
                <span>{name}</span>
                <div>
                  {pattern[t].map((on, s) => (
                    <button
                      key={s}
                      type="button"
                      className={`${on ? "on" : ""} ${step === s ? "now" : ""} ${s % 4 === 0 ? "beat" : ""}`}
                      aria-label={`${name} step ${s + 1}`}
                      aria-pressed={on}
                      onClick={() => paint(t, s)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="tsl01-knobs">
            {KNOBS.map(([id, label, min, max, inc, format]) => (
              <label key={id}>
                <span>{label}<output>{format(knobs[id])}</output></span>
                <input type="range" min={min} max={max} step={inc} value={knobs[id]}
                  onChange={(e) => setKnobs((k) => ({ ...k, [id]: Number(e.target.value) }))} />
              </label>
            ))}
          </div>

          <div className="tsl01-keys">
            {NOTES.map((note, i) => (
              <button key={note.key} type="button" className={lit === i ? "on" : ""}
                onPointerDown={() => press(i)}
                onClick={(e) => e.detail === 0 && press(i)}>
                {note.name}<small>{note.key.toUpperCase()}</small>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
