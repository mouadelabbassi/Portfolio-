import * as THREE from 'three';

const COLORS = {
  void: 0x050506,
  panel: 0x0c0c0e,
  line: 0x1c1c1f,
  deep: 0x3a0d10,
  core: 0x8a1220,
  glow: 0xff2138,
  muted: 0x8a8a8f,
};

const SCENE_ORDER = ['threads', 'alpha', 'waveform', 'grid', 'ledger', 'console', 'contact'];

function seeded(index, salt = 0) {
  const value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function frameGeometry(width, height) {
  return new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-width / 2, -height / 2, 0),
    new THREE.Vector3(width / 2, -height / 2, 0),
    new THREE.Vector3(width / 2, -height / 2, 0),
    new THREE.Vector3(width / 2, height / 2, 0),
    new THREE.Vector3(width / 2, height / 2, 0),
    new THREE.Vector3(-width / 2, height / 2, 0),
    new THREE.Vector3(-width / 2, height / 2, 0),
    new THREE.Vector3(-width / 2, -height / 2, 0),
  ]);
}

function makeThreads() {
  const group = new THREE.Group();
  group.name = 'The Threads — connected retrieval sources';
  const materials = [];
  const runners = [];
  const starts = new THREE.Vector3(0.8, 0, 0);
  const destinations = [
    new THREE.Vector3(2.25, 1.1, -8.2),
    new THREE.Vector3(2.25, -1.05, -8.5),
  ];

  destinations.forEach((destination, index) => {
    const midpoint = new THREE.Vector3(
      index === 0 ? -0.8 : 1.1,
      index === 0 ? 0.62 : -0.48,
      -4.15,
    );
    const curve = new THREE.CatmullRomCurve3([starts, midpoint, destination]);
    const geometry = new THREE.TubeGeometry(curve, 56, index === 0 ? 0.012 : 0.009, 4, false);
    const material = new THREE.MeshBasicMaterial({
      color: index === 0 ? COLORS.core : COLORS.deep,
      transparent: true,
      opacity: 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    materials.push(material);
    group.add(new THREE.Mesh(geometry, material));

    const runnerMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.glow,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const runner = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), runnerMaterial);
    runner.userData = { curve, offset: index * 0.46 };
    materials.push(runnerMaterial);
    runners.push(runner);
    group.add(runner);

    const frameMaterial = new THREE.LineBasicMaterial({
      color: index === 0 ? COLORS.core : COLORS.deep,
      transparent: true,
      opacity: index === 0 ? 0.4 : 0.28,
      blending: THREE.AdditiveBlending,
    });
    const frame = new THREE.LineSegments(frameGeometry(2.45, 1.36), frameMaterial);
    frame.position.copy(destination);
    frame.position.z -= 0.05;
    materials.push(frameMaterial);
    group.add(frame);
  });

  return {
    group,
    materials,
    update: (elapsed, intensity) => {
      runners.forEach((runner) => {
        const progress = (elapsed * 0.055 + runner.userData.offset) % 1;
        runner.position.copy(runner.userData.curve.getPoint(progress));
        runner.material.opacity = intensity * (0.48 + Math.sin(progress * Math.PI) * 0.4);
      });
    },
  };
}

function makeAlpha() {
  const group = new THREE.Group();
  group.name = 'The Alpha Model — schematic 23-ticker signal field';
  group.position.set(2.15, -0.2, -19);
  group.rotation.y = -0.08;

  const count = 23;
  const geometry = new THREE.BoxGeometry(0.15, 1, 0.17);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    toneMapped: false,
  });
  const bodies = new THREE.InstancedMesh(geometry, material, count * 3);
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bodies.name = '23 tickers × 3 signal families';
  const dummy = new THREE.Object3D();
  const heights = [];

  for (let family = 0; family < 3; family += 1) {
    for (let i = 0; i < count; i += 1) {
      const index = family * count + i;
      const baseHeight = 0.28 + seeded(i, family + 3) * 1.45;
      heights[index] = baseHeight;
      dummy.position.set((i - 11) * 0.24, baseHeight * 0.5 - 0.58, family * -0.38);
      dummy.scale.set(1, baseHeight, 1);
      dummy.updateMatrix();
      bodies.setMatrixAt(index, dummy.matrix);
      const hot = (i + family * 7) % 13 === 0;
      const color = new THREE.Color(hot ? COLORS.glow : family === 1 ? COLORS.deep : COLORS.core);
      if (hot) color.multiplyScalar(1.12);
      bodies.setColorAt(index, color);
    }
  }

  bodies.instanceMatrix.needsUpdate = true;
  bodies.instanceColor.needsUpdate = true;
  group.add(bodies);

  const wickPoints = [];
  for (let i = 0; i < count; i += 1) {
    const height = heights[i];
    const x = (i - 11) * 0.24;
    wickPoints.push(new THREE.Vector3(x, height - 0.62, 0.015));
    wickPoints.push(new THREE.Vector3(x, height + 0.17, 0.015));
  }
  const wickMaterial = new THREE.LineBasicMaterial({
    color: COLORS.core,
    transparent: true,
    opacity: 0.66,
    blending: THREE.AdditiveBlending,
  });
  const wicks = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(wickPoints),
    wickMaterial,
  );
  group.add(wicks);

  const trendPoints = heights.slice(0, count).map((height, i) => (
    new THREE.Vector3((i - 11) * 0.24, height - 0.42, 0.14)
  ));
  const trendMaterial = new THREE.LineBasicMaterial({
    color: COLORS.glow,
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
  });
  const trend = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(trendPoints),
    trendMaterial,
  );
  trend.name = 'Combined alpha signal';
  group.add(trend);

  const baseMaterial = new THREE.LineBasicMaterial({
    color: COLORS.line,
    transparent: true,
    opacity: 0.7,
  });
  const base = new THREE.LineSegments(frameGeometry(5.65, 2.7), baseMaterial);
  base.position.set(0, 0.2, -0.82);
  group.add(base);

  return {
    group,
    materials: [material, wickMaterial, trendMaterial, baseMaterial],
    update: (elapsed) => {
      for (let family = 0; family < 3; family += 1) {
        for (let i = 0; i < count; i += 1) {
          const index = family * count + i;
          const idle = 1 + Math.sin(elapsed * 0.36 + i * 0.54 + family) * 0.035;
          const height = heights[index] * idle;
          dummy.position.set((i - 11) * 0.24, height * 0.5 - 0.58, family * -0.38);
          dummy.scale.set(1, height, 1);
          dummy.updateMatrix();
          bodies.setMatrixAt(index, dummy.matrix);
        }
      }
      bodies.instanceMatrix.needsUpdate = true;
    },
  };
}

function makeWaveform() {
  const group = new THREE.Group();
  group.name = 'The Waveform — Darija transcript signal';
  group.position.set(-2.5, 0, -29.2);
  group.rotation.y = 0.08;

  const count = 68;
  const geometry = new THREE.BoxGeometry(0.052, 1, 0.1);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: 0.74,
    toneMapped: false,
  });
  const bars = new THREE.InstancedMesh(geometry, material, count);
  bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i += 1) {
    bars.setColorAt(i, new THREE.Color(i % 17 === 0 ? COLORS.glow : i % 4 === 0 ? COLORS.core : COLORS.deep));
  }
  bars.instanceColor.needsUpdate = true;
  group.add(bars);

  const axisMaterial = new THREE.LineBasicMaterial({ color: COLORS.line, transparent: true, opacity: 0.8 });
  const axis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.7, 0, -0.08),
      new THREE.Vector3(3.7, 0, -0.08),
    ]),
    axisMaterial,
  );
  group.add(axis);

  return {
    group,
    materials: [material, axisMaterial],
    update: (elapsed, _intensity, scrollVelocity) => {
      const agitation = Math.min(0.42, Math.abs(scrollVelocity) * 0.0015);
      for (let i = 0; i < count; i += 1) {
        const envelope = 0.34 + Math.sin((i / (count - 1)) * Math.PI) * 0.88;
        const wave = Math.abs(
          Math.sin(i * 0.47 + elapsed * 0.7) * 0.52
          + Math.sin(i * 0.18 - elapsed * 0.37) * 0.26,
        );
        const height = 0.08 + envelope * wave * (1 + agitation);
        dummy.position.set((i - count / 2) * 0.108, 0, 0);
        dummy.scale.set(1, height, 1);
        dummy.updateMatrix();
        bars.setMatrixAt(i, dummy.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
    },
  };
}

function axialToWorld(q, r, size) {
  return {
    x: size * Math.sqrt(3) * (q + r / 2),
    z: size * 1.5 * r,
  };
}

function makeGrid() {
  const group = new THREE.Group();
  group.name = 'The Grid — microgrid energy flow';
  group.position.set(2.45, -1.15, -40.2);
  group.rotation.y = -0.18;

  const radius = 3;
  const cells = [];
  for (let q = -radius; q <= radius; q += 1) {
    const rMin = Math.max(-radius, -q - radius);
    const rMax = Math.min(radius, -q + radius);
    for (let r = rMin; r <= rMax; r += 1) {
      cells.push({ q, r, distance: Math.max(Math.abs(q), Math.abs(r), Math.abs(-q - r)) });
    }
  }

  const geometry = new THREE.CylinderGeometry(0.31, 0.31, 0.14, 6, 1, false);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: 0.74,
    toneMapped: false,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, cells.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const gridBaseColor = new THREE.Color(COLORS.deep);
  const gridHotColor = new THREE.Color(COLORS.glow).multiplyScalar(1.18);

  cells.forEach((cell, index) => {
    const point = axialToWorld(cell.q, cell.r, 0.39);
    dummy.position.set(point.x, 0, point.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    mesh.setColorAt(index, new THREE.Color(COLORS.deep));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  group.add(mesh);

  return {
    group,
    materials: [material],
    update: (elapsed, intensity) => {
      const pulse = (elapsed * 0.35) % 4.8;
      cells.forEach((cell, index) => {
        const point = axialToWorld(cell.q, cell.r, 0.39);
        const ring = Math.exp(-((cell.distance - pulse) ** 2) / 0.22);
        const height = 1 + ring * 1.4 * intensity;
        dummy.position.set(point.x, ring * 0.06, point.z);
        dummy.scale.set(1, height, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);

        color.copy(gridBaseColor).lerp(gridHotColor, ring * intensity);
        mesh.setColorAt(index, color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
  };
}

function makeLedger() {
  const group = new THREE.Group();
  group.name = 'The Ledger — e-commerce transaction stream';
  group.position.set(-2.35, 0, -51);

  const count = 24;
  const geometry = new THREE.BoxGeometry(1, 0.055, 0.1);
  const material = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    vertexColors: true,
    transparent: true,
    opacity: 0.66,
    toneMapped: false,
  });
  const bars = new THREE.InstancedMesh(geometry, material, count);
  bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const dummy = new THREE.Object3D();
  const widths = [];

  for (let i = 0; i < count; i += 1) {
    widths[i] = 0.5 + seeded(i, 9) * 2.7;
    bars.setColorAt(i, new THREE.Color(i % 11 === 0 ? COLORS.core : COLORS.deep));
  }
  bars.instanceColor.needsUpdate = true;
  group.add(bars);

  return {
    group,
    materials: [material],
    update: (elapsed) => {
      for (let i = 0; i < count; i += 1) {
        const drift = ((elapsed * (0.025 + (i % 3) * 0.008) + i / count) % 1) * 0.18;
        const width = widths[i] * (0.94 + Math.sin(elapsed * 0.3 + i) * 0.06);
        dummy.position.set((i % 2 ? -1 : 1) * drift, (i - count / 2) * 0.105, 0);
        dummy.scale.set(width, 1, 1);
        dummy.updateMatrix();
        bars.setMatrixAt(i, dummy.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
    },
  };
}

function makeConsole() {
  const group = new THREE.Group();
  group.name = 'The Console — scanning capability field';
  group.position.set(0, 0, -61);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.055 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float lines = step(0.93, fract(vUv.y * 54.0));
        float scan = smoothstep(0.12, 0.0, abs(vUv.y - fract(uTime * 0.035)));
        vec3 color = mix(vec3(0.227, 0.051, 0.063), vec3(0.541, 0.071, 0.125), scan);
        gl_FragColor = vec4(color, (lines * 0.25 + scan) * uOpacity);
      }
    `,
    toneMapped: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.6), material);
  group.add(plane);

  return {
    group,
    materials: [material],
    update: (elapsed) => { material.uniforms.uTime.value = elapsed; },
  };
}

function makeContact() {
  const group = new THREE.Group();
  group.name = 'The Core ember — signal endpoint';
  group.position.set(2.65, 0.25, -71.2);

  const material = new THREE.MeshBasicMaterial({
    color: COLORS.core,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const ember = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 2), material);
  group.add(ember);

  return {
    group,
    materials: [material],
    update: (elapsed, intensity) => {
      ember.scale.setScalar(1 + Math.sin(elapsed * 0.58) * 0.025);
      ember.rotation.y = elapsed * 0.012;
      material.opacity = 0.1 + intensity * 0.2;
    },
  };
}

export class SignalWorld {
  constructor(scene, { reducedMotion = false } = {}) {
    this.scene = scene;
    this.reducedMotion = reducedMotion;
    this.activeScene = 'hero';
    this.scrollVelocity = 0;
    this.entries = new Map();
    this.intensities = new Map();

    const factories = {
      threads: makeThreads,
      alpha: makeAlpha,
      waveform: makeWaveform,
      grid: makeGrid,
      ledger: makeLedger,
      console: makeConsole,
      contact: makeContact,
    };

    SCENE_ORDER.forEach((key) => {
      const entry = factories[key]();
      entry.materials.forEach((material) => {
        if (material.transparent && !material.uniforms?.uOpacity) {
          material.userData.signalBaseOpacity = material.opacity;
        }
      });
      this.entries.set(key, entry);
      this.intensities.set(key, key === this.activeScene ? 1 : 0.18);
      scene.add(entry.group);
    });
  }

  setActive(sceneName) {
    this.activeScene = sceneName;
  }

  setScrollVelocity(value) {
    this.scrollVelocity += (value - this.scrollVelocity) * 0.18;
  }

  update(_delta, elapsed) {
    this.entries.forEach((entry, key) => {
      const target = key === this.activeScene ? 1 : 0.16;
      const current = this.intensities.get(key) ?? 0.16;
      const intensity = current + (target - current) * 0.055;
      this.intensities.set(key, intensity);

      entry.materials.forEach((material) => {
        if (material.uniforms?.uOpacity) {
          material.uniforms.uOpacity.value = 0.055 * intensity;
        } else if (material.userData.signalBaseOpacity !== undefined) {
          material.opacity = material.userData.signalBaseOpacity * intensity;
        }
      });

      if (!this.reducedMotion) {
        entry.update(elapsed, intensity, this.scrollVelocity);
      }
    });
  }

  getGridIntensity() {
    return this.intensities.get('grid') ?? 0;
  }

  dispose() {
    const geometries = new Set();
    const materials = new Set();
    this.entries.forEach((entry) => {
      entry.group.traverse((object) => {
        if (object.geometry) geometries.add(object.geometry);
        if (Array.isArray(object.material)) object.material.forEach((item) => materials.add(item));
        else if (object.material) materials.add(object.material);
      });
      this.scene.remove(entry.group);
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }
}
