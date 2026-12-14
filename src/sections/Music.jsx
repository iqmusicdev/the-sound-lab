import AudioFluid from "../components/AudioFluid.jsx";

export default function Music() {
  return (
    <section
      id="music"
      style={{ position: "relative", height: "100vh", background: "var(--bg)" }}
    >
      <AudioFluid src="/audio/demo-loop.wav" />
    </section>
  );
}