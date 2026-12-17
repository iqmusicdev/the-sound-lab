import { useEffect, useRef, useState } from "react";

const AUDIO_SRC = "/audio/demo-loop.wav";

export default function SmokeAudioTest() {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const contextRef = useRef(null);
  const analyserRef = useRef(null);
  const sourceRef = useRef(null);
  const frameRef = useRef(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let last = 0;
    let smoothLevel = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (now) => {
      frameRef.current = requestAnimationFrame(draw);
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;
      const analyser = analyserRef.current;
      let level = 0;
      if (analyser && playing) {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const end = Math.max(8, Math.floor(data.length * 0.32));
        for (let i = 2; i < end; i++) level += data[i];
        level = level / (end - 2) / 255;
      }
      smoothLevel += (level - smoothLevel) * (1 - Math.exp(-dt * 5));
      const energy = Math.min(1, smoothLevel * 2.8);
      ctx.clearRect(0, 0, width, height);

      // A compact, layered vapor plume: soft overlapping wisps, never an equalizer.
      const time = now * 0.00022;
      const cx = width * 0.64;
      const cy = height * 0.73;
      const base = 0.12 + energy * 0.55;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 8; i++) {
        const phase = time + i * 1.7;
        const drift = Math.sin(phase * 1.2) * (5 + energy * 8);
        const rise = (phase * 9 + i * 13) % 29;
        const x = cx + Math.sin(phase + i) * (8 + i * 1.8) + drift;
        const y = cy - rise;
        const radius = 10 + (i % 3) * 5 + energy * (9 + (i % 2) * 5);
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, `rgba(225,225,220,${base * 0.11})`);
        gradient.addColorStop(0.48, `rgba(180,180,178,${base * 0.055})`);
        gradient.addColorStop(1, "rgba(150,150,150,0)");
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(x, y, radius * 0.8, radius * 1.35, Math.sin(phase) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Faint grounding haze makes the effect feel attached to the card corner.
      const haze = ctx.createRadialGradient(cx, cy + 8, 1, cx, cy + 8, 36 + energy * 12);
      haze.addColorStop(0, `rgba(220,220,215,${0.045 + energy * 0.07})`);
      haze.addColorStop(1, "rgba(180,180,180,0)");
      ctx.fillStyle = haze;
      ctx.fillRect(cx - 48, cy - 32, 96, 64);
      ctx.restore();
    };
    frameRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frameRef.current);
      observer.disconnect();
    };
  }, [playing]);

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!contextRef.current) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      const source = context.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(context.destination);
      contextRef.current = context;
      analyserRef.current = analyser;
      sourceRef.current = source;
    }
    if (audio.paused) {
      await contextRef.current.resume();
      try {
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  useEffect(() => () => {
    if (audioRef.current) audioRef.current.pause();
    if (contextRef.current) contextRef.current.close();
  }, []);

  return (
    <>
      <audio ref={audioRef} src={AUDIO_SRC} loop preload="none" onEnded={() => setPlaying(false)} />
      <canvas ref={canvasRef} className="smoke-audio-test__canvas" aria-hidden="true" />
      <button
        type="button"
        className="smoke-audio-test__button"
        onClick={togglePlayback}
        aria-label={playing ? "Pause smoke audio test" : "Play smoke audio test"}
      >
        <span className={playing ? "smoke-audio-test__indicator is-playing" : "smoke-audio-test__indicator"} />
        {playing ? "PAUSE SMOKE TEST" : "TEST AUDIO / SMOKE"}
      </button>
    </>
  );
}
