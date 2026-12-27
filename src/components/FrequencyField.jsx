// Theremin visual: X elige la nota (La menor pentatónica), Y abre el filtro.
// Canvas 2D y Web Audio; solo anima mientras se toca o queda estela.
import { useEffect, useRef, useState } from "react";

const SCALE = [110, 130.81, 146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392, 440];
const NAMES = ["A", "C", "D", "E", "G", "A", "C", "D", "E", "G", "A"];
const clamp = (v) => Math.min(1, Math.max(0, v));

function createVoice() {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const delay = ctx.createDelay(1);
  const feedback = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  filter.type = "lowpass";
  filter.Q.value = 8;
  gain.gain.value = 0;
  delay.delayTime.value = 0.357; // corchea con puntillo a 126 BPM
  feedback.gain.value = 0.38;
  const oscillators = ["sawtooth", "triangle"].map((type, i) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.detune.value = i ? 7 : -7;
    o.connect(filter);
    o.start();
    return o;
  });
  filter.connect(gain).connect(limiter);
  gain.connect(delay).connect(feedback).connect(delay);
  delay.connect(limiter);
  limiter.connect(ctx.destination);

  return {
    move(freq, open) {
      ctx.resume();
      const t = ctx.currentTime;
      oscillators.forEach((o) => o.frequency.setTargetAtTime(freq, t, 0.04));
      filter.frequency.setTargetAtTime(200 * Math.pow(30, open), t, 0.03);
      gain.gain.setTargetAtTime(0.12, t, 0.02);
    },
    release() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    },
    dispose: () => ctx.close(),
  };
}

export default function FrequencyField() {
  const canvasRef = useRef(null);
  const readout = useRef(null);
  const [playing, setPlaying] = useState(false);
  const api = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const grains = [];
    const hand = { x: 0.5, y: 0.5, down: false };
    let voice = null;
    let frame = null;
    let ratio = 1;

    function guides(w, h) {
      ctx.strokeStyle = "rgba(255,255,255,.06)";
      ctx.lineWidth = 1;
      for (let i = 1; i < SCALE.length; i++) {
        const x = Math.round((i / SCALE.length) * w) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    }

    function draw(time) {
      frame = null;
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      guides(w, h);
      const note = Math.min(SCALE.length - 1, Math.floor(hand.x * SCALE.length));
      if (hand.down) {
        const spawn = still ? 2 : 9;
        for (let i = 0; i < spawn && grains.length < 700; i++) {
          const a = Math.random() * Math.PI * 2;
          const speed = (0.4 + Math.random() * 2) * ratio;
          grains.push({ x: hand.x * w, y: hand.y * h, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 1 });
        }
        // Onda que vibra más rápido cuanto más aguda es la nota.
        ctx.strokeStyle = "rgba(245,245,240,.7)";
        ctx.lineWidth = 1.2 * ratio;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4 * ratio) {
          const near = Math.exp(-(((x - hand.x * w) / (w * 0.22)) ** 2));
          const y = hand.y * h + Math.sin((x / ratio) * (SCALE[note] / 2600) - time * 0.012) * near * (10 + (1 - hand.y) * 34) * ratio;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = grains.length - 1; i >= 0; i--) {
        const g = grains[i];
        g.x += g.vx;
        g.y += g.vy;
        g.vx *= 0.98;
        g.vy = g.vy * 0.98 + 0.02 * ratio; // caen como arena
        g.life -= 0.012;
        if (g.life <= 0) {
          grains.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(245,245,240,${g.life})`;
        ctx.fillRect(g.x, g.y, 1.8 * ratio, 1.8 * ratio);
      }
      if (hand.down || grains.length) frame = requestAnimationFrame(draw);
    }

    const wake = () => {
      frame ??= requestAnimationFrame(draw);
    };

    function play() {
      voice ??= createVoice(); // se crea con el primer gesto
      const note = Math.min(SCALE.length - 1, Math.floor(hand.x * SCALE.length));
      voice.move(SCALE[note], 1 - hand.y);
      readout.current.textContent = `${NAMES[note]} · ${Math.round(SCALE[note])} HZ · FILTER ${Math.round((1 - hand.y) * 100)}%`;
      if (!hand.down) {
        hand.down = true;
        setPlaying(true);
      }
      wake();
    }

    function release() {
      if (!hand.down) return;
      hand.down = false;
      voice?.release();
      setPlaying(false);
      wake();
    }

    function locate(event) {
      const box = canvas.getBoundingClientRect();
      hand.x = clamp((event.clientX - box.left) / box.width);
      hand.y = clamp((event.clientY - box.top) / box.height);
    }

    api.current = {
      down(event) {
        canvas.setPointerCapture(event.pointerId);
        locate(event);
        play();
      },
      move(event) {
        if (!hand.down) return;
        locate(event);
        play();
      },
      key(event) {
        const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!step && event.key !== " ") return;
        event.preventDefault();
        if (step) {
          hand.x = clamp(hand.x + step[0] / SCALE.length);
          hand.y = clamp(hand.y + step[1] * 0.08);
        }
        play();
      },
      release,
    };

    const resize = new ResizeObserver(() => {
      ratio = Math.min(2, window.devicePixelRatio);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      wake();
    });
    resize.observe(canvas);
    const observer = new IntersectionObserver(([entry]) => !entry.isIntersecting && release());
    observer.observe(canvas);
    const onHide = () => document.hidden && release();
    document.addEventListener("visibilitychange", onHide);

    return () => {
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onHide);
      if (frame !== null) cancelAnimationFrame(frame);
      voice?.dispose();
    };
  }, []);

  return (
    <div className="tsl01 field">
      <div className="tsl01-head">
        <span>FREQUENCY FIELD / THEREMIN</span>
        <output ref={readout}>A MINOR PENTATONIC</output>
      </div>
      <div className="field-stage">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="application"
          aria-label="Theremin: drag to play, or use arrow keys and space"
          onPointerDown={(e) => api.current.down(e)}
          onPointerMove={(e) => api.current.move(e)}
          onPointerUp={() => api.current.release()}
          onPointerCancel={() => api.current.release()}
          onLostPointerCapture={() => api.current.release()}
          onKeyDown={(e) => api.current.key(e)}
          onKeyUp={() => api.current.release()}
          onBlur={() => api.current.release()}
        />
        <p className={playing ? "hide" : ""}>TOUCH AND DRAG TO PLAY<small>← PITCH → · ↑ FILTER ↓</small></p>
      </div>
    </div>
  );
}
