import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { SignalCore } from './scenes/Core.js';
import { createNavigation } from './ui/navigation.js';
import { createCursor } from './ui/cursor.js';

document.documentElement.classList.add('js');

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const mobileQuery = window.matchMedia('(max-width: 899px), (pointer: coarse)');
const reducedMotion = reducedMotionQuery.matches;
const ambientMode = mobileQuery.matches;
const lowPower = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
  || (navigator.deviceMemory && navigator.deviceMemory <= 4);

const navigation = createNavigation();
const cursor = createCursor({ reducedMotion });
const canvas = document.querySelector('#signal-canvas');

function hasWebGL() {
  try {
    const probe = document.createElement('canvas');
    const context = probe.getContext('webgl2', { powerPreference: 'high-performance' })
      || probe.getContext('webgl');
    const available = Boolean(context && window.WebGLRenderingContext);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return available;
  } catch {
    return false;
  }
}

if (!canvas || !hasWebGL()) {
  document.documentElement.classList.add('no-webgl');
  let cursorFrame = 0;
  const updateCursor = () => {
    cursor.update();
    cursorFrame = requestAnimationFrame(updateCursor);
  };
  if (!reducedMotion) updateCursor();
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(cursorFrame);
    cursor.destroy();
    navigation.destroy();
  }, { once: true });
} else {
  initializeSignalLayer().catch((error) => {
    console.warn('Signal layer unavailable; preserving the content-first fallback.', error);
    document.documentElement.classList.remove('webgl-ready');
    document.documentElement.classList.add('no-webgl');
  });
}

async function initializeSignalLayer() {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowPower && !ambientMode,
    alpha: true,
    powerPreference: ambientMode ? 'low-power' : 'high-performance',
  });
  renderer.setClearColor(0x050506, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050506, 7, 22);

  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 100);
  const cameraState = {
    position: new THREE.Vector3(0, 0.08, 6.2),
    target: new THREE.Vector3(-0.55, 0, 0),
    fov: 39,
  };

  const core = new SignalCore({ reducedMotion, ambient: ambientMode, lowPower });
  core.group.position.set(0.8, 0, 0);
  scene.add(core.group);

  let composer = null;
  let bloomPass = null;
  const useBloom = !ambientMode && !lowPower && !reducedMotion;

  if (useBloom) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.4, 0.85);
    composer.addPass(bloomPass);
  }

  let world = null;
  let scrollController = null;
  let scrollVelocity = 0;
  let activeScene = 'hero';

  if (!ambientMode && !reducedMotion) {
    const { createScrollController } = await import('./scroll/scrollController.js');
    scrollController = createScrollController({
      cameraState,
      onVelocity: (value) => { scrollVelocity = value; },
      onSceneChange: (sceneName) => {
        activeScene = sceneName;
        navigation.setActive(sceneName);
        world?.setActive(sceneName);
      },
    });

    const loadWorld = async () => {
      const { SignalWorld } = await import('./scenes/SignalWorld.js');
      world = new SignalWorld(scene);
      world.setActive(activeScene);
    };
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(loadWorld, { timeout: 900 });
    } else {
      window.setTimeout(loadWorld, 120);
    }
  }

  const timer = new THREE.Timer();
  timer.connect(document);
  let animationFrame = 0;
  let disposed = false;
  let documentVisible = !document.hidden;

  const resize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = reducedMotion || ambientMode
      ? 1
      : Math.min(window.devicePixelRatio, lowPower ? 1.15 : 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    composer?.setPixelRatio(pixelRatio);
    composer?.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  const applyCamera = (elapsed) => {
    camera.position.copy(cameraState.position);
    if (activeScene === 'hero' && !reducedMotion) {
      camera.position.x += Math.sin(elapsed * 0.12) * 0.075;
      camera.position.y += Math.cos(elapsed * 0.095) * 0.025;
    }
    camera.fov += (cameraState.fov - camera.fov) * 0.09;
    camera.updateProjectionMatrix();
    camera.lookAt(cameraState.target);
  };

  const render = () => {
    if (composer) composer.render();
    else renderer.render(scene, camera);
  };

  const tick = (time) => {
    if (disposed) return;
    animationFrame = requestAnimationFrame(tick);
    if (!documentVisible) return;

    scrollController?.raf(time);
    cursor.update();
    timer.update(time);
    const delta = Math.min(timer.getDelta(), 0.05);
    const elapsed = timer.getElapsed();
    core.update(delta, elapsed);
    world?.setScrollVelocity(scrollVelocity);
    world?.update(delta, elapsed);
    applyCamera(elapsed);

    if (bloomPass) {
      const velocityBloom = Math.min(0.12, Math.abs(scrollVelocity) * 0.0035);
      const gridBloom = Math.max(0, (world?.getGridIntensity() ?? 0) - 0.72) * 0.28;
      const targetStrength = 0.6 + velocityBloom + gridBloom;
      bloomPass.strength += (targetStrength - bloomPass.strength) * 0.06;
    }
    render();
  };

  const onVisibility = () => {
    documentVisible = !document.hidden;
    if (documentVisible) timer.reset();
  };

  const dispose = () => {
    disposed = true;
    cancelAnimationFrame(animationFrame);
    scrollController?.destroy();
    world?.dispose();
    core.dispose();
    composer?.dispose();
    renderer.dispose();
    timer.dispose();
    cursor.destroy();
    navigation.destroy();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibility);
  };

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', dispose, { once: true });

  resize();
  applyCamera(0);
  if (reducedMotion) {
    core.setIntensity(0.48);
    render();
  } else {
    animationFrame = requestAnimationFrame(tick);
  }
  document.documentElement.classList.add('webgl-ready');
}
