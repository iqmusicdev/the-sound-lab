const FREQ_MIN = 40;
const FREQ_MAX = 880;
const AMP_MIN = 0.05;
const AMP_MAX = 1;

// Porcentaje de recorrido (0–100). El CSS lo usa para pintar la parte "llena" del riel.
const pct = (value, min, max) => `${((value - min) / (max - min)) * 100}%`;

export default function CymaticControls({ frequency, amplitude, onFrequencyChange, onAmplitudeChange }) {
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
        <output>{Math.round(amplitude * 100)}<small>%</small></output>
        <input
          type="range"
          aria-label="Amplitude in percent"
          min={AMP_MIN}
          max={AMP_MAX}
          step="0.01"
          value={amplitude}
          style={{ "--fill": pct(amplitude, AMP_MIN, AMP_MAX) }}
          onChange={(event) => onAmplitudeChange(Number(event.target.value))}
        />
        <span className="cymatic-label">AMP</span>
      </label>
    </div>
  );
}
