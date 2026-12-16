import AudioFluid from "../components/AudioFluid.jsx";

export default function Music() {
  return (
    <section id="music" className="music-section">
      <div className="music-heading">
        <p className="music-kicker">THE SOUND LAB / 001</p>
        <p className="music-index">A SPACE FOR SOUND EXPERIMENTS</p>
      </div>
      <AudioFluid src="/audio/demo-loop.wav" />
      <div className="music-footer">
        <span>ORIGINAL SOUNDS</span>
        <span>LISTEN WITH HEADPHONES</span>
      </div>
    </section>
  );
}
