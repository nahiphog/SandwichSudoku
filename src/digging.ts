export type CellDigMode = 'single' | 'rotational' | 'reflectional';

/** Paired modes retain cells whose symmetry partner is themselves. */
export function cellDigGroups(mode: CellDigMode): number[][] {
  const groups: number[][] = [];
  for (let cell = 0; cell < 81; cell++) {
    if (mode === 'single') groups.push([cell]);
    else {
      const partner = mode === 'rotational' ? 80 - cell : (cell % 9) * 9 + Math.floor(cell / 9);
      if (cell < partner) groups.push([cell, partner]);
    }
  }
  return groups;
}

/** One ticket per currently present given, independent of removal-group size. */
export function pickDigGiven(values: ArrayLike<number>, clues: readonly (number | null)[], outsideEnabled: boolean, random = Math.random) {
  const entries: {kind: 'digits' | 'clues'; index: number}[] = [];
  for (let index = 0; index < values.length; index++) {
    if (values[index] !== 0) entries.push({kind: 'digits', index});
  }
  if (outsideEnabled) clues.forEach((clue, index) => {
    if (clue !== null) entries.push({kind: 'clues', index});
  });
  return entries.length ? entries[Math.floor(random() * entries.length)] : null;
}
