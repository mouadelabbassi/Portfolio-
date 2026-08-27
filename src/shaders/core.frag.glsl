uniform float uPulse;
uniform float uIntensity;

varying vec3 vNormalView;
varying vec3 vViewDirection;
varying float vSignal;

void main() {
  float facing = max(dot(normalize(vNormalView), normalize(vViewDirection)), 0.0);
  float fresnel = pow(1.0 - facing, 3.1);
  float fractured = smoothstep(0.1, 0.92, vSignal * 0.5 + 0.5);

  vec3 shadowColor = vec3(0.008, 0.006, 0.007);
  vec3 deepRed = vec3(0.227, 0.051, 0.063);
  vec3 coreRed = vec3(0.541, 0.071, 0.125);
  vec3 glowRed = vec3(1.0, 0.129, 0.22);

  vec3 color = mix(shadowColor, deepRed, 0.11 + fractured * 0.075);
  color = mix(color, coreRed, fresnel * 0.3);
  color += glowRed * fresnel * (0.36 + uPulse * 0.18) * uIntensity;

  float alpha = 0.91 + fresnel * 0.09;
  gl_FragColor = vec4(color, alpha);
}
