import { useEffect, useRef, useState } from "react";
import { fluidSimulation } from "../lib/fluidSimulation";
import { createAudioReactive } from "../lib/audioReactive";
import "./FluidBackground.css";
import "./AudioFluid.css";

const CHARCOAL = { r: 11, g: 11, b: 11 };

function whiteInk() {
  const v = 0.55 + Math.random() * 0.45;
  return { r: v, g: v, b: v * 1.02 };
}

export default function AudioFluid({ src = "/audio/demo-loop.wav" }) {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const sim = fluidSimulation(canvas, {
      color: whiteInk,
      orbit: false, // aquí el movimiento lo pone el sonido, no el cursor automático
      config: {
        BACK_COLOR: CHARCOAL,
        DENSITY_DISSIPATION: 0.95,  // el humo se disipa antes: menos "lleno"
        VELOCITY_DISSIPATION: 0.94, // el movimiento no viaja tan lejos
        CURL: 22,                   // remolinos más suaves
        SPLAT_RADIUS: 0.12,         // manchas más pequeñas y definidas
        BURST_GAIN: 3.0,
        ORBIT_GAIN: 1.1
      }
    });

    // El <audio> se crea aquí (no en el JSX) para que cada montaje tenga el suyo:
    // un elemento solo puede conectarse una vez a un AudioContext.
    const audio = new Audio(src);
    audio.loop = true;
    audio.crossOrigin = "anonymous";
    const reactive = createAudioReactive(sim, audio, { canvas });
    audioRef.current = reactive;

    return () => {
      reactive.destroy();
      sim.destroy();
      audioRef.current = null;
      setPlaying(false);
    };
  }, [src]);

  const toggle = async () => {
    const r = audioRef.current;
    if (!r) return;
    if (playing) {
      r.pause();
      setPlaying(false);
    } else {
      await r.play(); // el navegador exige un clic del usuario para iniciar audio
      setPlaying(true);
    }
  };

  return (
    <>
      <canvas ref={canvasRef} className="fluid-bg" aria-hidden="true" />
      <button type="button" className="audio-fluid__btn" onClick={toggle}>
        {playing ? "PAUSE" : "PLAY"}
      </button>
    </>
  );
}
