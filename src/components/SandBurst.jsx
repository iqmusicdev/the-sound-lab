// La esfera estalla en granos de arena; los granos escriben una frase, que se vuelve sólida,
// regresa a arena y el viento se la lleva.
// Todo depende de journey.p, así que al subir se devuelve.
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { BufferAttribute, BufferGeometry, ShaderMaterial, Vector2 } from "three";
import { journey, ramp, isSmall, TIMELINE as T } from "../lib/journey.js";

const PHRASE = ["SOUND BECOMES", "MATTER."];
const COUNT = isSmall() ? 9000 : 24000; // menos granos en el celular
const TEXT_SHARE = 0.8; // el resto queda como polvo flotando

// Escribe la frase centrada; la usan el título sólido y el destino de los granos.
function drawPhrase(ctx, width, height) {
  const family = getComputedStyle(document.querySelector("h1") ?? document.body).fontFamily;
  ctx.font = `700 100px ${family}`;
  const widest = Math.max(...PHRASE.map((line) => ctx.measureText(line).width));
  const size = Math.min((width * 0.8 * 100) / widest, height * 0.22);
  ctx.font = `700 ${size}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  PHRASE.forEach((line, i) => {
    ctx.fillStyle = i === 1 ? "#777777" : "#f5f5f0"; // "MATTER." en gris, como "Sound & Design."
    ctx.fillText(line, width / 2, height / 2 + (i - 0.5) * size * 1.02);
  });
}

// Devuelve un punto al azar dentro de las letras para cada grano.
function textTargets(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  drawPhrase(ctx, width, height);

  const pixels = ctx.getImageData(0, 0, width, height).data;
  const inside = [];
  const step = width < 760 ? 1 : 2;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (pixels[(y * width + x) * 4 + 3] > 128) inside.push(x, y);
    }
  }
  const out = new Float32Array(COUNT * 2);
  for (let i = 0; i < COUNT; i++) {
    const k = Math.floor(Math.random() * (inside.length / 2)) * 2;
    out[i * 2] = inside[k] + Math.random() * 2 - 1;
    out[i * 2 + 1] = inside[k + 1] + Math.random() * 2 - 1;
  }
  return out;
}

const VERT = /* glsl */ `
attribute vec3 aDir;
attribute vec4 aSeed;
attribute vec2 aText;
uniform float uP, uTime, uRadius, uDpr, uGrain;
uniform vec2 uSize, uCenter;
uniform vec4 uBurst, uGather, uSolid, uMelt, uWind; // (inicio, fin, -, -)
varying float vAlpha;
varying float vTone;

void main() {
  float reach = max(uSize.x, uSize.y);
  float b = clamp((uP - uBurst.x - aSeed.x * 0.025) / (uBurst.y - uBurst.x), 0.0, 1.0);
  float out_ = 1.0 - pow(1.0 - b, 3.0); // sale con fuerza y frena

  // Parte desde la superficie de la esfera y sale en todas las direcciones.
  vec2 surface = aDir.xy * uRadius;
  vec2 heading = normalize(aDir.xy + vec2(0.0001));
  vec2 offset = surface + heading * out_ * reach * (0.04 + 0.62 * pow(aSeed.y, 1.6));
  // Algunos granos pasan muy cerca de la cámara: crecen y se alejan más.
  float near = pow(max(aDir.z, 0.0), 3.0) * step(0.9, aSeed.z) * out_;
  offset *= 1.0 + near * 0.8;
  vec2 pos = uCenter + offset;
  pos += vec2(sin(uTime * 0.7 + aSeed.w * 40.0), cos(uTime * 0.6 + aSeed.x * 40.0)) * 9.0 * b;

  // Reagrupación en la frase, con un pequeño remolino en el camino.
  float isText = step(aSeed.w, ${TEXT_SHARE.toFixed(2)});
  float g = smoothstep(0.0, 1.0, clamp((uP - uGather.x - aSeed.z * 0.05) / (uGather.y - uGather.x - 0.05), 0.0, 1.0));
  vec2 swirl = vec2(-heading.y, heading.x) * sin(g * 3.14159) * (30.0 + 120.0 * aSeed.x);
  vec2 home = aText + vec2(sin(uTime * 2.0 + aSeed.x * 90.0), cos(uTime * 1.7 + aSeed.y * 90.0)) * 0.8;
  pos = mix(pos, home + swirl, g * isText);

  // El viento se lleva la frase de izquierda a derecha.
  float start = uWind.x + clamp(pos.x / uSize.x, 0.0, 1.0) * 0.05 + aSeed.y * 0.02;
  float w = clamp((uP - start) / (uWind.y - start), 0.0, 1.0);
  pos.x += w * w * uSize.x * (0.25 + 0.8 * aSeed.x);
  pos.y += w * (sin(aSeed.z * 50.0 + uTime) * 70.0 - 50.0 * aSeed.y);

  gl_Position = vec4(pos.x / uSize.x * 2.0 - 1.0, 1.0 - pos.y / uSize.y * 2.0, 0.0, 1.0);
  // Los granos grandes se afinan al formar las letras, para que se lean nítidas.
  near *= 1.0 - g * isText;
  float size = mix(1.4, 3.2, aSeed.y * aSeed.y) + near * 22.0;
  gl_PointSize = size * uDpr * mix(1.0, uGrain, g * isText); // letras pequeñas, granos finos
  float dust = mix(1.0, 0.3, g * (1.0 - isText));
  // Al solidificarse el título, los granos se apagan dentro de las letras.
  float solid = smoothstep(uSolid.x, uSolid.y, uP) * (1.0 - smoothstep(uMelt.x, uMelt.y, uP));
  vAlpha = smoothstep(uBurst.x - 0.012, uBurst.x + 0.012, uP) * (1.0 - solid) * (1.0 - w) * dust * (1.0 - near * 0.65);
  vTone = 0.55 + 0.45 * aSeed.x + g * isText * 0.3;
  // Los granos de la segunda línea se vuelven grises al formar "MATTER.".
  float second = step(uSize.y * 0.5, aText.y);
  vTone = mix(vTone, min(vTone, 1.0) * 0.5, second * g * isText);
}
`;

const FRAG = /* glsl */ `
varying float vAlpha;
varying float vTone;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.55, 1.0, d)) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vec3(min(vTone, 1.0)), a);
}
`;

function Grains({ stageRef }) {
  const { width, height } = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const smoothed = useRef(new Vector2(width / 2, height / 2));
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const dirs = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT * 4);
    for (let i = 0; i < COUNT; i++) {
      const z = Math.random() * 2 - 1;
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      dirs.set([Math.cos(angle) * r, Math.sin(angle) * r, z], i * 3);
      seeds.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    g.setAttribute("position", new BufferAttribute(new Float32Array(COUNT * 3), 3));
    g.setAttribute("aDir", new BufferAttribute(dirs, 3));
    g.setAttribute("aSeed", new BufferAttribute(seeds, 4));
    g.setAttribute("aText", new BufferAttribute(new Float32Array(COUNT * 2), 2));
    return g;
  }, []);

  useEffect(() => {
    geometry.setAttribute("aText", new BufferAttribute(textTargets(width, height), 2));
  }, [geometry, width, height, fontsReady]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthTest: false,
        uniforms: {
          uP: { value: 0 },
          uTime: { value: 0 },
          uRadius: { value: 100 },
          uDpr: { value: 1 },
          uGrain: { value: 1 },
          uSize: { value: new Vector2(1, 1) },
          uCenter: { value: new Vector2() },
          uBurst: { value: [...T.burst, 0, 0] },
          uGather: { value: [...T.gather, 0, 0] },
          uSolid: { value: [...T.solid, 0, 0] },
          uMelt: { value: [...T.melt, 0, 0] },
          uWind: { value: [...T.wind, 0, 0] },
        },
      }),
    []
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material]
  );

  useFrame((st) => {
    const u = material.uniforms;
    u.uP.value = journey.p;
    u.uTime.value = st.clock.elapsedTime;
    u.uDpr.value = dpr;
    u.uGrain.value = Math.min(1, Math.max(0.55, width / 1100));
    u.uSize.value.set(width, height);
    const stage = stageRef.current;
    if (!stage) return;
    const box = stage.getBoundingClientRect();
    // El origen de la explosión es la esfera; después del estallido se queda en su sitio.
    if (journey.p < T.burst[1]) smoothed.current.set(box.left + box.width / 2, box.top + box.height / 2);
    u.uCenter.value.copy(smoothed.current);
    // Radio de la esfera en píxeles (cámara del Hero: distancia 7, fov 35).
    const fit = Math.min(1, (4.414 * box.width) / box.height / 3.6); // igual que la escultura
    u.uRadius.value = (1.28 * fit * box.height) / 2 / 2.207;
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export default function SandBurst({ stageRef }) {
  const [active, setActive] = useState(false);
  const [mounted, setMounted] = useState(false); // el segundo lienzo 3D solo se crea al empezar a bajar
  const layer = useRef(null);
  const wave = useRef(null);
  const title = useRef(null);

  // El título sólido se vuelve a dibujar si cambia el tamaño o cuando cargan las fuentes.
  useEffect(() => {
    const canvas = title.current;
    const paint = () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      const ratio = Math.min(2, window.devicePixelRatio);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      const ctx = canvas.getContext("2d");
      ctx.scale(ratio, ratio);
      drawPhrase(ctx, width, height);
    };
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    document.fonts.ready.then(paint);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let frame;
    function tick() {
      const p = journey.p;
      const on = p > T.burst[0] - 0.03 && p < 0.999;
      setActive(on);
      if (p > 0.03) setMounted(true);
      layer.current.style.visibility = on ? "visible" : "hidden";
      // Onda expansiva: un aro fino que cruza la pantalla en el momento del estallido.
      const w = ramp(T.burst[0], T.burst[1], p);
      wave.current.style.scale = 0.2 + w * 2.1;
      wave.current.style.opacity = on ? Math.sin(Math.PI * w) * 0.8 : 0;
      title.current.style.opacity = ramp(...T.solid, p) * (1 - ramp(...T.melt, p));
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div ref={layer} className="sand-burst" aria-hidden="true">
      <span ref={wave} className="sand-burst__wave" />
      <canvas ref={title} className="sand-burst__title" />
      {mounted && (
        <Canvas dpr={[1, isSmall() ? 1.5 : 2]} frameloop={active ? "always" : "never"} gl={{ antialias: false, alpha: true }}>
          <Grains stageRef={stageRef} />
        </Canvas>
      )}
    </div>
  );
}
