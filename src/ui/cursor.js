export function createCursor({ reducedMotion = false } = {}) {
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (!finePointer || reducedMotion) return { update() {}, destroy() {} };

  const dot = document.querySelector('.cursor-dot');
  const ring = document.querySelector('.cursor-ring');
  if (!dot || !ring) return { update() {}, destroy() {} };

  const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const trail = { ...pointer };
  let visible = false;

  const onMove = (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (!visible) {
      trail.x = pointer.x;
      trail.y = pointer.y;
      visible = true;
      document.documentElement.classList.add('cursor-enabled');
    }
  };
  const onOut = (event) => {
    if (!event.relatedTarget) document.documentElement.classList.remove('cursor-enabled');
  };
  const onOver = (event) => {
    document.documentElement.classList.toggle('cursor-hover', Boolean(event.target.closest('a, button')));
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('mouseout', onOut);
  document.addEventListener('pointerover', onOver, { passive: true });

  const magneticElements = [...document.querySelectorAll('.magnetic')];
  const magneticHandlers = magneticElements.map((element) => {
    const onMagneticMove = (event) => {
      const rect = element.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      element.style.transform = `translate3d(${x * 0.08}px, ${y * 0.08}px, 0)`;
    };
    const reset = () => { element.style.transform = ''; };
    element.addEventListener('pointermove', onMagneticMove, { passive: true });
    element.addEventListener('pointerleave', reset, { passive: true });
    return { element, onMagneticMove, reset };
  });

  return {
    update() {
      trail.x += (pointer.x - trail.x) * 0.16;
      trail.y += (pointer.y - trail.y) * 0.16;
      dot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
      ring.style.transform = `translate3d(${trail.x}px, ${trail.y}px, 0)`;
    },
    destroy() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('mouseout', onOut);
      document.removeEventListener('pointerover', onOver);
      magneticHandlers.forEach(({ element, onMagneticMove, reset }) => {
        element.removeEventListener('pointermove', onMagneticMove);
        element.removeEventListener('pointerleave', reset);
      });
      document.documentElement.classList.remove('cursor-enabled', 'cursor-hover');
    },
  };
}
