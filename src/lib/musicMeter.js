// Lo que "oyen" los anillos: el reproductor conecta aquí su analizador.
let analyser = null;
let data = null;
let playing = false;

export function connectMeter(node) {
  analyser = node;
  data = new Uint8Array(node.frequencyBinCount);
}
export const setMeterPlaying = (value) => (playing = value);

// position: 0 (centro, agudos) a 1 (anillo exterior, graves). Devuelve 0..1.
export function readBand(position) {
  if (!playing || !analyser) return 0;
  const bin = Math.round(1 + Math.pow(1 - position, 2.2) * (data.length * 0.6));
  analyser.getByteFrequencyData(data);
  return Math.pow(data[bin] / 255, 2);
}
