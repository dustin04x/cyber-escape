// CRT monitor shader — phosphor glow, scanlines, subtle curvature distortion
export const crtVertexShader = `
varying vec2 vUv;
varying vec3 vPosition;
void main() {
  vUv = uv;
  vPosition = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const crtFragmentShader = `
uniform float time;
uniform float power; // 0..1
uniform vec3 phosphorColor;
varying vec2 vUv;
varying vec3 vPosition;

float scanline(vec2 uv) {
  return sin(uv.y * 800.0) * 0.5 + 0.5;
}

float vignette(vec2 uv) {
  vec2 center = vec2(0.5);
  float d = distance(uv, center);
  return 1.0 - smoothstep(0.35, 0.85, d);
}

void main() {
  if (power < 0.01) {
    gl_FragColor = vec4(0.02, 0.02, 0.02, 1.0);
    return;
  }

  // Subtle barrel distortion
  vec2 uv = vUv;
  vec2 centered = uv - 0.5;
  float dist = dot(centered, centered);
  float distortion = 1.0 + 0.06 * dist;
  uv = centered * distortion + 0.5;

  // Phosphor base
  vec3 color = phosphorColor * 0.55;

  // Scanlines (stronger when dim)
  float scan = scanline(uv);
  float scanIntensity = 0.35 + 0.25 * (1.0 - power);
  color *= 1.0 - scan * scanIntensity;

  // Vignette / darkened edges
  color *= vignette(uv);

  // Static noise
  float noise = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453);
  color += noise * 0.03 * power;

  // Flicker
  float flicker = 0.98 + 0.04 * sin(time * 17.0 + vPosition.x * 2.0);
  color *= flicker;

  // Glow bloom-ish center
  float glow = exp(-dist * 3.0) * 0.15 * power;
  color += phosphorColor * glow;

  gl_FragColor = vec4(color * power, 1.0);
}
`;
