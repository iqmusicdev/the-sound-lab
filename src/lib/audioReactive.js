/*
 * Conecta un <audio> a la simulación de fluidos — versión "expansión desde el centro".
 *
 * Lee el espectro con un AnalyserNode (Web Audio API) y lo traduce a "splats":
 *   - kick   → un pulso en el centro que se abre sobre todo hacia los lados
 *   - bandas → el espectro se despliega de adentro hacia afuera, simétrico:
 *              los graves emiten cerca del centro y los agudos cada vez más lejos,
 *              empujando el fluido hacia los costados (izquierda y derecha)
 *
 * Nada sube desde abajo: toda la emisión ocurre en una franja estrecha a media altura.
 *
 * sim:     el objeto { splatAt } que devuelve fluidSimulation()
 * audioEl: un elemento Audio / <audio>
 * opts:    { canvas, onKick, tuning }
 */

// Ajustes de sensibilidad. Súbelos o bájalos para cambiar cuánto "dice" cada cosa.
export const TUNING = {
  kickGain: 3.4,       // brillo del pulso del kick
  kickPush: 460,       // fuerza con la que el kick empuja el fluido
  kickSideBias: 5.8,   // >1 = el kick se abre más hacia los lados que hacia arriba/abajo
  bandThreshold: 0.6,  // energía mínima para que una banda emita (más alto = más limpio)
  bandGain: 0.4,       // brillo de la emisión de las bandas
  bandPush: 50,       // fuerza con la que las bandas empujan hacia los lados
  reach: 0.62,         // hasta dónde llegan los agudos (0.5 = borde de la pantalla)
  band: 0.05          // altura de la franja de emisión (fracción de la pantalla)
};

export function createAudioReactive(sim, audioEl, opts = {}) {
  const T = { ...TUNING, ...(opts.tuning || {}) };
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx, analyser, data, raf = 0, ready = false;
  let bassAvg = 0, lastKick = 0;

  // Rangos de bins (con fftSize 1024 a 44.1 kHz, cada bin ≈ 43 Hz).
  // El primero queda en el centro (graves), el último en el borde (agudos).
  const BANDS = [[1, 3], [4, 8], [9, 18], [19, 40], [41, 90], [91, 220]];

  function setup() {
    if (ready) return;
    ctx = new AC();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.6;
    const source = ctx.createMediaElementSource(audioEl);
    source.connect(analyser);
    analyser.connect(ctx.destination);
    data = new Uint8Array(analyser.frequencyBinCount);
    ready = true;
  }

  const band = (lo, hi) => {
    let s = 0;
    for (let i = lo; i <= hi; i++) s += data[i];
    return s / ((hi - lo + 1) * 255);
  };

  const aspect = () => (opts.canvas ? opts.canvas.width / opts.canvas.height : 1.6);
  const jitterY = () => 0.5 + (Math.random() - 0.5) * T.band;

  function kick(strength) {
    const a = aspect();
    const n = 8;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const c = Math.cos(ang), s = Math.sin(ang);
      const push = T.kickPush * (0.5 + strength);
      sim.splatAt(
        0.5 + (c * 0.04) / a, 0.5 + s * 0.03,
        c * push * T.kickSideBias, s * push / T.kickSideBias,
        0.2 + strength * T.kickGain
      );
    }
    if (opts.onKick) opts.onKick(strength);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    analyser.getByteFrequencyData(data);

    // Detección de kick: la energía de graves supera su promedio móvil
    const bass = band(1, 5);
    bassAvg = bassAvg * 0.95 + bass * 0.05;
    if (bass > 0.5 && bass > bassAvg * 1.25 && now - lastKick > 300) {
      lastKick = now;
      kick(bass);
    }

    // Espectro de adentro hacia afuera, simétrico en los dos lados
    for (let i = 0; i < BANDS.length; i++) {
      const e = band(BANDS[i][0], BANDS[i][1]);
      if (e < T.bandThreshold) continue;
      const dist = 0.03 + (i / (BANDS.length - 1)) * (T.reach - 0.03);
      const gain = 0.12 + e * T.bandGain;
      const push = e * e * T.bandPush;
      sim.splatAt(0.5 - dist, jitterY(), -push, (Math.random() - 0.5) * 30, gain);
      sim.splatAt(0.5 + dist, jitterY(), push, (Math.random() - 0.5) * 30, gain);
    }
  }

  return {
    async play() {
      setup();
      await ctx.resume();
      await audioEl.play();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    pause() {
      audioEl.pause();
      cancelAnimationFrame(raf);
    },
    seek(time) {
      if (Number.isFinite(time)) audioEl.currentTime = Math.max(0, Math.min(time, audioEl.duration || time));
    },
    destroy() {
      cancelAnimationFrame(raf);
      audioEl.pause();
      if (ctx) ctx.close();
    }
  };
}
