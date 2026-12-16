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

function formatTime(value) {
  if (!Number.isFinite(value)) return "0:00";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, "0");
  return minutes + ":" + seconds;
}

export default function AudioFluid({ src = "/audio/demo-loop.wav" }) {
  const canvasRef = useRef(null);
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const sim = fluidSimulation(canvas, {
      color: whiteInk,
      orbit: true,
      config: {
        BACK_COLOR: CHARCOAL,
        DENSITY_DISSIPATION: 0.975,
        VELOCITY_DISSIPATION: 0.965,
        CURL: 18,
        SPLAT_RADIUS: 0.105,
        BURST_GAIN: 2.4,
        ORBIT_GAIN: 0.38
      }
    });

    const audio = new Audio(src);
    audio.loop = true;
    audio.crossOrigin = "anonymous";
    audio.preload = "metadata";
    const reactive = createAudioReactive(sim, audio, { canvas });
    audioRef.current = reactive;

    const updateTime = () => setCurrentTime(audio.currentTime || 0);
    const updateDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const onEnded = () => setPlaying(false);
    audio.addEventListener("timeupdate", updateTime);
    audio.addEventListener("loadedmetadata", updateDuration);
    audio.addEventListener("durationchange", updateDuration);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", updateTime);
      audio.removeEventListener("loadedmetadata", updateDuration);
      audio.removeEventListener("durationchange", updateDuration);
      audio.removeEventListener("ended", onEnded);
      reactive.destroy();
      sim.destroy();
      audioRef.current = null;
    };
  }, [src]);

  const toggle = async () => {
    const r = audioRef.current;
    if (!r) return;
    if (playing) {
      r.pause();
      setPlaying(false);
    } else {
      try {
        await r.play();
        setPlaying(true);
      } catch (error) {
        console.error("Audio playback failed:", error);
      }
    }
  };

  const seek = (event) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    audio.seek(Number(event.target.value));
    setCurrentTime(Number(event.target.value));
  };

  const progress = duration ? (currentTime / duration) * 100 : 0;

  return (
    <>
      <canvas ref={canvasRef} className={`fluid-bg ${playing ? "is-playing" : ""}`} aria-hidden="true" />
      <div className="music-player">
        <div className="music-player__visual">
          <span className="music-player__visual-label">SONIC ATMOSPHERE</span>
          <span className={`music-player__pulse ${playing ? "is-active" : ""}`} />
        </div>
        <div className="music-player__details">
          <p className="music-player__overline">NOW PLAYING / ORIGINAL SERIES</p>
          <h2>Sound in Motion <span>— 001</span></h2>
          <p className="music-player__artist">ANDRÉS RESTREPO</p>
        </div>
        <div className="music-player__timeline">
          <input
            aria-label="Audio progress"
            type="range"
            min="0"
            max={duration || 100}
            step="0.1"
            value={duration ? currentTime : 0}
            onChange={seek}
            style={{ "--progress": `${progress}%` }}
          />
          <div className="music-player__time">
            <span>{formatTime(currentTime)}</span>
            <span>{duration ? formatTime(duration) : "—:—"}</span>
          </div>
        </div>
        <div className="music-player__controls">
          <span className="music-player__track-number">01 / 01</span>
          <button type="button" className="audio-fluid__btn" onClick={toggle} aria-label={playing ? "Pause audio" : "Play audio"}>
            <span className="music-player__play-icon">{playing ? "Ⅱ" : "▶"}</span>
            <span>{playing ? "PAUSE EXPERIENCE" : "PLAY EXPERIENCE"}</span>
          </button>
          <span className={`music-player__status ${playing ? "is-active" : ""}`}>
            <i /> {playing ? "PLAYING" : "STANDBY"}
          </span>
        </div>
      </div>
    </>
  );
}
