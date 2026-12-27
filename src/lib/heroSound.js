// Sonido del Hero con Web Audio API.
// fuente (tono o pista) -> analyser (mide la energía) -> volume -> parlantes
export function createHeroSound(trackUrl) {
  let ctx, analyser, volume, samples;
  let osc, tremolo, lfo, lfoDepth, audio, trackSource;
  let hiss, hissGain;
  let noise = 0;
  let mode = "off";

  // Se crea en el primer clic: los navegadores bloquean audio sin interacción.
  function setup() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 4096; // ventana larga: en tonos graves la medida no tiembla
    samples = new Uint8Array(analyser.fftSize);
    volume = ctx.createGain();
    analyser.connect(volume).connect(ctx.destination);
  }

  function stopSources() {
    if (osc) {
      osc.stop();
      lfo.stop();
      tremolo.disconnect();
      osc = null;
      hiss.stop();
      hissGain.disconnect();
    }
    audio?.pause();
  }

  return {
    play(next, frequency) {
      stopSources();
      mode = next;
      if (next === "off") return;
      setup();
      ctx.resume();

      if (next === "tone") {
        osc = ctx.createOscillator();
        osc.frequency.value = frequency;
        tremolo = ctx.createGain();
        tremolo.gain.value = 0.65;
        // Un LFO lento sube y baja el volumen para que la figura "respire".
        lfo = ctx.createOscillator();
        lfo.frequency.value = 1.2;
        lfoDepth = ctx.createGain();
        lfoDepth.gain.value = 0.35;
        lfo.connect(lfoDepth).connect(tremolo.gain);
        osc.connect(tremolo).connect(analyser);
        osc.start();
        lfo.start();

        // Ruido blanco: 2 segundos de valores aleatorios en bucle.
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        hiss = ctx.createBufferSource();
        hiss.buffer = buffer;
        hiss.loop = true;
        hissGain = ctx.createGain();
        hissGain.gain.value = noise * 0.5;
        hiss.connect(hissGain).connect(analyser);
        hiss.start();
      } else {
        if (!audio) {
          audio = new Audio(trackUrl);
          audio.loop = true;
          trackSource = ctx.createMediaElementSource(audio);
          trackSource.connect(analyser);
        }
        audio.play().catch(() => {});
      }
    },

    // Los sliders controlan la frecuencia del tono y la cantidad de ruido.
    update(frequency, nextNoise) {
      noise = nextNoise;
      if (!ctx) return;
      if (osc) osc.frequency.setTargetAtTime(frequency, ctx.currentTime, 0.02);
      if (osc) hissGain.gain.setTargetAtTime(noise * 0.5, ctx.currentTime, 0.03);
      const level = mode === "tone" ? 0.15 : 0.9;
      volume.gain.setTargetAtTime(level, ctx.currentTime, 0.03);
    },

    // Energía actual del sonido, de 0 a 1. La escultura la lee en cada frame.
    level() {
      if (!ctx || mode === "off") return 0;
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const s of samples) sum += ((s - 128) / 128) ** 2;
      const rms = Math.sqrt(sum / samples.length);
      return Math.min(1, rms * (mode === "tone" ? 1.4 : 3));
    },

    dispose() {
      stopSources();
      mode = "off";
      ctx?.close();
      ctx = null;
      audio = null;
    },
  };
}
