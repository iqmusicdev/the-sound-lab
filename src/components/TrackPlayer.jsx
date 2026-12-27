import { useEffect, useRef, useState } from "react";
import { TRACKS } from "../lib/tracks.js";
import { connectMeter, setMeterPlaying } from "../lib/musicMeter.js";

const time = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "–:––");
const number = (i) => String(i + 1).padStart(3, "0");
// Si alguien usa otro instrumento del sitio, la música se pausa para no sonar encima.
const OTHER_SOUNDS = ".tsl01-play, .tsl01-keys button, .field-stage canvas, .stage-switch button";

export default function TrackPlayer() {
  const audio = useRef(null);
  const context = useRef(null);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(NaN);
  const [failed, setFailed] = useState(false);
  const track = TRACKS[current];

  // El analizador se crea con el primer clic (los navegadores lo exigen).
  function listen() {
    if (!context.current) {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.82;
      ctx.createMediaElementSource(audio.current).connect(analyser).connect(ctx.destination);
      connectMeter(analyser);
      context.current = ctx;
    }
    context.current.resume();
  }

  function play(index = current) {
    listen();
    const el = audio.current;
    if (index !== current) {
      setCurrent(index);
      setPosition(0);
      setDuration(NaN);
      el.src = url(TRACKS[index]);
    }
    setFailed(false);
    el.play().catch((error) => error.name !== "AbortError" && setFailed(true));
  }

  const url = (t) => `${import.meta.env.BASE_URL}audio/${t.file}`;
  const toggle = (index = current) => (index === current && playing ? audio.current.pause() : play(index));

  function seek(value) {
    audio.current.currentTime = value;
    setPosition(value);
  }

  useEffect(() => {
    const el = audio.current;
    el.src = url(TRACKS[0]);
    const pause = (event) => {
      if (event.target.closest?.(OTHER_SOUNDS)) el.pause();
    };
    document.addEventListener("pointerdown", pause, true);
    return () => {
      document.removeEventListener("pointerdown", pause, true);
      el.pause();
      setMeterPlaying(false);
    };
  }, []);

  return (
    <div className="player">
      <audio
        ref={audio}
        preload="metadata"
        onPlay={() => { setPlaying(true); setMeterPlaying(true); }}
        onPause={() => { setPlaying(false); setMeterPlaying(false); }}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onError={() => setFailed(true)}
        onEnded={() => play((current + 1) % TRACKS.length)}
      />

      <div className="player-now">
        <button type="button" className="player-toggle" onClick={() => toggle()} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <i className="icon-pause" /> : <i className="icon-play" />}
        </button>
        <div>
          <span>{failed ? "FILE NOT AVAILABLE" : playing ? "NOW PLAYING" : "READY"}</span>
          <h3>{track.title}</h3>
        </div>
      </div>

      <input
        className="player-line"
        type="range"
        min="0"
        max={Number.isFinite(duration) ? duration : 1}
        step="0.1"
        value={position}
        style={{ "--fill": `${Number.isFinite(duration) && duration ? (position / duration) * 100 : 0}%` }}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label="Track position"
      />
      <div className="player-time"><span>{time(position)}</span><span>{time(duration)}</span></div>

      <ol className="player-list">
        {TRACKS.map((t, i) => (
          <li key={t.file}>
            <button type="button" className={i === current ? "on" : ""} onClick={() => toggle(i)} aria-current={i === current}>
              <span>{number(i)}</span>
              <strong>{t.title}</strong>
              <em>{[t.detail, t.bpm && `${t.bpm} BPM`].filter(Boolean).join(" · ")}</em>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
