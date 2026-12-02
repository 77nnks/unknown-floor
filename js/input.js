import { State } from './game.js';
import { LOOK_KEYS } from './view.js';

export function bindInput({ canvas, dialog, game, world, actions, viewChanged, setLookHint }) {
  let pointerLocked = false;
  let pointerFailed = typeof canvas.requestPointerLock !== 'function';
  let drag = null;
  let suppressClick = false;
  const canPlay = () => game.canPause;
  const canDrag = () => !pointerLocked && (canPlay() || game.state === State.CATALOG);
  const canZoom = () => game.state === State.OBSERVING || game.state === State.TUTORIAL || game.state === State.CATALOG;

  function reportPointerLock() {
    setLookHint(pointerLocked ? 'マウスで視点操作' : pointerFailed ? 'ドラッグで視点移動' : 'クリックまたはドラッグで視点移動');
  }

  function failed() {
    pointerFailed = true;
    reportPointerLock();
  }

  function releasePointer() {
    finishDrag();
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  }

  function finishDrag() {
    if (!drag) return;
    const { id } = drag;
    drag = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    canvas.style.cursor = '';
  }

  document.addEventListener('pointerlockchange', () => {
    const lost = pointerLocked && document.pointerLockElement !== canvas;
    pointerLocked = document.pointerLockElement === canvas;
    reportPointerLock();
    if (lost && canPlay()) actions.pause();
  });
  document.addEventListener('pointerlockerror', failed);

  canvas.addEventListener('pointerdown', event => {
    if (!canDrag() || event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    suppressClick = false;
    canvas.setPointerCapture(event.pointerId);
  });

  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, event => {
      if (event.pointerId === drag?.id) finishDrag();
    });
  }

  canvas.addEventListener('pointermove', event => {
    if (canDrag() && drag && event.pointerId === drag.id) {
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!suppressClick && Math.hypot(dx, dy) < 5) return;
      drag.x = event.clientX;
      drag.y = event.clientY;
      suppressClick = true;
      canvas.style.cursor = 'grabbing';
      world.look(dx, dy);
      viewChanged();
      return;
    }
    if (pointerLocked || game.state !== State.OBSERVING) {
      canvas.style.cursor = canDrag() ? 'grab' : '';
      return;
    }
    canvas.style.cursor = world.pickControl(event.clientX, event.clientY) ? 'pointer' : 'grab';
  });

  canvas.addEventListener('click', event => {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (!canPlay() || pointerLocked || event.button !== 0) return;
    if (game.state === State.OBSERVING) {
      const direction = world.pickControl(event.clientX, event.clientY);
      if (direction) {
        actions[direction]();
        return;
      }
    }
    if (!pointerFailed) {
      try {
        canvas.requestPointerLock()?.catch(failed);
      } catch {
        failed();
      }
    }
  });

  canvas.addEventListener('wheel', event => {
    if (!canZoom() || dialog.open || event.ctrlKey || event.metaKey || event.deltaY === 0) return;
    event.preventDefault();
    let anchor = null;
    if (event.deltaY < 0 && !pointerLocked) {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      anchor = { x: 2 * (event.clientX - left) / width - 1, y: 1 - 2 * (event.clientY - top) / height };
    }
    actions.zoom(event.deltaY < 0, anchor);
  }, { passive: false });

  document.addEventListener('mousemove', event => {
    if (!pointerLocked || !canPlay()) return;
    world.look(event.movementX, event.movementY);
    viewChanged();
  });

  window.addEventListener('keydown', event => {
    if (event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || dialog.open) return;
    const key = event.key.toLowerCase();
    let action;
    if (key === 'escape' && game.state === State.PAUSED) action = actions.resume;
    if (key === 'escape' && game.state === State.CATALOG) action = actions.closeCatalog;
    if (key === 'escape' && canPlay()) action = actions.pause;
    if (key === 'f') action = actions.fullscreen;
    if (key === 'z' && canZoom()) action = () => actions.zoom();
    if ((canPlay() || game.state === State.CATALOG) && Object.hasOwn(LOOK_KEYS, key)) {
      action = () => actions.lookAt(LOOK_KEYS[key]);
    }
    if (game.state === State.OBSERVING) {
      if (key === 'w' || key === 'arrowup') action = actions.up;
      if (key === 's' || key === 'arrowdown') action = actions.down;
    }
    if (key === 'enter' && !event.target.closest?.('button, input:not([type="radio"]), a, summary')) {
      if (game.state === State.TITLE) action = actions.start;
      if (game.state === State.TUTORIAL) action = actions.begin;
    }
    if (action) {
      event.preventDefault();
      action();
    }
  });

  window.addEventListener('blur', () => {
    if (canPlay()) actions.pause();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && canPlay()) actions.pause();
  });
  reportPointerLock();
  return { releasePointer };
}
