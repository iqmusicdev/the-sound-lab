import AudioFluid from "../components/AudioFluid.jsx";

export default function Music() {
  return (
    <section
      id="music"
      className="music-section"
    >
      <AudioFluid src="/audio/demo-loop.wav" />
    </section>
  );
}