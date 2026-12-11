import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resizeRecipe } from '../src/index.js';

const { foods, vectors } = JSON.parse(
  readFileSync(new URL('../../../spec/v1/test-vectors/recipe-resize.json', import.meta.url), 'utf-8'),
);

describe('recipe resize — spec test vectors', () => {
  it.each(vectors.map((v: any) => [v.name, v]))('%s', (_name, vector: any) => {
    const { expected, ...input } = vector;
    const result = resizeRecipe({ ...input, foods });

    expect(result.amounts).toHaveLength(expected.amounts.length);
    result.amounts.forEach((amount, i) => expect(amount).toBeCloseTo(expected.amounts[i], 6));

    const gaps = Object.fromEntries(Object.entries(result.gaps).map(([k, v]) => [k, Math.round(v * 10) / 10]));
    expect(gaps).toEqual(expected.gaps);
  });
});
