import assert from 'node:assert/strict';
import test from 'node:test';
import { createEncounterPicker, DURATION, ElevatorGame, Mode, State } from '../js/game.js';

const FIRST = { id: 'a01', category: 'subtle', difficulty: 1 };
const SECOND = { id: 'a02', category: 'paranormal', difficulty: 2 };
const THIRD = { id: 'a03', category: 'spatial', difficulty: 3 };
const closing = DURATION[State.DOOR_CLOSING];
const travel = DURATION[State.TRAVELING];
const opening = DURATION[State.DOOR_OPENING];
const fullMove = closing + travel + opening;

function session(encounters, listener) {
  let index = 0;
  const game = new ElevatorGame({
    reset() { index = 0; },
    next() { return encounters[index++] ?? null; },
  }, listener);
  game.startTutorial();
  return game;
}

function start(game) {
  game.beginRun();
  game.advance(fullMove);
  assert.equal(game.state, State.OBSERVING);
}

function judge(game, direction) {
  assert.equal(game.choose(direction), true);
  game.advance(fullMove);
}

test('the tutorial stays on the normal ninth floor and does not start the clock', () => {
  const game = session([FIRST]);
  assert.equal(game.floor, 9);
  assert.equal(game.encounter, null);
  assert.equal(game.choose('up'), false);
  game.advance(600);
  assert.equal(game.elapsed, 0);
  assert.equal(game.decisions, 0);
  start(game);
  assert.equal(game.encounter, FIRST);
  assert.equal(game.floor, 9);
  assert.equal(game.decisions, 0);
});

test('down is correct on a normal floor and up is correct on an anomaly floor', () => {
  const game = session([null, FIRST, SECOND]);
  start(game);
  judge(game, 'down');
  assert.equal(game.floor, 8);
  judge(game, 'up');
  assert.equal(game.floor, 7);
  assert.deepEqual([...game.discoveries], ['a01']);
  assert.equal(game.mistakes, 0);
});

test('a mistake sends the player back to nine and preserves decision statistics', () => {
  const game = session([null, FIRST, SECOND, null]);
  start(game);
  judge(game, 'down');
  judge(game, 'up');
  judge(game, 'down');
  assert.equal(game.floor, 9);
  assert.deepEqual(
    { ...game.result, seconds: 0 },
    { seconds: 0, decisions: 3, mistakes: 1, accuracy: 67, discoveries: 1 },
  );
  assert.equal(game.encounter, null);
});

test('the encounter is changed behind closed doors and inputs during movement are ignored', () => {
  const switched = [];
  const game = session([FIRST, SECOND], (event, current) => {
    if (event.type === 'floor') switched.push([current.doorOpen, current.encounter]);
  });
  start(game);
  assert.deepEqual(switched, [[0, FIRST]]);
  game.choose('up');
  assert.equal(game.choose('down'), false);
  game.advance(closing / 2);
  assert.equal(game.encounter, FIRST);
  assert.equal(game.doorOpen, 0.5);
  game.advance(closing / 2);
  assert.deepEqual(switched, [[0, FIRST], [0, SECOND]]);
  assert.equal(game.choose('up'), false);
  game.advance(travel + opening / 2);
  assert.equal(game.state, State.DOOR_OPENING);
  assert.equal(game.choose('up'), false);
  game.advance(opening / 2);
  assert.equal(game.choose('up'), true);
  assert.equal(game.decisions, 1);
});

test('the timer and the door preserve their progress while paused', () => {
  const game = session([null, FIRST]);
  start(game);
  game.choose('down');
  game.advance(0.2);
  assert.equal(game.pause(), true);
  const { doorOpen, elapsed } = game;
  game.advance(900);
  assert.equal(game.doorOpen, doorOpen);
  assert.equal(game.elapsed, elapsed);
  assert.equal(game.choose('up'), false);
  assert.equal(game.resume(), true);
  assert.equal(game.state, State.DOOR_CLOSING);
  game.advance(fullMove - 0.2);
  assert.equal(game.floor, 8);
  assert.equal(game.state, State.OBSERVING);
});

test('eight correct answers lead to floor one and stop the timer at arrival', () => {
  const game = session([null, FIRST, SECOND, null, FIRST, null, null, THIRD]);
  start(game);
  for (let count = 0; count < 7; count += 1) {
    game.advance(0.25);
    judge(game, game.encounter ? 'up' : 'down');
    assert.equal(game.state, State.OBSERVING);
  }
  game.advance(0.25);
  game.choose('up');
  game.advance(closing + travel);
  assert.equal(game.floor, 1);
  assert.equal(game.state, State.DOOR_OPENING);
  assert.ok(Math.abs(game.result.seconds - (8 * fullMove + closing + travel + 2)) < 1e-9);
  const arrival = game.result.seconds;
  game.advance(opening + 10);
  assert.equal(game.state, State.CLEARED);
  assert.equal(game.elapsed, arrival);
  assert.equal(game.result.accuracy, 100);
  assert.equal(game.result.decisions, 8);
  assert.equal(game.result.discoveries, 3);
  assert.equal(game.choose('down'), false);

  game.startTutorial();
  assert.equal(game.floor, 9);
  assert.equal(game.result.decisions, 0);
  assert.equal(game.result.discoveries, 0);
  assert.equal(game.elapsed, 0);
});

test('neither floor type appears four times in a row, even on extreme draws', () => {
  for (const value of [0, 0.99]) {
    const picker = createEncounterPicker([FIRST, SECOND, THIRD], () => value);
    const encounters = Array.from({ length: 30 }, () => picker.next(9));
    for (let index = 3; index < encounters.length; index += 1) {
      assert.ok(new Set(encounters.slice(index - 3, index + 1).map(Boolean)).size > 1);
    }
  }
});

test('the previous anomaly is excluded, including after a normal floor', () => {
  const draws = [0, 0, 0.9, 0, 0];
  const picker = createEncounterPicker([FIRST, SECOND, THIRD], () => draws.shift());
  assert.equal(picker.next(9), FIRST);
  assert.equal(picker.next(8), null);
  assert.equal(picker.next(7), SECOND);
});

test('the last twelve anomalies are set aside while other candidates remain', () => {
  for (const size of [6, 16]) {
    const pool = Array.from({ length: size }, (_, index) => ({ ...FIRST, id: String(index) }));
    const picker = createEncounterPicker(pool, () => 0);
    const next = () => picker.next(9);
    const sequence = Array.from({ length: 48 }, next).filter(Boolean);
    const history = Math.min(12, pool.length - 1);
    for (const [index, encounter] of sequence.entries()) {
      const previous = sequence.slice(Math.max(0, index - history), index);
      assert.ok(!previous.includes(encounter));
    }
    picker.reset();
    assert.equal(next(), pool[0]);
  }
});

test('hard mode restarts from thirteen and requires twelve correct choices', () => {
  const game = new ElevatorGame({
    reset() {},
    next(_floor, mode) {
      assert.equal(mode, Mode.HARD);
      return null;
    },
  });
  game.selectMode(Mode.HARD);
  game.startTutorial();
  assert.equal(game.encounter, null);
  assert.equal(game.floor, 13);
  start(game);
  judge(game, 'down');
  assert.equal(game.floor, 12);
  judge(game, 'up');
  assert.equal(game.floor, 13);

  for (let answer = 0; answer < 11; answer += 1) judge(game, 'down');
  assert.equal(game.floor, 2);
  assert.equal(game.state, State.OBSERVING);
  judge(game, 'down');
  assert.equal(game.state, State.CLEARED);
  assert.equal(game.floor, 1);
  assert.equal(game.result.decisions, 14);
  assert.equal(game.result.mistakes, 1);

  game.startTutorial();
  assert.equal(game.floor, 13);
  game.toTitle();
  game.selectMode(Mode.NORMAL);
  assert.equal(game.floor, 9);
});

test('hard-only encounters are excluded from normal mode', () => {
  const exclusive = { ...FIRST, id: 'exclusive', hardOnly: true, difficulty: 3 };
  const draws = [0, 0.95, 0, 0.95];
  const picker = createEncounterPicker([FIRST, exclusive], () => draws.shift());
  assert.equal(picker.next(9, Mode.NORMAL), FIRST);
  picker.reset();
  assert.equal(picker.next(13, Mode.HARD), exclusive);
});

test('hard mode weights difficult encounters more heavily from the first floor', () => {
  const difficult = { ...FIRST, id: 'difficult', difficulty: 3 };
  const draws = [0, 0.5, 0, 0.5];
  const picker = createEncounterPicker([FIRST, difficult], () => draws.shift());
  assert.equal(picker.next(9, Mode.NORMAL), FIRST);
  picker.reset();
  assert.equal(picker.next(13, Mode.HARD), difficult);
});

test('normal mode introduces view-based encounters, then uses the regular weights after the first one', () => {
  const regular = { ...FIRST, difficulty: 2 };
  const other = { ...regular, id: 'other' };
  const side = { ...regular, id: 'left', lookDirection: 'left' };
  const shadow = { ...regular, id: 'shadow', gaze() {} };
  const rolls = [0.1, 0.4, 0.1, 0.6, 0.1, 0.4, 0.1, 0.4];
  const picker = createEncounterPicker([regular, other, side, shadow], () => rolls.shift());
  assert.equal(picker.next(9, Mode.NORMAL), side);
  assert.equal(picker.next(8, Mode.NORMAL), other);
  picker.reset();
  assert.equal(picker.next(9, Mode.NORMAL), side);
  picker.reset();
  assert.equal(picker.next(13, Mode.HARD), other);
});

test('the catalog opens only from the title and does not affect a run', () => {
  const game = new ElevatorGame(createEncounterPicker([FIRST]));
  game.selectMode(Mode.HARD);
  assert.equal(game.openCatalog(), true);
  assert.equal(game.state, State.CATALOG);
  assert.equal(game.choose('up'), false);
  assert.equal(game.pause(), false);
  game.advance(30);
  assert.equal(game.elapsed, 0);
  game.toTitle();
  game.startTutorial();
  assert.equal(game.openCatalog(), false);
  assert.equal(game.floor, 13);
});
