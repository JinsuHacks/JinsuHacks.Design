const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

let effectLayer = null;
let cursor = null;
let cursorFrame = 0;
let pointerX = 0;
let pointerY = 0;
let hasPointerPosition = false;
let listenersAttached = false;

function createEffectLayer() {
  effectLayer = document.createElement('div');
  effectLayer.className = 'water-cursor-layer';
  effectLayer.setAttribute('aria-hidden', 'true');

  cursor = document.createElement('span');
  cursor.className = 'water-cursor';
  cursor.innerHTML = '<span class="water-cursor__core"></span>';
  effectLayer.append(cursor);
  document.body.append(effectLayer);
}

function updateCursor() {
  cursorFrame = 0;
  if (!cursor || !hasPointerPosition) return;
  cursor.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0) translate(-50%, -50%)`;
}

function handlePointerMove(event) {
  pointerX = event.clientX;
  pointerY = event.clientY;
  hasPointerPosition = true;

  if (!cursorFrame) cursorFrame = requestAnimationFrame(updateCursor);

  const interactive = event.target instanceof Element
    && event.target.closest('a, button, input, select, textarea, [role="button"]');
  cursor?.classList.toggle('water-cursor--interactive', Boolean(interactive));
}

function createSplash(x, y) {
  if (!effectLayer || motionQuery.matches) return;

  const splash = document.createElement('span');
  splash.className = 'water-splash';
  splash.style.left = `${x}px`;
  splash.style.top = `${y}px`;
  splash.innerHTML = '<span class="water-splash__ring"></span><span class="water-splash__ring"></span>';

  for (let index = 0; index < 6; index += 1) {
    const droplet = document.createElement('span');
    droplet.className = 'water-splash__drop';
    droplet.style.setProperty('--drop-angle', `${index * 60}deg`);
    splash.append(droplet);
  }

  splash.addEventListener('animationend', () => splash.remove(), { once: true });
  effectLayer.append(splash);
}

function handlePointerDown(event) {
  if (event.button !== 0 || !pointerQuery.matches) return;
  createSplash(event.clientX, event.clientY);
}

function syncCursorMode() {
  const enabled = pointerQuery.matches && !motionQuery.matches;
  document.documentElement.classList.toggle('has-water-cursor', enabled);

  if (!enabled) {
    effectLayer?.remove();
    effectLayer = null;
    cursor = null;
    hasPointerPosition = false;
    return;
  }

  if (!effectLayer?.isConnected) createEffectLayer();
  if (hasPointerPosition) updateCursor();
}

export function initCursorEffects() {
  syncCursorMode();

  if (listenersAttached) return;
  listenersAttached = true;

  document.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('pointerdown', handlePointerDown, { passive: true });
  pointerQuery.addEventListener('change', syncCursorMode);
  motionQuery.addEventListener('change', syncCursorMode);
}
