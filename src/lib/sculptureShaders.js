/*
 * Shaders de la escultura del Hero (sin dependencias, sin drei).
 *
 * Iluminación de estudio procedural: softboxes blancos, bandas verticales
 * y reflejos fríos azul acero. Es una aproximación artística al cromo;
 * todavía no utiliza un environment map real.
 *
 * three.js añade solo las declaraciones de position, normal, modelViewMatrix,
 * projectionMatrix y normalMatrix, por eso aquí no se declaran.
 */

// ---------- Fragment compartido (Liquid Chrome) ----------
export const CHROME_FRAG = /* glsl */ `
uniform vec3 uSteelBlue;
uniform float uFade;
varying vec3 vNormalV;
varying vec3 vPosV;

void main() {
  vec3 n = normalize(vNormalV);
  vec3 v = normalize(-vPosV);
  vec3 r = reflect(-v, n);

  // Softbox superior ancho y dos paneles verticales de estudio.
  float topSoftbox = smoothstep(0.05, 0.82, r.y) *
                    (1.0 - smoothstep(0.82, 0.98, abs(r.x)));
  float sidePanel = exp(-pow((r.x - 0.58) * 5.0, 2.0)) *
                    smoothstep(-0.55, 0.55, r.y);
  float sidePanelLeft = exp(-pow((r.x + 0.72) * 7.0, 2.0)) *
                        smoothstep(-0.35, 0.65, r.y);

  // Franjas definidas para dar lectura de metal pulido.
  float bands = smoothstep(0.88, 0.985, sin(r.x * 5.2 + r.y * 1.8));
  float lowerBounce = smoothstep(0.15, 0.95, -r.y);
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.2);

  vec3 col = vec3(0.006, 0.008, 0.012);
  col += vec3(0.96, 0.98, 1.0) * topSoftbox * 0.92;
  col += vec3(0.78, 0.84, 0.92) * bands * 0.48;
  col += vec3(0.72, 0.82, 0.94) * sidePanel * 0.58;
  col += vec3(0.90, 0.94, 1.0) * sidePanelLeft * 0.34;
  col += uSteelBlue * lowerBounce * 0.16;
  col += uSteelBlue * fresnel * 0.20;

  gl_FragColor = vec4(col * uFade, 1.0);
}
`;

// ---------- Opción A: superficie líquida ----------
const SNOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

export const LIQUID_VERT = /* glsl */ `
uniform float uTime;
uniform float uPresence;   // 0..1  cuánto está el cursor sobre la escultura
uniform float uScroll;     // 0..1  progreso del scroll del Hero
uniform vec3  uPointerDir; // dirección (espacio local) hacia donde apunta el cursor
varying vec3 vNormalV;
varying vec3 vPosV;

${SNOISE}

// Altura de la superficie en la dirección d (vector unitario desde el centro).
float field(vec3 d) {
  float t = uTime;
  // Cuerpo líquido: dos capas de ruido que se desplazan lentamente.
  float n = snoise(d * 1.0 + vec3(0.0, 0.0, t * 0.16));
  n += 0.25 * snoise(d * 2.2 + vec3(t * 0.10, 0.0, 0.0));
  // Frecuencia: ondas que viajan por la superficie. El scroll cambia su fase.
  float w = sin(dot(d, normalize(vec3(0.3, 1.0, 0.2))) * 9.0 - t * 1.2 + uScroll * 6.0);
  float ripple = w * (0.035 + 0.03 * uScroll);
  // El cursor "hunde" y levanta la superficie hacia donde apunta.
  float bulge = pow(max(dot(d, uPointerDir), 0.0), 4.0) * 0.24 * uPresence;
  return n * 0.13 + ripple + bulge;
}

void main() {
  vec3 d = normalize(position);

  // Normal analítica: se desplazan dos vecinos y se hace un producto cruz.
  vec3 up = abs(d.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 t = normalize(cross(up, d));
  vec3 b = cross(d, t);
  float e = 0.02;
  vec3 d1 = normalize(d + t * e);
  vec3 d2 = normalize(d + b * e);
  vec3 p0 = d  * (1.0 + field(d));
  vec3 p1 = d1 * (1.0 + field(d1));
  vec3 p2 = d2 * (1.0 + field(d2));
  vec3 nrm = normalize(cross(p1 - p0, p2 - p0));
  if (dot(nrm, d) < 0.0) nrm = -nrm;

  vec4 mv = modelViewMatrix * vec4(p0, 1.0);
  vNormalV = normalize(normalMatrix * nrm);
  vPosV = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

// ---------- Opción B: anillos de frecuencia (geometría normal de three) ----------
export const RINGS_VERT = /* glsl */ `
varying vec3 vNormalV;
varying vec3 vPosV;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vPosV = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;
