import { createAnomalyController } from './anomalies.js';
import { createAudio } from './audio.js';
import { createEncounterPicker, DURATION, ElevatorGame, State } from './game.js';
import { bindInput } from './input.js';
import { createScene } from './scene.js';
import { createProfile, formatTime } from './storage.js';

const element = id => document.getElementById(id);
const canvas = element('view');
const dialog = element('details');
const screens = ['title', 'tutorial', 'play', 'pause', 'clear', 'webgl-error'];
const choices = [...document.querySelectorAll('.choice')];
const volumeInputs = [...document.querySelectorAll('[data-volume]')];
const volumeValues = [...document.querySelectorAll('[data-volume-value]')];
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
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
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
  let contextLost = false;
  let lastState = null;
  let previousTime = performance.now();
  const invalidate = () => { dirty = true; };

  function refreshSettings() {
    const { muted, volume } = profile.data;
    audio.setMix(profile.data);
    muteButton.setAttribute('aria-pressed', String(muted));
    muteButton.title = muted ? '音声をオンにする' : '音声をミュート';
    muteButton.querySelector('[data-sound-label]').textContent = muted ? '消音中' : '音声';
    muteSetting.checked = muted;
    const percent = Math.round(volume * 100);
    volumeInputs.forEach(field => { field.value = percent; });
    volumeValues.forEach(output => { output.value = percent + '%'; });
  }

  function refreshRecord() {
    const { bestSeconds, clears, discoveries } = profile.data;
    element('best-time').textContent = formatTime(bestSeconds);
    element('best-clears').textContent = clears + ' 回';
    element('best-discoveries').textContent = discoveries.length + ' 種類';
  }

  function showResult(result) {
    element('clear-time').textContent = formatTime(result.seconds);
    element('clear-decisions').textContent = result.decisions + ' 回';
    element('clear-mistakes').textContent = result.mistakes + ' 回';
    element('clear-accuracy').textContent = result.accuracy + '%';
    element('clear-discoveries').textContent = result.discoveries + ' 種類';
    element('new-best').hidden = !profile.clear(result.seconds);
  }

  function stateChanged(session) {
    const { state, direction, floor } = session;
    const moving = Object.hasOwn(DURATION, state);
    const resume = lastState === State.PAUSED;
    if (resume || state === State.PAUSED) previousTime = performance.now();
    if (state === State.OBSERVING) fault = false;
    const screen = moving || state === State.OBSERVING ? 'play' : state === State.PAUSED ? 'pause'
      : state === State.CLEARED ? 'clear' : state;
    if (!contextLost) showScreen(screen);
    world.titleLayout(state === State.TITLE);
    for (const button of choices) {
      button.disabled = state !== State.OBSERVING;
      button.classList.toggle('is-selected', moving && button.dataset.action === direction);
    }
    const status = element('movement-status');
    status.classList.toggle('fault', fault);
    status.textContent = fault && moving ? '9階に戻された' : ({
      [State.DOOR_CLOSING]: '扉が閉まります',
      [State.TRAVELING]: '移動中',
      [State.DOOR_OPENING]: '扉が開きます',
    })[state] ?? '';
    element('floor-readout').value = floor + '階';

    const active = moving || state === State.OBSERVING || state === State.TUTORIAL;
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
        showResult(session.result);
        audio.escape();
      }
    }
    lastState = state;
    invalidate();
  }

  const game = new ElevatorGame(picker, (event, session) => {
    if (event.type === 'state') stateChanged(session);
    if (event.type === 'discovery') profile.discover(event.id);
    if (event.type === 'floor') {
      world.elevator.setDoor(0);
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
    world.showExit(false);
    world.resetLook();
    fault = false;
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

  const actions = {
    start: tutorial,
    restart: tutorial,
    begin() {
      if (game.beginRun()) previousTime = performance.now();
    },
    up: () => game.choose('up'),
    down: () => game.choose('down'),
    title() {
      resetLayout();
      game.toTitle();
    },
    pause: () => game.pause(),
    resume() {
      audio.start();
      game.resume();
    },
    center() {
      world.resetLook();
      invalidate();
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
    canvas, dialog, game, world, actions, invalidate,
    setLookHint: message => { element('look-hint').textContent = message; },
  });
  for (const button of document.querySelectorAll('button[data-action]:not([data-action="reload"])')) {
    button.addEventListener('click', () => actions[button.dataset.action]());
  }
  muteSetting.addEventListener('change', () => setMuted(muteSetting.checked));
  volumeInputs.forEach(field => field.addEventListener('input', () => {
    profile.settings({ volume: Number(field.value) / 100 });
    refreshSettings();
  }));
  refreshSettings();

  function resize() {
    world.resize();
    invalidate();
  }
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', resize);
  resize();

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    game.pause();
    showScreen('webgl-error');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    stateChanged(game);
    invalidate();
  });

  function frame(time) {
    const delta = Math.max(0, (time - previousTime) / 1000);
    previousTime = time;
    const previousState = game.state;
    game.advance(delta);
    if (previousState === State.OBSERVING && game.state === State.OBSERVING && anomalies.advance(delta)) {
      invalidate();
    }
    if (!contextLost && (dirty || Object.hasOwn(DURATION, game.state))) {
      world.render(game, game.effectiveState === State.TRAVELING, fault);
      dirty = false;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

element('loading').hidden = true;
document.querySelector('[data-action="reload"]').addEventListener('click', () => location.reload());
try {
  startGame(createScene(canvas));
} catch (error) {
  console.error(error);
  showScreen('webgl-error');
}
