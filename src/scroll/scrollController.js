import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  { id: 'hero', scene: 'hero', position: [0, 0.08, 6.2], target: [-0.55, 0, 0], fov: 39 },
  { id: 'experience', scene: 'threads', position: [0.2, 0.2, -2.85], target: [1.15, 0, -8.2], fov: 42 },
  { id: 'work', scene: 'alpha', position: [-0.6, 0.82, -12.05], target: [2.15, -0.15, -19], fov: 40 },
  { id: 'darija', scene: 'waveform', position: [0.3, 0.25, -22], target: [-2.5, 0, -29.2], fov: 40 },
  { id: 'microgrid', scene: 'grid', position: [-0.5, 2.65, -32.5], target: [2.45, -1.05, -40.2], fov: 42 },
  { id: 'commerce', scene: 'ledger', position: [0.2, 0.25, -43.8], target: [-2.35, 0, -51], fov: 40 },
  { id: 'skills', scene: 'console', position: [0, 0.15, -54.5], target: [0, 0, -61], fov: 40 },
  { id: 'contact', scene: 'contact', position: [-0.2, 0.1, -64], target: [2.65, 0.25, -71.2], fov: 42 },
];

const smoothstep = (value) => value * value * (3 - 2 * value);

export function createScrollController({ cameraState, onVelocity, onSceneChange }) {
  const triggers = [];
  let activeScene = 'hero';

  const lenis = new Lenis({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 0.92,
    anchors: true,
    autoRaf: false,
  });

  lenis.on('scroll', ({ velocity }) => {
    onVelocity?.(velocity);
    ScrollTrigger.update();
  });

  const first = STAGES[0];
  cameraState.position.set(...first.position);
  cameraState.target.set(...first.target);
  cameraState.fov = first.fov;

  for (let i = 1; i < STAGES.length; i += 1) {
    const previous = STAGES[i - 1];
    const current = STAGES[i];
    const previousPosition = new THREE.Vector3(...previous.position);
    const currentPosition = new THREE.Vector3(...current.position);
    const previousTarget = new THREE.Vector3(...previous.target);
    const currentTarget = new THREE.Vector3(...current.target);

    const trigger = ScrollTrigger.create({
      trigger: `#${current.id}`,
      start: 'top bottom',
      end: 'top 28%',
      scrub: 0.85,
      invalidateOnRefresh: true,
      onUpdate: ({ progress }) => {
        const eased = smoothstep(progress);
        cameraState.position.lerpVectors(previousPosition, currentPosition, eased);
        cameraState.target.lerpVectors(previousTarget, currentTarget, eased);
        cameraState.fov = THREE.MathUtils.lerp(previous.fov, current.fov, eased);
        if (progress > 0.46 && activeScene !== current.scene) {
          activeScene = current.scene;
          onSceneChange?.(activeScene);
        } else if (progress <= 0.46 && activeScene !== previous.scene) {
          activeScene = previous.scene;
          onSceneChange?.(activeScene);
        }
      },
    });
    triggers.push(trigger);
  }

  document.querySelectorAll('[data-reveal]').forEach((element) => {
    if (element.closest('#hero')) return;
    const tween = gsap.fromTo(element, {
      y: 34,
      autoAlpha: 0.44,
    }, {
      y: 0,
      autoAlpha: 1,
      duration: 1,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: element,
        start: 'top 88%',
        end: 'top 62%',
        scrub: 0.65,
      },
    });
    triggers.push(tween.scrollTrigger);
  });

  ScrollTrigger.refresh();

  return {
    raf(time) {
      lenis.raf(time);
    },
    get activeScene() {
      return activeScene;
    },
    destroy() {
      lenis.destroy();
      triggers.forEach((trigger) => trigger?.kill());
    },
  };
}
