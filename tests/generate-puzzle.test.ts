import { afterEach, beforeEach, expect, it, vi } from 'vitest';
// A repeatable random stream keeps generation coverage stable across CI runs.
beforeEach(() => {
  let state = 12345;
  vi.spyOn(Math, 'random').mockImplementation(() => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  });
});
afterEach(() => vi.restoreAllMocks());
import { cluesFor, generatePuzzle, rateLogicalPuzzle, solveExact } from '../src/sandwich';
import { gridFromValues } from '../src/vendor/engine/board';
import {DISPLAYED_TECHNIQUES} from '../src/techniques';
import {TECHS} from '../src/vendor/engine/ratings';

it.each(['sandwich', 'edge-difference', 'skyscraper', 'x-sums', 'sum-before-nine'] as const)(
  'optionally finishes grid digging before outside pairs (%s)', clueType => {
    const order: string[] = [];
    const {grid, clues} = generatePuzzle(true, 'rotational', 'pairs', (_, __, phase) => {
      if (phase === 'digits' || phase === 'clues') order.push(phase);
    }, clueType, true);
    expect(order).toContain('digits');
    expect(order).toContain('clues');
    expect(order.lastIndexOf('digits')).toBeLessThan(order.indexOf('clues'));
    const result = solveExact(grid, clues, 100000, clueType);
    expect(result.exhausted).toBe(false);
    expect(result.solutions).toHaveLength(1);
    for (let side = 0; side < clues.length / 9; side++) {
      for (let i = 0; i < 4; i++) {
        expect(clues[side * 9 + i] === null).toBe(clues[side * 9 + 8 - i] === null);
      }
    }
  }, 60000);

it.each(['sandwich', 'edge-difference', 'skyscraper', 'x-sums', 'sum-before-nine'] as const)('preserves a logical solve after every removal without restarting (%s)', clueType => {
  let starts = 0;
  let digits = 0;
  let outside = 0;
  const removalOrder: string[] = [];
  const result = generatePuzzle(true, 'rotational', 'single', (values, clues, phase) => {
    if (phase === 'start') starts++;
    if (phase !== 'digits' && phase !== 'clues') return;
    removalOrder.push(phase);
    if (phase === 'digits') digits++;
    else outside++;
    const grid = gridFromValues(values);
    expect(rateLogicalPuzzle(grid, clues, clueType)).not.toBeNull();
    const exact = solveExact(grid, clues, 100000, clueType);
    expect(exact.exhausted).toBe(false);
    expect(exact.solutions).toHaveLength(1);
  }, clueType);
  expect(starts).toBe(1);
  expect(digits).toBeGreaterThan(0);
  expect(outside).toBeGreaterThan(0);
  expect(removalOrder.indexOf('clues')).toBeLessThan(removalOrder.lastIndexOf('digits'));
  expect(result.rating).toEqual(rateLogicalPuzzle(result.grid, result.clues, clueType));
  expect(result.rating!.moves.every(move => move.score <= 200)).toBe(true);
  const allowedNames = [...DISPLAYED_TECHNIQUES.map(id => TECHS[id].name), 'Sandwich sum', 'Edge difference', 'Skyscraper', 'X-sums', 'Sum before nine', 'Phistomefel Ring'];
  for (const move of result.rating!.moves) expect(allowedNames).toContain(move.name);
}, 60000);

it('generates a unique logical edge difference puzzle with paired clue digging', () => {
  const {grid, clues, rating} = generatePuzzle(true, 'rotational', 'pairs', undefined, 'edge-difference');
  expect(grid.values).toContain(0);
  expect(rating).not.toBeNull();
  const result = solveExact(grid, clues, 100000, 'edge-difference');
  expect(result.exhausted).toBe(false);
  expect(result.solutions).toHaveLength(1);
  const all = cluesFor(result.solutions[0].values, 'edge-difference');
  expect(clues.some(clue => clue !== null)).toBe(true);
  clues.forEach((clue, i) => { if (clue !== null) expect(clue).toBe(all[i]); });
  for (let i = 0; i < 9; i++) {
    expect(clues[i] === null).toBe(clues[8 - i] === null);
    expect(clues[9 + i] === null).toBe(clues[17 - i] === null);
  }
}, 60000);

it('removes digits while retaining all clues and exactly one solution', () => {
  const { grid, clues } = generatePuzzle();
  expect(grid.values).toContain(0);
  expect(Array.from(grid.values, Boolean)).toEqual(Array.from(grid.values, Boolean).reverse());
  expect(clues).toHaveLength(18);
  expect(clues).not.toContain(null);
  const result = solveExact(grid, clues);
  expect(result.exhausted).toBe(false);
  expect(result.solutions).toHaveLength(1);
  expect(cluesFor(result.solutions[0].values)).toEqual(clues);
});

it('certifies and scores a generated puzzle without filling the returned grid', () => {
  const {grid, rating} = generatePuzzle(true);
  expect(grid.values).toContain(0);
  expect(Array.from(grid.values, Boolean)).toEqual(Array.from(grid.values, Boolean).reverse());
  expect(rating?.score).toBeGreaterThan(0);
  expect(rating?.techniques.length).toBeGreaterThan(0);
  expect(rating?.techniques.map(([name]) => name)).not.toContain('Brute Force');
}, 60000);

it('keeps at least one sandwich clue and preserves uniqueness when digging sums', () => {
  let digitUpdates = 0;
  const {grid, clues} = generatePuzzle(false, 'rotational', true, (_, __, phase) => {
    if (phase === 'digits') digitUpdates++;
  });
  expect(digitUpdates).toBeGreaterThan(0);
  expect(clues.filter(clue => clue !== null).length).toBeGreaterThan(0);
  const result = solveExact(grid, clues);
  expect(result.exhausted).toBe(false);
  expect(result.solutions).toHaveLength(1);
}, 60000);

it('removes outside clues in matching row and column pairs', () => {
  const {clues} = generatePuzzle(false, 'rotational', 'pairs');
  for (let index = 0; index < 9; index++) {
    expect(clues[index] === null).toBe(clues[8 - index] === null);
    expect(clues[9 + index] === null).toBe(clues[17 - index] === null);
  }
}, 60000);

it.each(['sandwich', 'edge-difference', 'skyscraper', 'x-sums', 'sum-before-nine'] as const)('digs %s clues in mirrored pairs within every side', clueType => {
  let previous: (number | null)[] = [];
  let removals = 0;
  const {grid, clues, rating} = generatePuzzle(true, 'rotational', 'pairs', (_, current, phase) => {
    if (phase === 'clues') {
      const removed = current.flatMap((clue, i) => clue === null && previous[i] !== null ? [i] : []);
      expect(removed).toHaveLength(2);
      expect(Math.floor(removed[0] / 9)).toBe(Math.floor(removed[1] / 9));
      expect(removed[0] % 9 + removed[1] % 9).toBe(8);
      removals++;
    }
    previous = [...current];
  }, clueType);
  expect(removals).toBeGreaterThan(0);
  expect(rating).not.toBeNull();
  expect(clues).toContain(null);
  for (let side = 0; side < clues.length / 9; side++) {
    expect(clues[side * 9 + 4]).not.toBeNull();
    for (let i = 0; i < 4; i++) {
      expect(clues[side * 9 + i] === null).toBe(clues[side * 9 + 8 - i] === null);
    }
  }
  const result = solveExact(grid, clues, 100000, clueType);
  expect(result.exhausted).toBe(false);
  expect(result.solutions).toHaveLength(1);
}, 60000);

it.each([false, true])('digs reflected pairs together and preserves uniqueness (grid first: %s)', gridFirst => {
  let previous: number[] = [];
  let removals = 0;
  const {grid, clues} = generatePuzzle(false, 'reflectional', 'none', (values, _, phase) => {
    if (phase === 'digits') {
      const removed = previous.flatMap((value, cell) => value && !values[cell] ? [cell] : []);
      expect(removed).toHaveLength(2);
      expect(removed[1]).toBe((removed[0] % 9) * 9 + Math.floor(removed[0] / 9));
      removals++;
    }
    previous = [...values];
  }, 'sandwich', gridFirst);
  expect(removals).toBeGreaterThan(0);
  for (let row = 0; row < 9; row++) {
    expect(grid.values[row * 10]).not.toBe(0);
    for (let col = 0; col < 9; col++) expect(Boolean(grid.values[row * 9 + col])).toBe(Boolean(grid.values[col * 9 + row]));
  }
  const exact = solveExact(grid, clues);
  expect(exact.exhausted).toBe(false);
  expect(exact.solutions).toHaveLength(1);
}, 60000);
