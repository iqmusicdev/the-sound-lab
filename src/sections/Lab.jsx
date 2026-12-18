import { useState } from "react";
import FluidText from "../components/FluidText.jsx";

const experiments = [
  { id: "001", category: "VISUAL SYSTEMS", title: "Frequency Field", description: "A living field of particles shaped by invisible frequencies.", tag: "GENERATIVE VISUALS", symbol: "field" },
  { id: "002", category: "SOUND MACHINES", title: "Virtual Synth", description: "Explore oscillators, modulation and evolving tones.", tag: "INTERACTIVE INSTRUMENT", symbol: "synth" },
  { id: "003", category: "SONIC EXPERIMENTS", title: "Sonic Particles", description: "A visual ecosystem responding to rhythm and amplitude.", tag: "AUDIO REACTIVE", symbol: "particles" },
];

function ExperimentVisual({ symbol }) {
  return (
    <div className={`experiment-art experiment-art--${symbol}`} aria-hidden="true">
      {symbol === "field" && <><div className="field-orbit field-orbit--one" /><div className="field-orbit field-orbit--two" /><div className="field-core" /></>}
      {symbol === "synth" && <><div className="synth-wave"><i /><i /><i /><i /><i /><i /><i /></div><div className="synth-keys"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></>}
      {symbol === "particles" && <div className="particle-cloud">{Array.from({ length: 22 }, (_, i) => { const angle = i * 2.399; const radius = 18 + (i % 5) * 15; return <i key={i} style={{ transform: `translate(-50%, -50%) translate(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius}px)`, opacity: 0.3 + (i % 5) * 0.14 }} />; })}</div>}
      <span className="experiment-art__label">INTERACTIVE STUDY / 0{symbol === "field" ? "1" : symbol === "synth" ? "2" : "3"}</span>
    </div>
  );
}

function ExperimentOverlay({ experiment, onClose }) {
  const [value, setValue] = useState(52);
  return (
    <div className="experiment-overlay" role="dialog" aria-modal="true" aria-labelledby="experiment-title">
      <button className="experiment-close" onClick={onClose} type="button" aria-label="Close experiment">× <span>CLOSE</span></button>
      <div className="experiment-overlay__content">
        <p className="eyebrow">THE SOUND LAB / EXPERIMENT {experiment.id}</p>
        <h2 id="experiment-title">{experiment.title}<span>.</span></h2>
        <p>{experiment.description}</p>
        <ExperimentVisual symbol={experiment.symbol} />
        <div className="experiment-control">
          <label htmlFor="experiment-parameter">PARAMETER / {experiment.symbol === "synth" ? "CUTOFF" : "INTENSITY"}</label>
          <output>{value.toString().padStart(2, "0")}%</output>
          <input id="experiment-parameter" type="range" min="0" max="100" value={value} onChange={(event) => setValue(Number(event.target.value))} />
          <span>MOVE THE CONTROL TO EXPLORE THE SYSTEM</span>
        </div>
        <span className="experiment-overlay__note">VISUAL PROTOTYPE — INTERACTION STUDY</span>
      </div>
    </div>
  );
}

export default function Lab() {
  const [active, setActive] = useState(null);
  return (
    <section className="lab-section" id="lab">
      <div className="section-wrap">
        <div className="lab-intro">
          <div>
            <p className="eyebrow">04 / INTERACTIVE EXPERIMENTS</p>
            <h2>Explore the<br /><span><FluidText>invisible.</FluidText></span></h2>
          </div>
          <div className="lab-intro__copy">
            <p>A playground for sound, visuals and creative technology.</p>
            <span>AN OPEN SPACE FOR CURIOSITY — BUILT THROUGH SOUND, CODE & DESIGN.</span>
          </div>
        </div>
        <div className="lab-grid">
          {experiments.map((experiment) => (
            <article className="experiment-card" key={experiment.id}>
              <ExperimentVisual symbol={experiment.symbol} />
              <div className="experiment-card__meta">
                <span>{experiment.id} / {experiment.category}</span>
                <h3>{experiment.title}</h3>
                <p>{experiment.description}</p>
                <button type="button" onClick={() => setActive(experiment)}>LAUNCH EXPERIMENT <span>↗</span></button>
              </div>
            </article>
          ))}
        </div>
        <div className="lab-footerline"><span>EXPERIMENTAL PLAYGROUND</span><span>MORE SYSTEMS IN DEVELOPMENT</span></div>
      </div>
      {active && <ExperimentOverlay experiment={active} onClose={() => setActive(null)} />}
    </section>
  );
}
