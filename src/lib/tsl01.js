// Motor de audio del TSL-01: todo se sintetiza con Web Audio, sin samples ni librerías.
export const STEPS = 16;
export const TRACKS = ["KICK", "CLAP", "HAT", "BASS"];
export const NOTES = [
  { key: "a", name: "A", freq: 220.0 },
  { key: "s", name: "C", freq: 261.63 },
  { key: "d", name: "D", freq: 293.66 },
  { key: "f", name: "E", freq: 329.63 },
  { key: "g", name: "G", freq: 392.0 },
  { key: "h", name: "A", freq: 440.0 },
  { key: "j", name: "C", freq: 523.25 },
  { key: "k", name: "D", freq: 587.33 },
];
// Nota del bajo en cada paso (La menor), para que cualquier combinación suene bien.
const BASS_LINE = [55, 55, 55, 65.41, 55, 55, 73.42, 55, 55, 55, 55, 82.41, 55, 65.41, 73.42, 49];

const row = (...on) => Array.from({ length: STEPS }, (_, i) => on.includes(i));
export const startPattern = () => [
  row(0, 4, 8, 12),
  row(4, 12),
  row(2, 6, 10, 14, 15),
  row(2, 3, 7, 10, 14),
];

function driveCurve(amount) {
  const k = 1 + amount * 14;
  return Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(((i / 511.5) - 1) * k) / Math.tanh(k));
}

// getState() devuelve { pattern, tempo, cutoff, drive, wave } en cada momento.
export function createTsl01(getState, onStep) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const master = ctx.createGain();
  const shaper = ctx.createWaveShaper();
  const limiter = ctx.createDynamicsCompressor();
  const tone = ctx.createBiquadFilter(); // filtro de bajo y teclas
  tone.type = "lowpass";
  tone.Q.value = 7;
  master.gain.value = 0.55;
  tone.connect(shaper);
  shaper.connect(limiter).connect(master).connect(ctx.destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  noise.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1));

  let lastDrive = -1;
  function apply() {
    const { cutoff, drive } = getState();
    tone.frequency.setTargetAtTime(180 * Math.pow(40, cutoff), ctx.currentTime, 0.02);
    if (drive !== lastDrive) {
      lastDrive = drive;
      shaper.curve = driveCurve(drive);
    }
  }

  function envelope(time, peak, length, output) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
    gain.connect(output);
    return gain;
  }

  function osc(type, freq, time, length, peak, output, glideTo) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, time);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, time + 0.11);
    o.connect(envelope(time, peak, length, output));
    o.start(time);
    o.stop(time + length + 0.02);
  }

  function hiss(time, length, peak, frequency, type) {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = frequency;
    source.connect(filter).connect(envelope(time, peak, length, shaper));
    source.start(time);
    source.stop(time + length + 0.02);
  }

  const voices = [
    (t) => osc("sine", 150, t, 0.32, 1, shaper, 45),
    (t) => hiss(t, 0.16, 0.45, 1700, "bandpass"),
    (t) => hiss(t, 0.05, 0.25, 8000, "highpass"),
    (t, step) => osc(getState().wave, BASS_LINE[step], t, 0.19, 0.5, tone),
  ];

  let timer = null;
  let step = 0;
  let next = 0;
  const pending = new Set();

  // Se programan los golpes un poco antes, con el reloj del audio: así no se desfasa.
  function schedule() {
    while (next < ctx.currentTime + 0.12) {
      const { pattern, tempo } = getState();
      const current = step;
      pattern.forEach((track, i) => track[current] && voices[i](next, current));
      const wait = setTimeout(() => {
        pending.delete(wait);
        onStep(current);
      }, Math.max(0, (next - ctx.currentTime) * 1000));
      pending.add(wait);
      next += 60 / tempo / 4;
      step = (step + 1) % STEPS;
    }
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    pending.forEach(clearTimeout);
    pending.clear();
    onStep(-1);
  }

  return {
    apply,
    start() {
      ctx.resume();
      apply();
      step = 0;
      next = ctx.currentTime + 0.05;
      timer = setInterval(schedule, 25);
      schedule();
    },
    stop,
    play(freq) {
      ctx.resume();
      apply();
      const t = ctx.currentTime + 0.005;
      osc(getState().wave, freq, t, 0.5, 0.32, tone);
      osc("triangle", freq / 2, t, 0.4, 0.2, tone);
    },
    dispose() {
      stop();
      ctx.close();
    },
  };
}
