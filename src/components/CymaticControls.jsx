export default function CymaticControls({ frequency, amplitude, onFrequencyChange, onAmplitudeChange }) {
  return (
    <div className="cymatic-controls" aria-label="Cymatic sculpture controls">
      <label className="cymatic-control">
        <span><span>FREQUENCY</span><output>{Math.round(frequency)} Hz</output></span>
        <input type="range" min="40" max="880" step="1" value={frequency} onChange={(event) => onFrequencyChange(Number(event.target.value))} />
      </label>
      <label className="cymatic-control">
        <span><span>AMPLITUDE</span><output>{Math.round(amplitude * 100)}%</output></span>
        <input type="range" min="0.05" max="1" step="0.01" value={amplitude} onChange={(event) => onAmplitudeChange(Number(event.target.value))} />
      </label>
    </div>
  );
}
