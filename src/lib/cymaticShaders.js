// Frequency-driven standing-wave field for the Liquid Chrome sculpture.
// This is an artistic spherical resonance model, not a physical water solver.
export const CYMATIC_VERT = /* glsl */ `
uniform float uTime;
uniform float uFrequency;
uniform float uAmplitude;
uniform float uNoise;
uniform float uShape;
uniform float uPresence;
uniform float uScroll;
uniform float uDissolve;
varying vec3 vDir;
uniform vec3 uPointerDir;
varying vec3 vNormalV;
varying vec3 vPosV;
varying float vPattern;

float resonance(vec3 d) {
  float theta = atan(d.z, d.x);
  float latitude = asin(clamp(d.y, -1.0, 1.0));
  float bands = 3.0 + uFrequency * 13.0;
  float radial = sin((latitude + 1.5707963) * bands);
  // Los lóbulos deben ser un número entero (si no, se abre una costura),
  // así que antes de cada cambio se funde una figura con la siguiente.
  float steps = uFrequency * 10.0;
  float lobes = 2.0 + floor(steps);
  float angular = mix(cos(theta * lobes), cos(theta * (lobes + 1.0)), smoothstep(0.6, 1.0, fract(steps)));
  float interference = radial * angular;
  float rings = sin(length(d.xz) * (8.0 + uFrequency * 28.0) - uTime * 0.22);
  return interference * 0.72 + rings * 0.18;
}

float field(vec3 d) {
  float pattern = resonance(d);
  // Ondas lentas de distintas escalas: dan sensación de materia viva sin agitar la forma.
  float driftA = sin(d.x * 3.4 + uTime * 0.20) * cos(d.z * 2.8 - uTime * 0.16);
  float driftB = sin(d.y * 4.1 - uTime * 0.13 + d.x * 1.7);
  float organicMotion = driftA * 0.035 + driftB * 0.018;

  // Pulso de resonancia discreto para que la superficie respire, no bombee.
  float pulse = sin(uTime * 0.48 + uFrequency * 8.0) * 0.045;
  // Ruido blanco: rizado fino y rápido sobre la superficie.
  float grain = sin(d.x * 23.0 + uTime * 9.0) * sin(d.y * 27.0 - uTime * 11.0) * sin(d.z * 25.0 + uTime * 7.0);
  return grain * uNoise * 0.065 + pattern * uAmplitude * 0.19 + (pulse + organicMotion) * uAmplitude;
}

// Bulto hacia el cursor. Va aparte de uShape para que también responda la esfera.
float poke(vec3 d) {
  return pow(max(dot(d, normalize(uPointerDir)), 0.0), 6.0) * uPresence * 0.2;
}

void main() {
  vec3 d = normalize(position);
  vec3 up = abs(d.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 tangent = normalize(cross(up, d));
  vec3 bitangent = cross(d, tangent);
  float e = 0.012;
  vec3 p0 = d * (1.0 + field(d) * uShape + poke(d));
  vec3 d1 = normalize(d + tangent * e);
  vec3 d2 = normalize(d + bitangent * e);
  vec3 p1 = d1 * (1.0 + field(d1) * uShape + poke(d1));
  vec3 p2 = d2 * (1.0 + field(d2) * uShape + poke(d2));
  vec3 n = normalize(cross(p1 - p0, p2 - p0));
  if (dot(n, d) < 0.0) n = -n;
  vDir = d;
  p0 *= 1.0 + uDissolve * 0.18; // la materia se expande mientras se deshace
  vec4 mv = modelViewMatrix * vec4(p0, 1.0);
  vNormalV = normalize(normalMatrix * n);
  vPosV = mv.xyz;
  vPattern = resonance(d);
  gl_Position = projectionMatrix * mv;
}
`;
