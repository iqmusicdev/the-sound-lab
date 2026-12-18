import { useEffect, useRef } from "react";

const VERTEX = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform vec2 resolution;
uniform float time;
uniform vec2 pointer;
uniform vec2 pointerVelocity;
uniform float pointerActive;
uniform sampler2D textMask;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float value = 0.0, amplitude = 0.5;
  for (int i = 0; i < 3; i++) {
    value += noise(p) * amplitude;
    p = mat2(1.6, -1.2, 1.2, 1.6) * p + 0.13;
    amplitude *= 0.5;
  }
  return value;
}
vec3 palette(float t) {
  vec3 c0 = vec3(0.10, 0.88, 1.00); // cyan
  vec3 c1 = vec3(0.20, 0.43, 1.00); // blue
  vec3 c2 = vec3(0.60, 0.30, 1.00); // violet
  vec3 c3 = vec3(0.95, 0.25, 0.70); // magenta
  vec3 c4 = vec3(0.22, 0.88, 0.68); // mint
  t = fract(t);
  if (t < 0.25) return mix(c0, c1, smoothstep(0.0, 0.25, t));
  if (t < 0.50) return mix(c1, c2, smoothstep(0.25, 0.50, t));
  if (t < 0.75) return mix(c2, c3, smoothstep(0.50, 0.75, t));
  return mix(c3, c4, smoothstep(0.75, 1.0, t));
}
void main() {
  vec2 uv = vUv;
  float aspect = resolution.x / max(resolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (pointer - 0.5) * vec2(aspect, 1.0);
  vec2 delta = p - m;
  float radius = length(delta);
  float influence = pointerActive * exp(-radius * 5.2);
  vec2 swirl = vec2(-delta.y, delta.x) * (1.25 + length(pointerVelocity) * 4.5);
  vec2 push = normalize(delta + vec2(0.0001)) * 1.45;
  vec2 cursorForce = (swirl * 0.9 + push * 0.45) * influence;

  // Fast-moving, warped noise behaves like colored smoke carried by air.
  vec2 flow = p * vec2(3.0, 2.1);
  flow += vec2(time * 0.82, -time * 0.61);
  float warpA = fbm(flow + vec2(1.7, -2.4) + cursorForce * 4.2);
  float warpB = fbm(flow * 1.35 + vec2(-3.1, 4.2) - cursorForce * 3.8);
  vec2 warped = flow + vec2(warpA, warpB) * 2.3 + cursorForce * 4.0;
  float cloud = fbm(warped);
  float detail = fbm(warped * 2.1 - vec2(time * 0.42, time * 0.31));
  float wisps = 1.0 - abs(cloud * 2.0 - 1.0);
  float density = smoothstep(0.24, 0.76, cloud * 0.72 + detail * 0.28);
  density = max(density * 0.82, smoothstep(0.48, 0.92, wisps) * 0.42);
  float colorFlow = cloud * 0.52 + detail * 0.28 + warpA * 0.2 + time * 0.075;
  vec3 color = palette(colorFlow);
  color *= 0.72 + density * 0.55;
  float mask = texture2D(textMask, uv).r;
  float alpha = mask * density * 0.98;
  gl_FragColor = vec4(color, alpha);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function FluidText({ children, className = "" }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
    });
    if (!gl) {
      root.classList.add("fluid-text--fallback");
      return;
    }

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) {
      root.classList.add("fluid-text--fallback");
      return;
    }
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      root.classList.add("fluid-text--fallback");
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
    gl.useProgram(program);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uniforms = {};
    ["resolution", "time", "pointer", "pointerVelocity", "pointerActive", "textMask"].forEach((name) => {
      uniforms[name] = gl.getUniformLocation(program, name);
    });

    const maskCanvas = document.createElement("canvas");
    const maskCtx = maskCanvas.getContext("2d");
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniforms.textMask, 0);

    let width = 1, height = 1, dpr = 1, start = performance.now();
    let raf = 0, visible = false, active = false;
    let pointer = [0.5, 0.5], velocity = [0, 0], previous = [0.5, 0.5];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const rect = root.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.0);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      maskCanvas.width = canvas.width;
      maskCanvas.height = canvas.height;
      const style = getComputedStyle(root);
      maskCtx.setTransform(1, 0, 0, 1, 0, 0);
      maskCtx.clearRect(0, 0, canvas.width, canvas.height);
      // Use an opaque black/white mask and sample its red channel in the shader.
      // This avoids relying on canvas alpha premultiplication during WebGL upload.
      maskCtx.fillStyle = "#000";
      maskCtx.fillRect(0, 0, canvas.width, canvas.height);
      maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      maskCtx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      maskCtx.textAlign = "left";
      maskCtx.textBaseline = "middle";
      maskCtx.fillStyle = "#fff";
      maskCtx.letterSpacing = style.letterSpacing;
      maskCtx.fillText(String(children), 0, height / 2);
      maskCtx.setTransform(1, 0, 0, 1, 0, 0);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);
      gl.uniform2f(uniforms.resolution, width, height);
    };

    const render = (now) => {
      if (!visible) return;
      const elapsed = reduced ? 0 : (now - start) * 0.001;
      velocity[0] *= 0.88;
      velocity[1] *= 0.88;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uniforms.time, elapsed);
      gl.uniform2f(uniforms.pointer, pointer[0], pointer[1]);
      gl.uniform2f(uniforms.pointerVelocity, velocity[0], velocity[1]);
      gl.uniform1f(uniforms.pointerActive, active ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reduced) raf = requestAnimationFrame(render);
    };

    const onMove = (event) => {
      const rect = root.getBoundingClientRect();
      const next = [
        Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
        1 - Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
      ];
      velocity = [(next[0] - previous[0]) * 9, (next[1] - previous[1]) * 9];
      pointer = next;
      previous = next;
      active = true;
      if (reduced) render(performance.now());
    };
    const onLeave = () => { active = false; velocity = [0, 0]; };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) render(performance.now());
    }, { rootMargin: "100px" });
    const resizeObserver = new ResizeObserver(resize);
    observer.observe(root);
    resizeObserver.observe(root);
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    resize();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      resizeObserver.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, [children]);

  return (
    <span ref={rootRef} className={`fluid-text ${className}`}>
      <span className="fluid-text__accessible">{children}</span>
      <canvas ref={canvasRef} className="fluid-text__canvas" aria-hidden="true" />
    </span>
  );
}
