const FREQ_MIN = 40;
const FREQ_MAX = 880;

// Porcentaje de recorrido (0–100). El CSS lo usa para pintar la parte "llena" del riel.
const pct = (value, min, max) => `${((value - min) / (max - min)) * 100}%`;

export default function CymaticControls({ frequency, noise, onFrequencyChange, onNoiseChange }) {
  return (
    <div className="cymatic-controls" role="group" aria-label="Cymatic sculpture controls">
      <label className="cymatic-control">
        <output>{Math.round(frequency)}<small>HZ</small></output>
        <input
          type="range"
          aria-label="Frequency in hertz"
          min={FREQ_MIN}
          max={FREQ_MAX}
          step="1"
          value={frequency}
          style={{ "--fill": pct(frequency, FREQ_MIN, FREQ_MAX) }}
          onChange={(event) => onFrequencyChange(Number(event.target.value))}
        />
        <span className="cymatic-label">FREQ</span>
      </label>

      <label className="cymatic-control">
        <output>{Math.round(noise * 100)}<small>%</small></output>
        <input
          type="range"
          aria-label="White noise in percent"
          min="0"
          max="1"
          step="0.01"
          value={noise}
          style={{ "--fill": pct(noise, 0, 1) }}
          onChange={(event) => onNoiseChange(Number(event.target.value))}
        />
        <span className="cymatic-label">NOISE</span>
      </label>
    </div>
  );
}
