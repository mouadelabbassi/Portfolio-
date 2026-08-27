uniform float uTime;
uniform float uPulse;
uniform float uMotion;

varying vec3 vNormalView;
varying vec3 vViewDirection;
varying float vSignal;

/*__NOISE__*/

void main() {
  float slowNoise = snoise(normal * 1.85 + vec3(uTime * 0.105));
  float fineNoise = snoise(normal * 4.2 - vec3(uTime * 0.065)) * 0.32;
  float signal = slowNoise + fineNoise;
  float displacement = signal * 0.13 * uMotion + uPulse * 0.075;
  vec3 displaced = position + normal * displacement;
  vec4 viewPosition = modelViewMatrix * vec4(displaced, 1.0);

  vNormalView = normalize(normalMatrix * normal);
  vViewDirection = normalize(-viewPosition.xyz);
  vSignal = signal;

  gl_Position = projectionMatrix * viewPosition;
}
