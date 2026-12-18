import type { ValidationMessage, ValidationResult, ExerciseLibrary, FoodLibrary } from '@diby/openset-types';
import { setStructureRules } from './rules/set-structure.js';
import { dimensionRules } from './rules/dimensions.js';
import { restPrecedenceRules } from './rules/rest-precedence.js';
import { exerciseLibraryRules } from './rules/exercise-library.js';
import { workoutLibraryRules } from './rules/workout-library.js';
import { exerciseLibraryDocumentRules } from './rules/exercise-library-document.js';
import { isNutritionDocument, nutritionRules } from './rules/nutrition.js';
import { versionRules } from './rules/version.js';
import { workoutExecutionRules } from './rules/workout-execution.js';

export type { ValidationMessage, ValidationResult };
export { resizeRecipe } from './resize.js';
export type { ResizeInput, ResizeResult } from './resize.js';

export interface ValidateOptions {
  /** Optional exercise library to validate exercise_id membership against. */
  library?: ExerciseLibrary;
  /** Optional food library to resolve the food_id values of a recipe or a nutrition execution against. */
  foodLibrary?: FoodLibrary;
}

function buildExerciseIdSet(library: ExerciseLibrary): Set<string> {
  return new Set(library.exercises.map(ex => ex.id));
}

/**
 * Validate an OpenSet document.
 *
 * Returns a ValidationResult with errors and warnings.
 * A document is valid if it has zero errors.
 */
export function validate(document: unknown, options?: ValidateOptions): ValidationResult {
  const errors: ValidationMessage[] = [];
  const warnings: ValidationMessage[] = [];

  if (!document || typeof document !== 'object') {
    errors.push({
      code: 'SCHEMA',
      level: 'error',
      path: '',
      message: 'Document must be a non-null object',
    });
    return { valid: false, errors, warnings };
  }

  const doc = document as any;

  // Version checking — run first, may short-circuit on major version mismatch
  const versionOk = versionRules(doc, errors, warnings);
  if (!versionOk) {
    return { valid: false, errors, warnings };
  }

  const newer = warnings.some(w => w.code === 'W010');

  // Build exercise ID set only when a library is provided.
  const exerciseIds = options?.library
    ? buildExerciseIdSet(options.library)
    : null;

  // Exercise library documents describe exercises, not prescriptions — no blocks, no phases.
  if (doc.type === 'exercise_library') {
    exerciseLibraryDocumentRules(doc, errors, warnings);
    return { valid: errors.length === 0, errors, warnings };
  }

  if (isNutritionDocument(doc)) {
    nutritionRules({ errors, warnings, newer }, doc, options?.foodLibrary ?? null);
    return { valid: errors.length === 0, errors, warnings };
  }

  if (doc.type === 'workout_execution') {
    workoutExecutionRules({ errors, warnings, newer }, doc, exerciseIds);
    return { valid: errors.length === 0, errors, warnings };
  }

  // Workout library documents have their own validation path
  if (doc.type === 'workout_library') {
    workoutLibraryRules(doc, errors, warnings, exerciseIds);
    return { valid: errors.length === 0, errors, warnings };
  }

  // Basic structural checks
  if (!doc.blocks && !doc.phases) {
    errors.push({
      code: 'SCHEMA',
      level: 'error',
      path: '',
      message: 'Document must have "blocks" (workout) or "phases" (program)',
    });
    return { valid: false, errors, warnings };
  }

  // Run all rule modules
  setStructureRules(doc, errors, warnings);
  dimensionRules(doc, errors, warnings);
  restPrecedenceRules(doc, errors, warnings);
  exerciseLibraryRules(doc, errors, warnings, exerciseIds);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Count structural elements in a document.
 */
export function countElements(doc: any): { blocks: number; series: number; exercises: number; sets: number } {
  let blocks = 0;
  let series = 0;
  let exercises = 0;
  let sets = 0;

  const allBlocks = doc.blocks ?? doc.phases?.flatMap((p: any) => p.workouts?.flatMap((s: any) => s.blocks ?? []) ?? []) ?? [];

  for (const block of allBlocks) {
    blocks++;
    for (const s of block.series ?? []) {
      series++;
      for (const e of s.exercises ?? []) {
        exercises++;
        sets += (e.sets ?? []).length;
      }
    }
  }

  return { blocks, series, exercises, sets };
}
