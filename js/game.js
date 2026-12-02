import { isViewAnomaly } from './view.js';

export const State = Object.freeze({
  TITLE: 'title',
  CATALOG: 'catalog',
  TUTORIAL: 'tutorial',
  OBSERVING: 'observing',
  DOOR_CLOSING: 'door-closing',
  TRAVELING: 'traveling',
  DOOR_OPENING: 'door-opening',
  PAUSED: 'paused',
  CLEARED: 'cleared',
});

export const DURATION = Object.freeze({
  [State.DOOR_CLOSING]: 0.6,
  [State.TRAVELING]: 1,
  [State.DOOR_OPENING]: 0.6,
});

export const Mode = Object.freeze({ NORMAL: 'normal', HARD: 'hard' });
export const MODES = Object.freeze({
  [Mode.NORMAL]: Object.freeze({ name: 'ノーマル', startFloor: 9 }),
  [Mode.HARD]: Object.freeze({ name: 'ハード', startFloor: 13 }),
});

const EXIT_FLOOR = 1;
const CATEGORY_WEIGHTS = { subtle: 0.7, paranormal: 0.2, spatial: 0.1 };
const HARD_DIFFICULTY_WEIGHTS = [0.35, 1.1, 3.25];
const RECENT_ANOMALY_LIMIT = 12;

export function createEncounterPicker(anomalies, random = Math.random) {
  const normalAnomalies = anomalies.filter(anomaly => !anomaly.hardOnly);
  let lastHadAnomaly = null;
  let streak = 0;
  const recentAnomalies = [];
  let pickedViewAnomaly = false;

  return {
    reset() {
      lastHadAnomaly = null;
      streak = 0;
      recentAnomalies.length = 0;
      pickedViewAnomaly = false;
    },
    next(floor, mode = Mode.NORMAL) {
      const pool = mode === Mode.HARD ? anomalies : normalAnomalies;
      if (!pool.length) return null;

      const hasAnomaly = streak === 3 ? !lastHadAnomaly : random() < 0.6;
      streak = hasAnomaly === lastHadAnomaly ? streak + 1 : 1;
      lastHadAnomaly = hasAnomaly;
      if (!hasAnomaly) return null;

      const recent = recentAnomalies.slice(0, Math.min(RECENT_ANOMALY_LIMIT, pool.length - 1));
      const candidates = pool.filter(({ id }) => !recent.includes(id));
      const counts = {};
      for (const { category } of candidates) {
        counts[category] = (counts[category] ?? 0) + 1;
      }

      const difficultyWeights = mode === Mode.HARD ? HARD_DIFFICULTY_WEIGHTS
        : floor >= 7 ? [2.8, 1, 0.32] : floor <= 4 ? [0.52, 1, 2.4] : [1, 1, 1];
      const introduceViewAnomaly = mode === Mode.NORMAL && !pickedViewAnomaly;
      const weights = candidates.map(anomaly => {
        const { category, difficulty } = anomaly;
        const viewWeight = introduceViewAnomaly && isViewAnomaly(anomaly) ? 2 : 1;
        return (CATEGORY_WEIGHTS[category] ?? 0.1) * difficultyWeights[difficulty - 1] * viewWeight / counts[category];
      });
      let draw = random() * weights.reduce((sum, weight) => sum + weight, 0);
      let encounter = candidates.at(-1);
      for (const [index, weight] of weights.entries()) {
        draw -= weight;
        if (draw < 0) {
          encounter = candidates[index];
          break;
        }
      }

      recentAnomalies.unshift(encounter.id);
      if (recentAnomalies.length > RECENT_ANOMALY_LIMIT) recentAnomalies.pop();
      pickedViewAnomaly ||= isViewAnomaly(encounter);
      return encounter;
    },
  };
}

export class ElevatorGame {
  constructor(picker, onEvent = () => {}) {
    this.picker = picker;
    this.onEvent = onEvent;
    this.mode = Mode.NORMAL;
    this.reset(State.TITLE);
  }

  reset(state) {
    this.picker.reset();
    this.floor = this.startFloor;
    this.encounter = null;
    this.direction = null;
    this.elapsed = 0;
    this.clockRunning = false;
    this.decisions = 0;
    this.mistakes = 0;
    this.discoveries = new Set();
    this.previousState = null;
    this.setState(state);
  }

  setState(state) {
    this.state = state;
    this.phaseElapsed = 0;
    this.onEvent({ type: 'state' }, this);
  }

  get effectiveState() {
    return this.state === State.PAUSED ? this.previousState : this.state;
  }

  get startFloor() {
    return MODES[this.mode].startFloor;
  }

  get canPause() {
    return this.state === State.TUTORIAL || this.state === State.OBSERVING || Object.hasOwn(DURATION, this.state);
  }

  get doorOpen() {
    const state = this.effectiveState;
    if (state === State.TRAVELING) return 0;
    if (state === State.DOOR_CLOSING) return 1 - this.phaseElapsed / DURATION[state];
    if (state === State.DOOR_OPENING) return this.phaseElapsed / DURATION[state];
    return 1;
  }

  get result() {
    return {
      seconds: this.elapsed,
      decisions: this.decisions,
      mistakes: this.mistakes,
      accuracy: this.decisions ? Math.round(100 * (this.decisions - this.mistakes) / this.decisions) : 0,
      discoveries: this.discoveries.size,
    };
  }

  startTutorial() {
    this.reset(State.TUTORIAL);
  }

  selectMode(mode) {
    if (this.state !== State.TITLE || !Object.hasOwn(MODES, mode) || this.mode === mode) return;
    this.mode = mode;
    this.reset(State.TITLE);
  }

  openCatalog() {
    if (this.state !== State.TITLE) return false;
    this.setState(State.CATALOG);
    return true;
  }

  beginRun() {
    if (this.state !== State.TUTORIAL) return false;
    this.clockRunning = true;
    this.setState(State.DOOR_CLOSING);
    return true;
  }

  choose(direction) {
    if (this.state !== State.OBSERVING || (direction !== 'up' && direction !== 'down')) return false;
    this.direction = direction;
    this.setState(State.DOOR_CLOSING);
    return true;
  }

  pause() {
    if (!this.canPause) return false;
    this.previousState = this.state;
    this.state = State.PAUSED;
    this.onEvent({ type: 'state' }, this);
    return true;
  }

  resume() {
    if (this.state !== State.PAUSED) return false;
    this.state = this.previousState;
    this.previousState = null;
    this.onEvent({ type: 'state' }, this);
    return true;
  }

  toTitle() {
    this.reset(State.TITLE);
  }

  advance(delta) {
    if (this.state === State.PAUSED || !Number.isFinite(delta) || delta <= 0) return;

    let remaining = delta;
    while (remaining > 0) {
      const duration = DURATION[this.state];
      if (!duration) {
        if (this.clockRunning) this.elapsed += remaining;
        return;
      }

      const step = Math.min(remaining, duration - this.phaseElapsed);
      if (this.clockRunning) this.elapsed += step;
      this.phaseElapsed += step;
      remaining -= step;
      if (this.phaseElapsed >= duration - 1e-9) this.completePhase();
    }
  }

  completePhase() {
    if (this.state === State.DOOR_CLOSING) {
      this.prepareNextFloor();
      this.setState(State.TRAVELING);
      return;
    }
    if (this.state === State.TRAVELING) {
      if (this.floor === EXIT_FLOOR) this.clockRunning = false;
      this.setState(State.DOOR_OPENING);
      return;
    }

    this.direction = null;
    this.setState(this.floor === EXIT_FLOOR ? State.CLEARED : State.OBSERVING);
  }

  prepareNextFloor() {
    let correct = null;
    if (this.direction) {
      correct = (this.direction === 'up') === Boolean(this.encounter);
      this.decisions += 1;
      if (correct) {
        this.floor -= 1;
        if (this.encounter) {
          this.discoveries.add(this.encounter.id);
          this.onEvent({ type: 'discovery', id: this.encounter.id }, this);
        }
      } else {
        this.floor = this.startFloor;
        this.mistakes += 1;
      }
    }

    this.encounter = this.floor === EXIT_FLOOR ? null : this.picker.next(this.floor, this.mode);
    this.onEvent({ type: 'floor', correct, exit: this.floor === EXIT_FLOOR }, this);
  }
}
