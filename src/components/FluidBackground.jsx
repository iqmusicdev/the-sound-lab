import { useEffect, useRef } from "react";
import { fluidSimulation } from "../lib/fluidSimulation";
import "./FluidBackground.css";

// Paleta blanco / carbón: el "tinte" es gris-blanco con variación de brillo,
// y el fondo es un negro carbón. El relieve lo da el shader de sombreado.
const CHARCOAL = { r: 14, g: 14, b: 16 };

function whiteInk() {
  const v = 0.55 + Math.random() * 0.45; // 0.55–1.0 de brillo
  return { r: v, g: v, b: v * 1.02 };    // blanco casi neutro, apenas frío
}

export default function FluidBackground({ className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const sim = fluidSimulation(canvasRef.current, {
      color: whiteInk,
      config: {
        BACK_COLOR: CHARCOAL,
        DENSITY_DISSIPATION: 0.962, // estelas un poco más largas y suaves
        CURL: 32,                   // menos turbulencia: más elegante
        SPLAT_RADIUS: 0.18,
        BURST_GAIN: 3.0,  // el blanco se satura rápido: ráfaga más suave
        ORBIT_GAIN: 1.1
      }
    });
    return () => sim.destroy(); // evita bucles duplicados (StrictMode / cambio de ruta)
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`fluid-bg ${className}`}
      aria-hidden="true"
    />
  );
}
