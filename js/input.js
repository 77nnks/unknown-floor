import { State } from './game.js';
import { LOOK_KEYS } from './view.js';

export function bindInput({ canvas, dialog, game, world, actions, viewChanged, setLookHint }) {
  let pointerLocked = false;
  let pointerFailed = typeof canvas.requestPointerLock !== 'function';
  const canPlay = () => game.canPause;

  function reportPointerLock() {
    setLookHint(pointerLocked ? 'マウスで視点操作' : pointerFailed ? 'キーボードで視点操作' : '画面クリックでマウス視点');
  }

  function failed() {
    pointerFailed = true;
    reportPointerLock();
  }

  function releasePointer() {
    if (document.pointerLockElement === canvas) document.exitPointerLock?.();
  }

  document.addEventListener('pointerlockchange', () => {
    const lost = pointerLocked && document.pointerLockElement !== canvas;
    pointerLocked = document.pointerLockElement === canvas;
    reportPointerLock();
    if (lost && canPlay()) actions.pause();
  });
  document.addEventListener('pointerlockerror', failed);

  canvas.addEventListener('pointermove', event => {
    if (pointerLocked || game.state !== State.OBSERVING) {
      canvas.style.cursor = '';
      return;
    }
    canvas.style.cursor = world.pickControl(event.clientX, event.clientY) ? 'pointer' : '';
  });

  canvas.addEventListener('click', event => {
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
    if (key === 'escape' && game.state === State.CATALOG) action = actions.title;
    if (key === 'escape' && canPlay()) action = actions.pause;
    if (key === 'f') action = actions.fullscreen;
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
