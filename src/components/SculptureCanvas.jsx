import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, DoubleSide, ShaderMaterial, TorusGeometry, Vector3 } from "three";
import { CHROME_FRAG, DISSOLVE_FRAG, RINGS_VERT } from "../lib/sculptureShaders.js";
import { CYMATIC_VERT } from "../lib/cymaticShaders.js";
import { readBand } from "../lib/musicMeter.js";
import { useOnScreen } from "../lib/useOnScreen.js";
import { heroFloat } from "../lib/heroFloat.js";
import { journey, ramp, isSmall, TIMELINE } from "../lib/journey.js";

const CHROME = "#d8d8d8"; // reflejo neutro para el cromo monocromático

const smooth = (rate, dt) => 1 - Math.exp(-dt * rate);

// Curva suave 0→1 entre a y b (se queda en 0 antes de a y en 1 después de b).
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Inclinación de los anillos: menos acostados y con caída visual hacia la izquierda.
const RINGS_TILT_X = -0.65;
const RINGS_TILT_Y = -2.15;
const RINGS_TILT_Z = 0.28;

// Qué tan avanzado va el scroll sobre el Hero: 0 arriba del todo, 1 cuando ya salió.
function useScrollRef() {
  const ref = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      ref.current = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return ref;
}

function useReduceMotion() {
  return useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
}

// ---------------------------------------------------------------------------
// Flotación: balanceo suave + charco de luz debajo que respira al revés
// ---------------------------------------------------------------------------
const FLOAT_PERIOD = 6; // segundos por ciclo completo
const FLOAT_HEIGHT = 0.09; // cuánto sube y baja (unidades 3D)
const SHADOW_Y = -2.0; // altura del charco de luz

const GLOW_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
const GLOW_FRAG = /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
void main() {
  float d = length((vUv - 0.5) * 2.0);
  float a = 1.0 - smoothstep(0.0, 1.0, d);
  gl_FragColor = vec4(vec3(1.0), a * a * uOpacity);
}
`;

function Floating({ children, rotate = true, offsetY = 0, dissolves = false }) {
  const body = useRef(null);
  const glow = useRef(null);
  const reduceMotion = useReduceMotion();

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: GLOW_VERT,
        fragmentShader: GLOW_FRAG,
        uniforms: { uOpacity: { value: 0.16 } },
        transparent: true,
        depthWrite: false,
      }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((st) => {
    const time = st.clock.elapsedTime;
    const p = reduceMotion ? 0 : Math.sin((time * Math.PI * 2) / FLOAT_PERIOD);
    body.current.position.y = offsetY + p * FLOAT_HEIGHT;
    if (dissolves) heroFloat.y = p * FLOAT_HEIGHT;

    // La rotación autónoma se conserva para la escultura del Hero,
    // pero puede desactivarse en escenas que requieren orientación fija.
    if (rotate && !reduceMotion) {
      body.current.rotation.y = time * 0.12;
      body.current.rotation.x = Math.sin(time * 0.23) * 0.035;
      body.current.rotation.z = Math.cos(time * 0.17) * 0.018;
    }
    // Cuando la escultura sube, el charco se hace más pequeño y tenue (está más lejos).
    const k = 1 - p * 0.10;
    glow.current.scale.set(2.6 * k, 0.26 * k, 1);
    const gone = dissolves ? ramp(...TIMELINE.dissolve, journey.p) : 0; // la sombra se va con la esfera
    material.uniforms.uOpacity.value = 0.16 * (1 - p * 0.35) * (1 - gone);
  });

  return (
    <>
      <group ref={body}>{children}</group>
      <mesh ref={glow} position={[0, SHADOW_Y, 0]} material={material}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </>
  );
}

// ---------------------------------------------------------------------------
// Opción A: superficie líquida
// ---------------------------------------------------------------------------
function Liquid({ pointer, frequency, amplitude, noise, sound, active }) {
  const scrollRaw = useScrollRef();
  const reduceMotion = useReduceMotion();
  const state = useRef({ presence: 0, scroll: 0, level: 0, lead: 0, on: 0, tone: null, noise: 0 });
  const wrap = useRef(null);
  const viewportWidth = useThree((s) => s.viewport.width);
  const fit = Math.min(1, viewportWidth / 3.6);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: CYMATIC_VERT,
        fragmentShader: DISSOLVE_FRAG,
        side: DoubleSide, // al abrirse se ve el interior de la esfera
        uniforms: {
          uDissolve: { value: 0 },
          uTime: { value: 0 },
          uPresence: { value: 0 },
          uScroll: { value: 0 },
          uFrequency: { value: 0.45 },
          uAmplitude: { value: 0.65 },
          uNoise: { value: 0 },
          uShape: { value: 0 },
          uPointerDir: { value: new Vector3(0, 0, 1) },
          uChrome: { value: new Color(CHROME) },
          uFade: { value: 1 },
        },
      }),
    []
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((st, delta) => {
    const dt = Math.min(delta, 0.05);
    const u = material.uniforms;
    const s = state.current;
    const want = pointer.current.active && !reduceMotion ? 1 : 0;
    s.presence += (want - s.presence) * smooth(5, dt);
    s.scroll += (scrollRaw.current - s.scroll) * smooth(4, dt);

    u.uTime.value = reduceMotion ? 0 : st.clock.elapsedTime;
    // Viaje de scroll: primero la esfera se "carga" (sube frecuencia y ruido) y luego se deshace.
    const charge = ramp(...TIMELINE.charge, journey.p);
    const dissolve = ramp(...TIMELINE.dissolve, journey.p);
    u.uDissolve.value = dissolve;
    // Encendido y apagado del sonido: una sola rampa que arranca y frena suave,
    // para que forma, tamaño y ruido cambien a la vez y sin golpes.
    const target = active ? 1 : 0;
    s.lead += (target - s.lead) * smooth(4.5, dt);
    s.on += (s.lead - s.on) * smooth(4.5, dt);
    if (reduceMotion) s.on = target;
    // FREQ y NOISE: dos suavizados en cadena, para que cada cambio arranque y frene suave.
    const follow = reduceMotion ? 1 : smooth(5, dt);
    const tone = (frequency - 40) / (880 - 40);
    s.tone ??= { lead: tone, value: tone };
    s.tone.lead += (tone - s.tone.lead) * follow;
    s.tone.value += (s.tone.lead - s.tone.value) * follow;
    u.uFrequency.value = s.tone.value + (0.85 - s.tone.value) * charge;
    s.noise += (noise - s.noise) * follow;
    // Con sonido, la energía del audio empuja la amplitud y el tamaño.
    // Al apagar se conserva el último nivel y la rampa lo lleva a cero.
    if (active && !reduceMotion) s.level += ((sound?.current?.level() ?? 0) - s.level) * smooth(6, dt);
    const energy = s.level * s.on;
    u.uAmplitude.value = amplitude * (1 - 0.3 * Math.min(1, energy * 4)) + energy * 0.9;
    const heardNoise = s.noise * s.on;
    u.uNoise.value += ((reduceMotion ? 0 : heardNoise + (1 - heardNoise) * charge) - u.uNoise.value) * follow;
    // 0 = esfera perfecta (sonido apagado), 1 = figura cimática.
    u.uShape.value = Math.max(s.on, charge);
    u.uPresence.value = s.presence;
    u.uScroll.value = reduceMotion ? 0 : s.scroll;
    u.uPointerDir.value.set(pointer.current.x * 2.2, -pointer.current.y * 2.2, 1).normalize();

    const w = wrap.current;
    w.visible = dissolve < 0.999;
    // La escultura se desplaza suavemente hacia el cursor.
    w.position.set(reduceMotion ? 0 : pointer.current.x * 0.5, reduceMotion ? 0 : -pointer.current.y * 0.35, 0);
    const beat = 1 + energy * 0.08;
    // Contracción antes del estallido.
    const inhale = ramp(...TIMELINE.inhale, journey.p);
    w.scale.setScalar(beat * (1 - 0.22 * inhale));
  });

  return (
    <group ref={wrap}>
      <group scale={1.28 * fit}>
        <mesh material={material}>
          <icosahedronGeometry args={[1, 32]} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Opción B: anillos de frecuencia
// ---------------------------------------------------------------------------
const RING_COUNT = 9;

function Rings({ pointer, mix }) {
  const scrollRaw = useScrollRef();
  const reduceMotion = useReduceMotion();
  const state = useRef({ presence: 0, scroll: 0 });
  const group = useRef(null);
  const ringRefs = useRef([]);
  const levels = useRef(new Array(RING_COUNT).fill(0));
  const viewportWidth = useThree((s) => s.viewport.width);
  const fit = Math.min(1, viewportWidth / 3.6);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: RINGS_VERT,
        fragmentShader: CHROME_FRAG,
        uniforms: { uChrome: { value: new Color(CHROME) }, uFade: { value: 1 } },
      }),
    []
  );

  // Cada anillo tiene un grosor distinto, como las barras de un espectro.
  const geometries = useMemo(
    () =>
      Array.from({ length: RING_COUNT }, (_, i) => {
        const envelope = 0.5 + 0.5 * Math.sin(i * 0.9 + 0.6);
        return new TorusGeometry(0.3 + i * 0.15, 0.012 + envelope * 0.032, 24, 160);
      }),
    []
  );
  useEffect(
    () => () => {
      material.dispose();
      geometries.forEach((g) => g.dispose());
    },
    [material, geometries]
  );

  useFrame((st, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = state.current;
    const t = reduceMotion ? 0 : st.clock.elapsedTime;
    const want = pointer.current.active && !reduceMotion ? 1 : 0;
    s.presence += (want - s.presence) * smooth(5, dt);
    s.scroll += (scrollRaw.current - s.scroll) * smooth(4, dt);

    // Orientación fija: conserva la inclinación hacia la izquierda sin giros
    // automáticos, respuesta rotacional al cursor ni cambios por scroll.
    const g = group.current;
    g.rotation.set(RINGS_TILT_X, RINGS_TILT_Y, 0);

    // Transición: los anillos nacen del centro hacia afuera, uno tras otro.
    const m = mix.current;
    g.visible = m > 0.18;

    // Onda que viaja de adentro hacia afuera: cada anillo sube y baja con un desfase.
    const amp = 0.10 + 0.16 * s.presence + 0.10 * s.scroll;
    for (let i = 0; i < RING_COUNT; i++) {
      const ring = ringRefs.current[i];
      if (!ring) continue;
      const start = 0.2 + i * 0.05;
      const born = smoothstep(start, start + 0.3, m);
      ring.visible = born > 0.002;
      const phase = t * 1.4 - i * 0.55;
      // Respuesta sutil a la música: sin sonido, el anillo queda exactamente como siempre.
      const heard = reduceMotion ? 0 : readBand(i / (RING_COUNT - 1));
      levels.current[i] += (heard - levels.current[i]) * smooth(heard > levels.current[i] ? 18 : 6, dt);
      const level = levels.current[i];
      ring.position.z = Math.sin(phase) * amp + level * 0.16;
      ring.scale.setScalar(Math.max(born, 0.0001) * (1 + Math.sin(phase) * 0.03 + level * 0.045));
    }
  });

  return (
    <group ref={group} scale={1.2 * fit}>
      {geometries.map((geo, i) => (
        <mesh
          key={i}
          ref={(el) => (ringRefs.current[i] = el)}
          geometry={geo}
          material={material}
        />
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Escultura del Hero
// ---------------------------------------------------------------------------
function Sculpture(props) {
  return (
    <Floating dissolves>
      <Liquid {...props} />
    </Floating>
  );
}

export default function SculptureCanvas({ pointer, onReady, frequency = 420, amplitude = 0.65, noise = 0, sound, active = false }) {
  const box = useRef(null);
  const onScreen = useOnScreen(box);
  // Cuando la esfera ya estalló tampoco hace falta dibujarla.
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const check = () => setGone(journey.p > TIMELINE.dissolve[1] + 0.02);
    const timer = setInterval(check, 200);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="stage-canvas" ref={box} style={{ visibility: gone ? "hidden" : undefined }}>
      <Canvas
        frameloop={onScreen && !gone ? "always" : "never"}
        dpr={[1, isSmall() ? 1.5 : 2]}
        camera={{ position: [0, 0, 7], fov: 35 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={onReady}
      >
        <Sculpture pointer={pointer} frequency={frequency} amplitude={amplitude} noise={noise} sound={sound} active={active} />
      </Canvas>
    </div>
  );
}

// Escena independiente para reutilizar los anillos fuera del Hero.
// Suaviza el movimiento del cursor antes de que lo lean los anillos.
function FollowPointer({ target, pointer }) {
  useFrame((_, delta) => {
    const k = smooth(8, Math.min(delta, 0.05));
    const p = pointer.current;
    p.x += (target.current.x - p.x) * k;
    p.y += (target.current.y - p.y) * k;
    p.active = target.current.active;
  });
  return null;
}

export function RingsCanvas() {
  const pointer = useRef({ x: 0, y: 0, active: false });
  const target = useRef({ x: 0, y: 0, active: false });
  const reduceMotion = useReduceMotion();

  const onMove = (event) => {
    if (reduceMotion) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    target.current = {
      x: (event.clientX - bounds.left) / bounds.width - 0.5,
      y: (event.clientY - bounds.top) / bounds.height - 0.5,
      active: true,
    };
  };
  const onLeave = () => {
    target.current = { x: 0, y: 0, active: false };
  };
  const mix = useRef(1);
  const box = useRef(null);
  const onScreen = useOnScreen(box);
  return (
    <div ref={box} className="music-rings-canvas" onPointerMove={onMove} onPointerLeave={onLeave} onPointerCancel={onLeave}>
      <Canvas frameloop={onScreen ? "always" : "never"} dpr={[1, isSmall() ? 1.5 : 2]} camera={{ position: [0, 0, 7], fov: 35 }} gl={{ antialias: true, powerPreference: "high-performance" }}>
        <FollowPointer target={target} pointer={pointer} />
        <Floating rotate={false} offsetY={0.3}>
          <Rings pointer={pointer} mix={mix} />
        </Floating>
      </Canvas>
    </div>
  );
}
