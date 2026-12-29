// Física de la placa de Chladni, compartida por el TSL-01 y la transición del Lab.
// Cada figura es [m, n, signo]: números más altos = dibujo más intrincado.
export const START_FIGURE = [3, 5, 1];
export const NOTE_FIGURES = [
  [3, 5, -1], [2, 7, 1], [4, 7, -1], [3, 8, 1],
  [5, 7, -1], [4, 9, 1], [6, 7, -1], [5, 9, 1],
];

// Acerca cada grano a la línea quieta más próxima; la energía lo hace saltar.
export function stepSand(grains, [m, n, sign], energy) {
  const nx = n * Math.PI, mx = m * Math.PI;
  for (let i = 0; i < grains.length; i += 2) {
    let x = grains[i], y = grains[i + 1];
    const a = Math.cos(nx * x), b = Math.cos(mx * y), c = Math.cos(mx * x), d = Math.cos(nx * y);
    const f = a * b + sign * c * d;
    const gx = -nx * Math.sin(nx * x) * b - sign * mx * Math.sin(mx * x) * d;
    const gy = -mx * a * Math.sin(mx * y) - sign * nx * c * Math.sin(nx * y);
    const pull = (0.09 * f) / (gx * gx + gy * gy + 4);
    const jump = 0.0015 + Math.abs(f) * 0.055 * energy;
    x += -gx * pull + (Math.random() - 0.5) * jump;
    y += -gy * pull + (Math.random() - 0.5) * jump;
    // Los que se salen rebotan hacia dentro, para que no se amontonen en el borde.
    grains[i] = x < 0 ? -x : x > 1 ? 2 - x : x;
    grains[i + 1] = y < 0 ? -y : y > 1 ? 2 - y : y;
  }
}

export function settledSand(count, figure) {
  const grains = Float32Array.from({ length: count * 2 }, Math.random);
  for (let pass = 0, energy = 1; pass < 170; pass++, energy *= 0.95) stepSand(grains, figure, energy);
  return grains;
}

// Arena esparcida al azar. Siempre la misma, para que la transición y el TSL-01 coincidan.
export function scatteredSand(count) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Float32Array.from({ length: count * 2 }, random);
}
