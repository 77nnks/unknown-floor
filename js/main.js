import { createAnomalyController } from './anomalies.js';
import { createAudio } from './audio.js';
import { createCatalog } from './catalog.js';
import { createEncounterPicker, DURATION, ElevatorGame, Mode, MODES, State } from './game.js';
import { bindInput } from './input.js';
import { createScene } from './scene.js';
import { createProfile, formatTime } from './storage.js';

const element = id => document.getElementById(id);
const canvas = element('view');
const dialog = element('details');
const screens = ['title', 'catalog', 'tutorial', 'play', 'pause', 'clear', 'webgl-error'];
const modeInputs = [...document.querySelectorAll('input[name="mode"]')];
const choices = [...document.querySelectorAll('.choice')];
const settingRanges = [...document.querySelectorAll('[data-range-setting]')];
const muteButton = document.querySelector('[data-action="mute"]');
const muteSetting = element('mute-setting');

function showScreen(name) {
  const screen = name === 'webgl-error' ? 'error' : name;
  const entering = document.body.dataset.screen !== screen;
  document.body.dataset.screen = screen;
  for (const id of screens) element(id).hidden = id !== name;
  element('header').hidden = name === 'webgl-error';
  element('title-footer').hidden = name !== 'title';
  element('pause-button').hidden = name !== 'tutorial' && name !== 'play';
  element('look-help').hidden = name !== 'tutorial' && name !== 'play';
  if (entering && name !== 'play') {
    const heading = element(name).querySelector('h1, h2');
    if (name === State.CATALOG && element('catalog-list').hidden) {
      element(name).querySelector('[data-catalog-view]').focus({ preventScroll: true });
    } else {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
}

function startGame(world) {
  const profile = createProfile();
  const audio = createAudio();
  const anomalies = createAnomalyController(world.stage);
  const picker = createEncounterPicker(anomalies.anomalies);
  let input;
  let dirty = true;
  let fault = false;
  let freshDiscovery = false;
  let contextLost = false;
  let frameQueued = false;
  let lastState = null;
  let previousTime = performance.now();
  let comparedPreview = null;

  function queueFrame() {
    if (frameQueued) return;
    frameQueued = true;
    requestAnimationFrame(frame);
  }

  function invalidate() {
    dirty = true;
    queueFrame();
  }

  function elapsedSinceLastFrame(time) {
    const delta = Math.max(0, (time - previousTime) / 1000);
    previousTime = Math.max(previousTime, time);
    return delta;
  }

  function accountForObservation() {
    if (game.state === State.OBSERVING) game.advance(elapsedSinceLastFrame(performance.now()));
  }

  function inspectView() {
    if (game.state === State.OBSERVING || game.state === State.CATALOG) anomalies.face(world.view);
  }

  function viewChanged() {
    if (!anomalies.animating) {
      accountForObservation();
      if (game.state === State.CATALOG) previousTime = performance.now();
    }
    inspectView();
    invalidate();
  }

  function playCue(effect, x) {
    const pan = Math.max(-0.9, Math.min(0.9, x * 0.44 + world.view.yaw * 0.8));
    audio[effect](pan);
  }

  function lookAt(direction, keepOtherAxis) {
    world.lookAt(direction, keepOtherAxis);
    viewChanged();
  }

  function zoomView(enabled, anchor) {
    world.zoom(enabled, anchor);
    viewChanged();
  }

  const catalog = createCatalog(element('catalog'), anomalies.anomalies, {
    onPreview(encounter, restart) {
      if (restart) comparedPreview = null;
      if (!encounter && !restart) comparedPreview = anomalies.capturePreview();
      if (encounter && comparedPreview?.encounter === encounter) {
        anomalies.restorePreview(comparedPreview);
        comparedPreview = null;
      } else anomalies.load(encounter);
      inspectView();
      previousTime = performance.now();
      invalidate();
    },
    onLook: lookAt,
    onZoom: zoomView,
    onExpand(expanded) {
      document.body.classList.toggle('catalog-expanded', expanded);
      world.expandCatalog(expanded);
      invalidate();
    },
  });

  function refreshSettings() {
    const settings = profile.data;
    const { muted, lookSensitivity } = settings;
    audio.setMix(settings);
    world.setLookSensitivity(lookSensitivity);
    muteButton.setAttribute('aria-pressed', String(muted));
    muteButton.title = muted ? '音声をオンにする' : '音声をミュート';
    muteButton.querySelector('[data-sound-label]').textContent = muted ? '消音中' : '音声';
    muteSetting.checked = muted;
    for (const field of settingRanges) {
      const percent = Math.round(settings[field.dataset.rangeSetting] * 100);
      field.value = percent;
      field.parentElement.querySelector('output').value = percent + '%';
    }
  }

  function refreshRecord() {
    const normal = profile.record(Mode.NORMAL);
    const hard = profile.record(Mode.HARD);
    element('best-time').textContent = formatTime(normal.bestSeconds);
    element('best-clears').textContent = normal.clears + ' 回';
    element('hard-best-time').textContent = formatTime(hard.bestSeconds);
    element('hard-best-clears').textContent = hard.clears + ' 回';
    const discovered = new Set(normal.discoveries);
    element('best-discoveries').textContent =
      anomalies.anomalies.filter(({ id }) => discovered.has(id)).length + ' 種類';
  }

  function showResult(mode, result) {
    element('clear-mode').textContent = '脱出成功 · ' + MODES[mode].name;
    element('clear-time').textContent = formatTime(result.seconds);
    element('clear-decisions').textContent = result.decisions + ' 回';
    element('clear-mistakes').textContent = result.mistakes + ' 回';
    element('clear-accuracy').textContent = result.accuracy + '%';
    element('clear-discoveries').textContent = result.discoveries + ' 種類';
    element('new-best').hidden = !profile.clear(mode, result.seconds);
  }

  function stateChanged(session) {
    const { state, direction, floor, mode, startFloor } = session;
    const moving = Object.hasOwn(DURATION, state);
    const resume = lastState === State.PAUSED;
    if (resume || state === State.PAUSED) previousTime = performance.now();
    if (state === State.OBSERVING) {
      fault = false;
      freshDiscovery = false;
    }
    const screen = moving || state === State.OBSERVING ? 'play' : state === State.PAUSED ? 'pause'
      : state === State.CLEARED ? 'clear' : state;
    if (!contextLost) showScreen(screen);
    world.layout(screen);
    if (state === State.TITLE) {
      for (const field of modeInputs) field.checked = field.value === mode;
      const summary = startFloor + '階から開始 · ' + (startFloor - 1) + '連続正解';
      element('mode-summary').textContent = mode === Mode.HARD ? summary + ' · 難しい異変が増加' : summary;
    }
    if (state === State.TUTORIAL) element('tutorial-floor').textContent = startFloor;
    if (state === State.PAUSED) element('pause-mode').textContent = '一時停止 · ' + MODES[mode].name;
    for (const button of choices) {
      button.disabled = state !== State.OBSERVING;
      button.classList.toggle('is-selected', moving && button.dataset.action === direction);
    }
    const status = element('movement-status');
    status.classList.toggle('fault', fault);
    const movement = ({
      [State.DOOR_CLOSING]: '扉が閉まります',
      [State.TRAVELING]: '移動中',
      [State.DOOR_OPENING]: '扉が開きます',
    })[state] ?? '';
    if (fault && moving) status.textContent = floor + '階に戻された';
    else if (freshDiscovery && state === State.TRAVELING) status.textContent = '異変を図鑑に記録';
    else status.textContent = movement;
    element('floor-readout').value = floor + '階';

    const active = session.canPause;
    audio.atmosphere(active, state === State.TRAVELING, direction, state === State.CLEARED);
    if (!active) input?.releasePointer();

    if ((!resume || state === State.CLEARED) && lastState !== state) {
      if (state === State.DOOR_CLOSING) {
        if (direction) audio.press();
        audio.door(false);
      }
      if (state === State.DOOR_OPENING) {
        audio.arrival();
        audio.door(true);
      }
      if (state === State.CLEARED) {
        showResult(mode, session.result);
        audio.escape();
      }
    }
    lastState = state;
    invalidate();
  }

  const game = new ElevatorGame(picker, (event, session) => {
    if (event.type === 'state') stateChanged(session);
    if (event.type === 'discovery') freshDiscovery = profile.discover(event.id);
    if (event.type === 'floor') {
      world.elevator.setDoor(0);
      world.zoom(false);
      anomalies.load(session.encounter);
      world.showExit(event.exit);
      fault = event.correct === false;
      if (fault) audio.fault();
      invalidate();
    }
  });

  function resetLayout() {
    world.elevator.setDoor(0);
    anomalies.load(null);
    comparedPreview = null;
    world.showExit(false);
    world.resetLook();
    world.zoom(false);
    fault = false;
    freshDiscovery = false;
  }

  function tutorial() {
    audio.start();
    resetLayout();
    game.startTutorial();
  }

  function openDetails(id) {
    if (dialog.open) return;
    for (const page of dialog.querySelectorAll('[data-dialog-page]')) page.hidden = page.id !== id;
    const heading = element(id).querySelector('h2');
    heading.id = id + '-heading';
    dialog.setAttribute('aria-labelledby', heading.id);
    if (id === 'record') refreshRecord();
    dialog.showModal();
  }

  function setMuted(muted) {
    profile.settings({ muted });
    refreshSettings();
  }

  function choose(direction) {
    accountForObservation();
    game.choose(direction);
  }

  function pause() {
    accountForObservation();
    game.pause();
  }

  const actions = {
    start: tutorial,
    restart: tutorial,
    catalog() {
      if (game.openCatalog()) catalog.open(profile.data.discoveries);
    },
    closeCatalog() {
      if (!catalog.dismissExpanded()) actions.title();
    },
    begin() {
      if (game.beginRun()) previousTime = performance.now();
    },
    up: () => choose('up'),
    down: () => choose('down'),
    title() {
      resetLayout();
      game.toTitle();
    },
    pause,
    resume() {
      audio.start();
      game.resume();
    },
    lookAt(direction) { lookAt(direction, true); },
    zoom(enabled, anchor) {
      if (game.state === State.CATALOG) catalog.zoom(enabled, anchor);
      else zoomView(enabled, anchor);
    },
    async fullscreen() {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen?.();
      } catch {
        // Fullscreen can be disabled by the embedding browser.
      }
    },
    mute: () => setMuted(!profile.data.muted),
    how: () => openDetails('how'),
    settings: () => openDetails('settings'),
    record: () => openDetails('record'),
  };

  input = bindInput({
    canvas, dialog, game, world, actions, viewChanged,
    setLookHint: message => { element('look-hint').textContent = message; },
  });
  for (const button of document.querySelectorAll('button[data-action]:not([data-action="reload"])')) {
    button.addEventListener('click', () => actions[button.dataset.action]());
  }
  for (const field of modeInputs) {
    field.addEventListener('change', () => {
      if (field.checked) game.selectMode(field.value);
    });
  }
  muteSetting.addEventListener('change', () => setMuted(muteSetting.checked));
  settingRanges.forEach(field => field.addEventListener('input', () => {
    profile.settings({ [field.dataset.rangeSetting]: Number(field.value) / 100 });
    refreshSettings();
  }));
  refreshSettings();

  function resize() {
    world.resize();
    invalidate();
  }
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', resize);
  document.addEventListener('visibilitychange', () => {
    if (game.state !== State.CATALOG || document.hidden) return;
    previousTime = performance.now();
    invalidate();
  });
  resize();

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    pause();
    showScreen('webgl-error');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    previousTime = performance.now();
    world.stage.fixtureShadow.shadow.needsUpdate = true;
    world.stage.paintedHall.invalidate();
    stateChanged(game);
  });

  function frame(time) {
    frameQueued = false;
    const delta = elapsedSinceLastFrame(time);
    const previousState = game.state;
    game.advance(delta);
    const canAnimate = !contextLost && !document.hidden && previousState === game.state
      && (game.state === State.OBSERVING || game.state === State.CATALOG);
    if (canAnimate && anomalies.advance(delta, game.state === State.OBSERVING ? playCue : null)) {
      dirty = true;
    }
    const moving = Object.hasOwn(DURATION, game.state);
    if (!contextLost && (dirty || moving)) {
      inspectView();
      world.render(game, game.effectiveState === State.TRAVELING, fault);
      audio.listen(game.doorOpen, world.view.yaw, world.stage.fixtures[0].light.intensity / 19);
      dirty = false;
    }
    const animating = (game.state === State.OBSERVING || game.state === State.CATALOG)
      && !document.hidden && anomalies.animating;
    if (!contextLost && (moving || animating)) queueFrame();
  }
}

element('loading').hidden = true;
document.querySelector('[data-action="reload"]').addEventListener('click', () => location.reload());
try {
  startGame(createScene(canvas));
} catch (error) {
  console.error(error);
  showScreen('webgl-error');
}
