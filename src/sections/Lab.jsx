import Tsl01 from "../components/Tsl01.jsx";

const experiments = [
  { id: "001", category: "VISUAL SYSTEMS", title: "Frequency Field", description: "A living field of particles shaped by invisible frequencies.", tag: "GENERATIVE VISUALS", symbol: "field" },
  { id: "003", category: "SONIC EXPERIMENTS", title: "Sonic Particles", description: "A visual ecosystem responding to rhythm and amplitude.", tag: "AUDIO REACTIVE", symbol: "particles" },
];

function ExperimentVisual({ symbol }) {
  return (
    <div className={`experiment-art experiment-art--${symbol}`} aria-hidden="true">
      {symbol === "field" && <><div className="field-orbit field-orbit--one" /><div className="field-orbit field-orbit--two" /><div className="field-core" /></>}
      {symbol === "particles" && <div className="particle-cloud">{Array.from({ length: 22 }, (_, i) => { const angle = i * 2.399; const radius = 18 + (i % 5) * 15; return <i key={i} style={{ transform: `translate(-50%, -50%) translate(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius}px)`, opacity: 0.3 + (i % 5) * 0.14 }} />; })}</div>}
      <span className="experiment-art__label">INTERACTIVE STUDY / 0{symbol === "field" ? "1" : "2"}</span>
    </div>
  );
}

export default function Lab() {
  return (
    <section className="lab-section" id="lab">
      <div className="section-wrap">
        <div className="lab-intro">
          <div>
            <p className="eyebrow">04 / INTERACTIVE EXPERIMENTS</p>
            <h2>Explore the<br /><span>invisible.</span></h2>
          </div>
          <div className="lab-intro__copy">
            <p>A playground for sound, visuals and creative technology.</p>
            <span>AN OPEN SPACE FOR CURIOSITY — BUILT THROUGH SOUND, CODE & DESIGN.</span>
          </div>
        </div>
        <Tsl01 />
        <div className="lab-grid lab-grid--soon">
          {experiments.map((experiment) => (
            <article className="experiment-card" key={experiment.id}>
              <ExperimentVisual symbol={experiment.symbol} />
              <div className="experiment-card__meta">
                <span>{experiment.id} / {experiment.category}</span>
                <h3>{experiment.title}</h3>
                <p>{experiment.description}</p>
                <span className="experiment-card__soon">COMING SOON</span>
              </div>
            </article>
          ))}
        </div>
        <div className="lab-footerline"><span>EXPERIMENTAL PLAYGROUND</span><span>MORE SYSTEMS IN DEVELOPMENT</span></div>
      </div>
    </section>
  );
}
