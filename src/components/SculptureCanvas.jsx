import { useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, Object3D, Vector3 } from "three";

// ---------- Parámetros de la retícula (aquí se afina el diseño) ----------
const COLS = 12; // pasos (eje X)
const ROWS = 8; // pistas (eje Y)
const LAYERS = 6; // profundidad (eje Z)
const COUNT = COLS * ROWS * LAYERS;
const SPACING = 0.26;
const MIN_SIZE = 0.045; // cubo en reposo
const MAX_SIZE = 0.22; // cubo a máxima energía
const HITS_PER_ROW = [2, 3, 4, 5, 3, 7, 4, 6]; // golpes por pista (de abajo hacia arriba)

const PLAYHEAD_SPEED = 3; // pasos por segundo
const PROBE_RADIUS = 0.9; // alcance del cursor

const BASE_COLOR = new Color("#1b1e25");
const ACCENT_COLOR = new Color("#a6b9ff");

// Objetos reutilizados en cada frame para no generar basura en memoria.
const dummy = new Object3D();
const color = new Color();
const probe = new Vector3();

// Ritmo euclidiano: reparte `hits` golpes de forma pareja en `steps` pasos.
function euclid(steps, hits, rotation = 0) {
  const pattern = [];
  for (let i = 0; i < steps; i++) {
    const j = (i + rotation) % steps;
    pattern.push((j * hits) % steps < hits);
  }
  return pattern;
}

// La retícula se calcula una sola vez, al cargar el módulo.
const CELLS = [];
for (let layer = 0; layer < LAYERS; layer++) {
  for (let row = 0; row < ROWS; row++) {
    const pattern = euclid(COLS, HITS_PER_ROW[row], row + layer * 2);
    for (let col = 0; col < COLS; col++) {
      CELLS.push({
        col,
        hit: pattern[col],
        x: (col - (COLS - 1) / 2) * SPACING,
        y: (row - (ROWS - 1) / 2) * SPACING,
        z: (layer - (LAYERS - 1) / 2) * SPACING,
      });
    }
  }
}

function Lattice({ pointer }) {
  const group = useRef(null);
  const mesh = useRef(null);
  const energy = useMemo(() => new Float32Array(COUNT), []);
  const presence = useRef(0);
  const reduceMotion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  // Tamaño visible del escenario en unidades 3D. Se usa para ubicar la sonda del cursor
  // y para reducir la escultura en pantallas estrechas.
  const viewportWidth = useThree((state) => state.viewport.width);
  const viewportHeight = useThree((state) => state.viewport.height);
  const fit = Math.min(1, viewportWidth / 4.2);

  // Color inicial de cada instancia (antes del primer frame).
  useLayoutEffect(() => {
    for (let n = 0; n < COUNT; n++) mesh.current.setColorAt(n, BASE_COLOR);
    mesh.current.instanceColor.needsUpdate = true;
  }, []);

  useFrame((state, delta) => {
    const g = group.current;
    const m = mesh.current;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // 1. Orientación: vista de tres cuartos + vaivén lento + inclinación hacia el cursor.
    const sway = reduceMotion ? 0 : Math.sin(t * 0.25) * 0.12;
    g.rotation.y = -0.45 + sway + pointer.current.x * 0.55;
    g.rotation.x = 0.28 + pointer.current.y * 0.4;
    g.updateMatrixWorld();

    // 2. Sonda del cursor: se pasa al espacio local de la losa para medir distancias.
    const wantsProbe = pointer.current.active && !reduceMotion ? 1 : 0;
    presence.current += (wantsProbe - presence.current) * (1 - Math.exp(-dt * 6));
    probe.set(pointer.current.x * viewportWidth, -pointer.current.y * viewportHeight, 0);
    g.worldToLocal(probe);

    // 3. Cabezal y velocidades de ataque/liberación (independientes de los fps).
    const playhead = reduceMotion ? -1 : (t * PLAYHEAD_SPEED) % COLS;
    const attack = 1 - Math.exp(-dt * 18);
    const release = 1 - Math.exp(-dt * 4);

    for (let n = 0; n < COUNT; n++) {
      const c = CELLS[n];

      // Pulso del cabezal: máximo al pasar por la columna, decae detrás de él.
      let sweep = 0;
      if (playhead >= 0) sweep = Math.exp(-((playhead - c.col + COLS) % COLS) * 0.8);

      // Cercanía a la sonda del cursor (0 = lejos, 1 = encima).
      const dx = c.x - probe.x;
      const dy = c.y - probe.y;
      const dz = c.z - probe.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const near = Math.max(0, 1 - dist / PROBE_RADIUS) ** 2 * presence.current;

      // Energía objetivo: los golpes del patrón son más grandes y reaccionan más al cabezal.
      const goal = Math.min(1, (c.hit ? 0.35 : 0) + sweep * (c.hit ? 0.65 : 0.2) + near * 0.7);
      energy[n] += (goal - energy[n]) * (goal > energy[n] ? attack : release);
      const e = energy[n];

      dummy.position.set(c.x, c.y, c.z);
      dummy.scale.setScalar(MIN_SIZE + (MAX_SIZE - MIN_SIZE) * e);
      dummy.updateMatrix();
      m.setMatrixAt(n, dummy.matrix);

      color.copy(BASE_COLOR).lerp(ACCENT_COLOR, e * e * 0.9);
      m.setColorAt(n, color);
    }

    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
  });

  return (
    <group ref={group} scale={fit}>
      {/* frustumCulled={false}: three no recalcula el volumen de las instancias, y podría ocultarlas. */}
      <instancedMesh ref={mesh} args={[null, null, COUNT]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.5} metalness={0.25} />
      </instancedMesh>
    </group>
  );
}

export default function SculptureCanvas({ pointer, onReady }) {
  return (
    <div className="stage-canvas">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 7], fov: 35 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={onReady}
      >
        <ambientLight intensity={0.35} />
        <directionalLight position={[3, 4, 5]} intensity={1.6} />
        {/* Luz de contorno tenue en el color de acento, para dibujar los bordes de los cubos. */}
        <directionalLight position={[-4, 1.5, -3]} intensity={1.2} color="#a6b9ff" />
        <Lattice pointer={pointer} />
      </Canvas>
    </div>
  );
}