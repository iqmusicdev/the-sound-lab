// Dibuja el patrón actual como póster (PNG) y lo descarga.
import { TRACKS } from "./tsl01.js";

export function savePoster({ sand, pattern, tempo, wave }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const font = getComputedStyle(document.body).fontFamily;
  const text = (value, x, y, size, color = "#f2f2ef", align = "left") => {
    ctx.font = `600 ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  };
  ctx.fillStyle = "#0e0e10";
  ctx.fillRect(0, 0, 1080, 1350);
  text("THE SOUND LAB.", 90, 110, 38);
  text("TSL-01", 990, 110, 24, "#888", "right");
  ctx.drawImage(sand, 90, 160, 900, 900);
  ctx.strokeStyle = "#2a2a2a";
  ctx.strokeRect(90.5, 160.5, 900, 900);
  pattern.forEach((track, t) => {
    const y = 1095 + t * 38;
    text(TRACKS[t], 90, y + 20, 18, "#777");
    track.forEach((on, s) => {
      ctx.fillStyle = on ? "#dcdcd8" : "#1d1d20";
      ctx.fillRect(190 + s * 50.2, y, 44, 26);
    });
  });
  text(`${tempo} BPM · ${wave === "sawtooth" ? "SAW" : "SQUARE"}`, 90, 1300, 22, "#888");
  text("MY FREQUENCY", 990, 1300, 22, "#888", "right");

  canvas.toBlob((blob) => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "the-sound-lab-pattern.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
}
