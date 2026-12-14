import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, ShaderMaterial, TorusGeometry, Vector3 } from "three";
import { CHROME_FRAG, LIQUID_VERT, RINGS_VERT } from "../lib/sculptureShaders.js";

const ORANGE = "#ff5a1f"; // naranja provisional

const smooth = (rate, dt) => 1 - Math.exp(-dt * rate);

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

function Floating({ children }) {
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
    const p = reduceMotion ? 0 : Math.sin((st.clock.elapsedTime * Math.PI * 2) / FLOAT_PERIOD);
    body.current.position.y = p * FLOAT_HEIGHT;
    // Cuando la escultura sube, el charco se hace más pequeño y tenue (está más lejos).
    const k = 1 - p * 0.10;
    glow.current.scale.set(2.6 * k, 0.26 * k, 1);
    material.uniforms.uOpacity.value = 0.16 * (1 - p * 0.35);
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
function Liquid({ pointer }) {
  const scrollRaw = useScrollRef();
  const reduceMotion = useReduceMotion();
  const state = useRef({ presence: 0, scroll: 0 });
  const viewportWidth = useThree((s) => s.viewport.width);
  const fit = Math.min(1, viewportWidth / 3.6);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: LIQUID_VERT,
        fragmentShader: CHROME_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uPresence: { value: 0 },
          uScroll: { value: 0 },
          uPointerDir: { value: new Vector3(0, 0, 1) },
          uOrange: { value: new Color(ORANGE) },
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
    u.uPresence.value = s.presence;
    u.uScroll.value = reduceMotion ? 0 : s.scroll;
    u.uPointerDir.value.set(pointer.current.x * 2.2, -pointer.current.y * 2.2, 1).normalize();
  });

  return (
    <Floating>
      <group scale={1.45 * fit}>
        <mesh material={material}>
          <icosahedronGeometry args={[1, 32]} />
        </mesh>
      </group>
    </Floating>
  );
}

// ---------------------------------------------------------------------------
// Opción B: anillos de frecuencia
// ---------------------------------------------------------------------------
const RING_COUNT = 9;

function Rings({ pointer }) {
  const scrollRaw = useScrollRef();
  const reduceMotion = useReduceMotion();
  const state = useRef({ presence: 0, scroll: 0 });
  const group = useRef(null);
  const ringRefs = useRef([]);
  const viewportWidth = useThree((s) => s.viewport.width);
  const fit = Math.min(1, viewportWidth / 3.6);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: RINGS_VERT,
        fragmentShader: CHROME_FRAG,
        uniforms: { uOrange: { value: new Color(ORANGE) } },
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

    // El conjunto se inclina hacia el cursor y se "abre" con el scroll.
    const g = group.current;
    g.rotation.x = -0.95 + pointer.current.y * 0.45 + s.scroll * 0.55;
    g.rotation.y = -0.25 + pointer.current.x * 0.6 + (reduceMotion ? 0 : Math.sin(t * 0.2) * 0.08);

    // Onda que viaja de adentro hacia afuera: cada anillo sube y baja con un desfase.
    const amp = 0.10 + 0.16 * s.presence + 0.10 * s.scroll;
    for (let i = 0; i < RING_COUNT; i++) {
      const ring = ringRefs.current[i];
      if (!ring) continue;
      const phase = t * 1.4 - i * 0.55;
      ring.position.z = Math.sin(phase) * amp;
      ring.scale.setScalar(1 + Math.sin(phase) * 0.03);
    }
  });

  return (
    <Floating>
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
    </Floating>
  );
}

export default function SculptureCanvas({ pointer, onReady, variant = "liquid" }) {
  return (
    <div className="stage-canvas">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 7], fov: 35 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={onReady}
      >
        {variant === "rings" ? <Rings pointer={pointer} /> : <Liquid pointer={pointer} />}
      </Canvas>
    </div>
  );
}
