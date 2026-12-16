import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pickNextQuestion, buildPedagogicalHint, generateDistractors, explainMistake
} from '../src/game/mathEngine.ts';
import { getDefaultProgress, getFactMasteryLevel, loadProgress, recordFactAttempt } from '../src/game/storage.ts';

test('En las 100 operaciones hay una única respuesta y las filas suman el producto', () => {
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      for (const n of [3, 4]) {
        const choices = generateDistractors(a, b, n);
        assert.equal(choices.length, n);
        assert.equal(new Set(choices).size, n);
        assert.ok(choices.includes(a * b));
        assert.ok(choices.every(x => Number.isInteger(x) && x > 0));
      }
      const hint = buildPedagogicalHint(a, b);
      assert.equal(hint.groupsCount, a);
      assert.equal(hint.itemsPerGroup, b);
      assert.equal(hint.repeatedAddition.split(' + ').reduce((sum, x) => sum + Number(x), 0), a * b);
    }
  }
});

test('Se cubre la tabla sin repeticiones y sin cambiar de tabla', () => {
  for (const level of ['explorador', 'aventurero', 'maestro']) {
    const seen = [];
    for (let i = 0; i < 10; i++) {
      const { question } = pickNextQuestion([7], level, getDefaultProgress(), [], seen.at(-1), seen);
      assert.equal(question.a, 7);
      seen.push(question);
    }
    assert.equal(new Set(seen.map(q => q.b)).size, 10);
  }
  for (let i = 0; i < 100; i++) {
    const { question } = pickNextQuestion([3, 5], 'maestro', getDefaultProgress(), []);
    assert.ok([3,5].includes(question.a));
  }
});

test('Dos preguntas intermedias antes del repaso, incluso en una sola tabla', () => {
  let queue = [{ a: 2, b: 3, dueIn: 3 }];
  let last = queue[0];
  for (let i = 0; i < 3; i++) {
    const { question, nextReviewQueue } = pickNextQuestion([2], 'explorador', getDefaultProgress(), queue, last);
    assert.equal(question.isReview, i === 2);
    assert.equal(question.b === 3, i === 2);
    last = question;
    queue = nextReviewQueue;
  }
  assert.deepEqual(queue, []);
});

test('El repaso final conserva exactamente las operaciones elegidas', () => {
  let queue = [{a: 5,b: 8,dueIn: 0}, {a: 2,b: 3,dueIn: 0}];
  for (const item of queue) {
    const next = pickNextQuestion([5,2], 'maestro', getDefaultProgress(), queue);
    assert.equal(next.question.a, item.a);
    assert.equal(next.question.b, item.b);
    queue = next.nextReviewQueue;
  }
  assert.deepEqual(queue, []);
});

test('Los consejos distinguen la suma y una fila de más o de menos', () => {
  const fact = {a: 3, b: 5};
  assert.match(explainMistake(fact, 8), /sumado/);
  assert.match(explainMistake(fact, 10), /Falta una fila/);
  assert.match(explainMistake(fact, 20), /sobra una fila/);
});

test('Una pista permite avanzar y no aumenta la racha de dominio', () => {
  let progress = getDefaultProgress();
  for (let i = 0; i < 3; i++) {
    progress = recordFactAttempt(progress, 4, 6, true, 600, 0, true);
  }
  assert.equal(progress.facts['4x6'].streak, 0);
  assert.ok(getFactMasteryLevel(progress, 4, 6) < 3);
  for (let i = 1; i <= 3; i++) progress = recordFactAttempt(progress, 4, 6, true, 350, i);
  assert.equal(getFactMasteryLevel(progress, 4, 6), 3);
});

test('El guardado solo admite datos válidos y tolera almacenamiento desactivado', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    let raw = JSON.stringify({
      totalStars: -1, selectedTheme: {}, selectedAccessory: 'crown', voiceEnabled: 'yes',
      totalAttempts: 6, totalCorrect: 90, unexpected: 123,
      facts: { '3x4': {attempts: 3, correct: 7, streak: 90}, '1x2': null, '11x1': {attempts: 2} }
    });
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => raw } });
    const data = loadProgress();
    assert.equal(data.totalStars, 0);
    assert.equal(data.totalCorrect, 6);
    assert.equal(data.selectedTheme, 'bloques');
    assert.equal(data.selectedAccessory, 'none');
    assert.equal(data.voiceEnabled, false);
    assert.ok(!('unexpected' in data));
    assert.deepEqual(Object.keys(data.facts), ['3x4']);
    assert.equal(data.facts['3x4'].streak, 3);
    raw = '{';
    assert.deepEqual(loadProgress(), getDefaultProgress());
    Object.defineProperty(globalThis, 'localStorage', {get: () => { throw new Error('disabled'); }});
    assert.deepEqual(loadProgress(), getDefaultProgress());
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
