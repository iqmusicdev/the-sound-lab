import FrequencyField from "../components/FrequencyField.jsx";
import Tsl01 from "../components/Tsl01.jsx";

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
        <FrequencyField />
        <div className="lab-footerline"><span>EXPERIMENTAL PLAYGROUND</span><span>MORE SYSTEMS IN DEVELOPMENT</span></div>
      </div>
    </section>
  );
}
