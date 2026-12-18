import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { validate } from '../src/index.js';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf-8'));

const at = '2026-12-14T17:00:00Z';

function set(extra: any = {}) {
  return {
    set_ref: { block: 0, series: 0, exercise: 0, set: 0 },
    status: 'completed',
    started_at: at,
    completed_at: at,
    dimensions: { reps: { value: 5, completion: 'met' } },
    ...extra,
  };
}

function execution(sets: any[] = [set()], extra: any = {}) {
  return {
    openset_version: '1.0',
    type: 'workout_execution',
    execution_id: 'session-1',
    workout_ref: {},
    started_at: at,
    completed_at: at,
    set_executions: sets,
    ...extra,
  };
}

describe('workout_execution', () => {
  it('is valid with no blocks and no phases', () => {
    expect(validate(execution())).toEqual({ valid: true, errors: [], warnings: [] });
    expect(validate(execution([])).valid).toBe(true);
  });

  it('names the path of what is wrong', () => {
    const paths = (doc: any) => validate(doc).errors.map(e => e.path);
    expect(paths(execution([set({ status: 'done' })]))).toEqual(['set_executions[0].status']);
    expect(paths(execution([set({ started_at: '17:00' })]))).toEqual(['set_executions[0].started_at']);
    expect(paths(execution([set({ set_ref: { block: 0 } })]))).toEqual(['set_executions[0].set_ref']);
    expect(paths(execution([set({ dimensions: { reps: { value: '5', completion: 'met' } } })]))).toEqual(['set_executions[0].dimensions.reps']);
    expect(paths(execution([set({ rpe: 11 })]))).toEqual(['set_executions[0].rpe']);
    expect(paths(execution([set({ weight: 100 })]))).toEqual(['set_executions[0].weight']);
    expect(paths(execution([], { workout_ref: { date: '2026-02-30' } }))).toEqual(['workout_ref.date']);
    expect(paths(execution([], { set_executions: undefined }))).toEqual(['set_executions']);
    expect(paths(execution([], { workout_ref: { program_id: 4, phase_index: -1, workout_index: 0.5 } })))
      .toEqual(['workout_ref.program_id', 'workout_ref.phase_index', 'workout_ref.workout_index']);
    const feedback = { exercise_ref: { block: 0, series: 0, exercise: 0 }, feedback: 'Slow', media: [{}] };
    expect(paths(execution([], { exercise_feedback: [feedback] }))).toEqual(['exercise_feedback[0].media[0]']);
  });

  it('takes other fields in summary and source, and extension fields at the top', () => {
    const extra = { summary: { total_reps: 5 }, source: { app_build: 7 }, x_extensions: ['x_app'], x_app: { a: 1 } };
    expect(validate(execution([], extra)).errors).toEqual([]);
  });

  it('W003: warns about an exercise_id that is not in the provided library', () => {
    const library = read('spec/v1/libraries/openset-default.json');
    const doc = execution([set({ exercise_id: 'bench_press' }), set({ exercise_id: 'my_own_lift' })]);
    expect(validate(doc, { library }).warnings).toMatchObject([{ code: 'W003', path: 'set_executions[1]' }]);
    expect(validate(doc).warnings).toEqual([]);
  });

  it('the example follows the workout it refers to', () => {
    const day = read('examples/workout-execution.json');
    const workout = read('examples/workout-library.json').workouts.find((w: any) => w.id === day.workout_ref.workout_id);
    for (const s of day.set_executions) {
      const exercise = workout.blocks[s.set_ref.block].series[s.set_ref.series].exercises[s.set_ref.exercise];
      expect(exercise.exercise_id).toBe(s.exercise_id);
      expect(exercise.sets[s.set_ref.set]).toBeDefined();
    }
  });
});
