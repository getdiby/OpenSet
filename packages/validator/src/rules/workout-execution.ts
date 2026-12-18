import { documentRules, fieldRules, isDate, isDateTime, isNumber, isObject, join, list, mediaRules, rule, schema, stringRule } from './shared.js';
import type { Report } from './shared.js';

/**
 * Validates a `workout_execution` document against workout-execution.schema.json. Reused rule: W003.
 */

const STATUSES = ['skipped', 'partial', 'completed'];
const COMPLETIONS = ['met', 'partial', 'missed', 'not_logged'];

function isIndex(value: unknown): boolean {
  return Number.isInteger(value) && (value as number) >= 0;
}

function dateTimeRule(r: Report, parent: Record<string, any>, field: string, path: string, required: boolean): void {
  if (parent[field] === undefined && !required) return;
  if (!isDateTime(parent[field])) {
    schema(r, join(path, field), `"${field}" must be a date and time with a UTC offset, as 2026-01-31T12:30:00Z`);
  }
}

/** A path of array indices into the prescribed workout. */
function refRules(r: Report, value: unknown, path: string, fields: string): void {
  fieldRules(r, value, path, fields);
  if (!isObject(value) || !fields.split(' ').every(field => isIndex(value[field]))) {
    schema(r, path, `"${path.split('.').pop()}" must have ${fields.split(' ').join(', ')}, each a whole number, 0 or above`);
  }
}

function workoutRefRules(r: Report, ref: unknown): void {
  if (!isObject(ref)) {
    schema(r, 'workout_ref', 'workout_execution must have a "workout_ref" object');
    return;
  }
  fieldRules(r, ref, 'workout_ref', 'workout_id date program_id phase_index workout_index');
  stringRule(r, ref.workout_id, 'workout_ref.workout_id');
  stringRule(r, ref.program_id, 'workout_ref.program_id');
  if (ref.date !== undefined && !isDate(ref.date)) schema(r, 'workout_ref.date', '"date" must be a date, as YYYY-MM-DD');
  for (const field of ['phase_index', 'workout_index']) {
    if (ref[field] !== undefined && !isIndex(ref[field])) schema(r, `workout_ref.${field}`, `"${field}" must be a whole number, 0 or above`);
  }
}

function setExecutionRules(r: Report, set: unknown, path: string, exerciseIds: Set<string> | null): void {
  if (!isObject(set)) {
    schema(r, path, 'Set execution must be an object');
    return;
  }
  fieldRules(r, set, path, 'set_ref status started_at completed_at dimensions rpe rest_actual exercise_id feedback media');
  refRules(r, set.set_ref, `${path}.set_ref`, 'block series exercise set');
  if (!STATUSES.includes(set.status)) schema(r, `${path}.status`, `Set "status" must be one of: ${STATUSES.join(', ')}`);
  dateTimeRule(r, set, 'started_at', path, true);
  dateTimeRule(r, set, 'completed_at', path, true);

  if (!isObject(set.dimensions)) schema(r, `${path}.dimensions`, 'Set execution must have a "dimensions" object');
  for (const [name, result] of Object.entries<any>(isObject(set.dimensions) ? set.dimensions : {})) {
    const resultPath = `${path}.dimensions.${name}`;
    fieldRules(r, result, resultPath, 'value unit completion');
    if (!isObject(result) || !isNumber(result.value) || !COMPLETIONS.includes(result.completion)) {
      schema(r, resultPath, `A dimension must have a number "value" and a "completion", one of: ${COMPLETIONS.join(', ')}`);
    }
    stringRule(r, result?.unit, `${resultPath}.unit`);
  }

  if (set.rpe !== undefined && (!isNumber(set.rpe) || set.rpe < 0 || set.rpe > 10)) schema(r, `${path}.rpe`, '"rpe" must be a number from 0 to 10');
  if (set.rest_actual !== undefined && (!isNumber(set.rest_actual) || set.rest_actual < 0)) {
    schema(r, `${path}.rest_actual`, '"rest_actual" must be a number of seconds, 0 or above');
  }
  stringRule(r, set.exercise_id, `${path}.exercise_id`);
  if (exerciseIds && typeof set.exercise_id === 'string' && !exerciseIds.has(set.exercise_id)) rule(r, 'W003', path, set.exercise_id);
  stringRule(r, set.feedback, `${path}.feedback`);
  mediaRules(r, set, path);
}

export function workoutExecutionRules(r: Report, doc: any, exerciseIds: Set<string> | null): void {
  documentRules(r, doc, 'execution_id workout_ref started_at completed_at set_executions summary feedback media exercise_feedback source x_extensions');
  if (typeof doc.execution_id !== 'string') schema(r, 'execution_id', 'workout_execution must have an "execution_id" string');
  workoutRefRules(r, doc.workout_ref);
  dateTimeRule(r, doc, 'started_at', '', true);
  dateTimeRule(r, doc, 'completed_at', '', true);

  if (doc.set_executions === undefined) schema(r, 'set_executions', 'workout_execution must have a "set_executions" array');
  for (const [i, set] of list(r, doc, 'set_executions', '').entries()) setExecutionRules(r, set, `set_executions[${i}]`, exerciseIds);

  if (doc.summary !== undefined && !isObject(doc.summary)) schema(r, 'summary', '"summary" must be an object');
  for (const field of ['sets_completed', 'sets_skipped']) {
    if (doc.summary?.[field] !== undefined && !isIndex(doc.summary[field])) schema(r, `summary.${field}`, `"${field}" must be a whole number, 0 or above`);
  }
  const volume = doc.summary?.total_volume_kg;
  if (volume !== undefined && (!isNumber(volume) || volume < 0)) schema(r, 'summary.total_volume_kg', '"total_volume_kg" must be a number, 0 or above');

  stringRule(r, doc.feedback, 'feedback');
  mediaRules(r, doc, '');
  for (const [i, item] of list(r, doc, 'exercise_feedback', '').entries()) {
    const path = `exercise_feedback[${i}]`;
    fieldRules(r, item, path, 'exercise_ref feedback media');
    refRules(r, item?.exercise_ref, `${path}.exercise_ref`, 'block series exercise');
    if (typeof item?.feedback !== 'string') schema(r, `${path}.feedback`, 'Exercise feedback must have a "feedback" string');
    mediaRules(r, item ?? {}, path);
  }

  if (doc.source !== undefined && !isObject(doc.source)) {
    schema(r, 'source', '"source" must be an object');
  } else if (doc.source !== undefined) {
    for (const field of ['provider', 'activity_id', 'device', 'mapping_summary']) stringRule(r, doc.source[field], `source.${field}`);
    dateTimeRule(r, doc.source, 'imported_at', 'source', false);
  }
}
