import {expect, it} from 'vitest';
import {applyMove, cluesFor, solveWithWalkthrough, type ClueType} from '../src/sandwich';
import {cloneGrid, gridFromValues, isSolved} from '../src/vendor/engine/board';

const solution = Array.from('534678912672195348198342567859761423426853791713924856961537284287419635345286179', Number);

it.each(['sandwich', 'edge-difference', 'skyscraper', 'x-sums', 'sum-before-nine'] as ClueType[])(
  'replays a unique imported puzzle from its original givens (%s)', clueType => {
    const values = solution.map((value, cell) => cell % 10 === 0 ? 0 : value);
    const puzzle = gridFromValues(values);
    const clues = cluesFor(solution, clueType);
    const result = solveWithWalkthrough(puzzle, clues, clueType);
    expect(result.exhausted).toBe(false);
    expect(result.solutions).toHaveLength(1);
    expect(result.walkthrough).not.toBeNull();
    expect(result.walkthrough!.moves.length).toBeGreaterThan(0);
    const replay = cloneGrid(puzzle);
    for (const move of result.walkthrough!.moves) applyMove(replay, move);
    expect(isSolved(replay)).toBe(true);
    expect(Array.from(replay.values)).toEqual(solution);
    expect(Array.from(puzzle.values)).toEqual(values);
    expect(result.walkthrough!.solution).toBeUndefined();
  });

it('does not show a walkthrough for ambiguous or inconclusive imports', () => {
  const puzzle = gridFromValues(new Array(81).fill(0));
  const clues = new Array(18).fill(null);
  const ambiguous = solveWithWalkthrough(puzzle, clues);
  expect(ambiguous.solutions).toHaveLength(2);
  expect(ambiguous.walkthrough).toBeNull();
  const limited = solveWithWalkthrough(puzzle, clues, 'sandwich', 0);
  expect(limited.exhausted).toBe(true);
  expect(limited.walkthrough).toBeNull();
});

it('handles a completed import without inventing logical steps', () => {
  const result = solveWithWalkthrough(gridFromValues(solution), cluesFor(solution));
  expect(result.walkthrough).toEqual({moves: [], solution: undefined});
});

it('rejects conflicting imported digits', () => {
  const values = [...solution];
  values[0] = values[1];
  expect(() => solveWithWalkthrough(gridFromValues(values), new Array(18).fill(null))).toThrow();
});

it('keeps logical deductions before an exact-search completion when logic stalls', () => {
  const puzzle = gridFromValues(Array.from('100007090030020008009600500005300900010080002600004000300000010040000007007000300', Number));
  const result = solveWithWalkthrough(puzzle, new Array(18).fill(null));
  expect(result.exhausted).toBe(false);
  expect(result.solutions).toHaveLength(1);
  expect(result.walkthrough).not.toBeNull();
  expect(result.walkthrough!.moves.length).toBeGreaterThan(0);
  expect(result.walkthrough!.solution).toEqual(result.solutions[0].values);
});
