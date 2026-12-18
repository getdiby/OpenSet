import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { validate } from '../src/index.js';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf-8'));

const changes: any[] = ['zzz', '', -1, 0, 1.5, 1e9, true, null, [], {}, undefined];

const places = (value: any, at: string[] = []): string[][] =>
  value && typeof value === 'object' ? [at, ...Object.keys(value).flatMap(key => places(value[key], [...at, key]))] : [at];

describe('the validator never accepts what the JSON Schema rejects', () => {
  it.each(['food-library', 'recipe', 'nutrition-plan', 'nutrition-execution', 'workout-execution'])('%s: one change at a time', name => {
    const base = read(`examples/${name}.json`);
    const ajv = new Ajv2020();
    addFormats(ajv);
    const check = ajv.compile(read(`spec/v1/schema/${name}.schema.json`));
    expect(check(base), JSON.stringify(check.errors)).toBe(true);
    expect(validate(base)).toEqual({ valid: true, errors: [], warnings: [] });

    const missed: string[] = [];
    const run = (at: string[], label: string, change: (parent: any, key: string) => void) => {
      const doc = structuredClone(base);
      change(at.slice(0, -1).reduce((o, key) => o[key], doc), at.at(-1)!);
      const copy = JSON.parse(JSON.stringify(doc));
      if (!check(copy) && validate(copy).valid) missed.push(`${at.join('.')} = ${label}`);
    };
    for (const at of places(base).slice(1)) {
      for (const value of changes) run(at, JSON.stringify(value) ?? 'removed', (parent, key) => { parent[key] = value; });
      run([...at, 'unknown_'], 'unknown field', (parent, key) => { if (parent && typeof parent === 'object' && !Array.isArray(parent)) parent[key] = 1; });
    }
    expect(missed).toEqual([]);
  });
});
