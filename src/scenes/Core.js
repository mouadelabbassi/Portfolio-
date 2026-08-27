import * as THREE from 'three';
import noiseShader from '../shaders/noise.glsl?raw';
import vertexTemplate from '../shaders/core.vert.glsl?raw';
import fragmentShader from '../shaders/core.frag.glsl?raw';

const vertexShader = vertexTemplate.replace('/*__NOISE__*/', noiseShader);

const tickerVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uMotion;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aBrightness;
  varying float vBrightness;

  void main() {
    vec3 p = position;
    float lane = 18.0;
    p.x = mod(p.x + uTime * aSpeed * uMotion + lane * 0.5, lane) - lane * 0.5;
    p.y += sin(uTime * 0.34 + aPhase) * 0.018 * uMotion;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (1.2 + aBrightness * 2.3) * min(2.0, 8.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
    vBrightness = aBrightness;
  }
`;

const tickerFragmentShader = /* glsl */ `
  varying float vBrightness;

  void main() {
    vec2 centered = gl_PointCoord - 0.5;
    float edge = step(abs(centered.x), 0.19) * step(abs(centered.y), 0.48);
    vec3 deep = vec3(0.227, 0.051, 0.063);
    vec3 hot = vec3(1.0, 0.129, 0.22);
    vec3 color = mix(deep, hot, pow(vBrightness, 4.0) * 0.64);
    gl_FragColor = vec4(color, edge * (0.18 + vBrightness * 0.48));
  }
`;

function heartbeat(phase) {
  const gaussian = (x, center, width) => Math.exp(-((x - center) ** 2) / width);
  const primary = gaussian(phase, 0.105, 0.00046);
  const secondary = gaussian(phase, 0.18, 0.0011) * 0.42;
  const recovery = gaussian(phase, 0.28, 0.003) * 0.09;
  return Math.min(1, primary + secondary + recovery);
}

export class SignalCore {
  constructor({ reducedMotion = false, ambient = false, lowPower = false } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'The Core — source signal';
    this.reducedMotion = reducedMotion;
    this.ambient = ambient;
    this.elapsed = 0;
    this.cycleElapsed = 0;
    this.cycleIndex = 0;
    this.period = 3.25;

    const detail = ambient || lowPower ? 2 : 4;
    const geometry = new THREE.IcosahedronGeometry(1.0, detail);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uMotion: { value: reducedMotion ? 0 : 1 },
        uIntensity: { value: ambient ? 0.58 : 0.88 },
      },
      transparent: true,
      depthWrite: true,
      toneMapped: true,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.name = 'Noise-displaced signal core';
    this.group.add(this.mesh);

    if (!ambient) {
      this.ticker = this.createTicker(lowPower ? 120 : 340);
      this.ticker.position.set(0, -0.03, -2.4);
      this.group.add(this.ticker);
    }
  }

  createTicker(count) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    const brightness = new Float32Array(count);

    for (let i = 0; i < count; i += 1) {
      const seed = Math.sin((i + 1) * 73.156) * 43758.5453;
      const random = seed - Math.floor(seed);
      positions[i * 3] = (i / count - 0.5) * 18;
      positions[i * 3 + 1] = (random - 0.5) * 0.62;
      positions[i * 3 + 2] = (Math.sin(i * 9.71) * 0.5 + 0.5) * -0.7;
      speeds[i] = 0.11 + random * 0.24;
      phases[i] = random * Math.PI * 2;
      brightness[i] = i % 19 === 0 ? 0.92 : 0.12 + random * 0.36;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: tickerVertexShader,
      fragmentShader: tickerFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uMotion: { value: this.reducedMotion ? 0 : 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const points = new THREE.Points(geometry, material);
    points.name = 'Market ticker particle band';
    return points;
  }

  setIntensity(value) {
    this.mesh.material.uniforms.uIntensity.value = value;
  }

  update(delta, elapsed) {
    if (this.reducedMotion) return;

    this.elapsed = elapsed;
    this.cycleElapsed += delta;
    if (this.cycleElapsed >= this.period) {
      this.cycleElapsed %= this.period;
      this.cycleIndex += 1;
      const irregular = Math.sin(this.cycleIndex * 12.9898) * 43758.5453;
      const unit = irregular - Math.floor(irregular);
      this.period = 2.7 + unit * 1.15;
    }

    const phase = this.cycleElapsed / this.period;
    const pulse = heartbeat(phase);
    this.mesh.material.uniforms.uTime.value = elapsed;
    this.mesh.material.uniforms.uPulse.value = pulse;
    this.mesh.rotation.y = Math.sin(elapsed * 0.09) * 0.026;
    this.mesh.rotation.x = Math.cos(elapsed * 0.065) * 0.012;

    if (this.ticker) {
      this.ticker.material.uniforms.uTime.value = elapsed;
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    if (this.ticker) {
      this.ticker.geometry.dispose();
      this.ticker.material.dispose();
    }
  }
}
