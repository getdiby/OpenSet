// Canonical data embedded from spec vocabulary files.
// This avoids runtime file reads and makes the validator self-contained.

export const EXECUTION_MODES = new Set([
  'SEQUENTIAL', 'CIRCUIT', 'SUPERSET',
  'AMRAP', 'FOR_TIME', 'INTERVAL',
  'TABATA', 'EMOM', 'LADDER', 'CLUSTER',
]);

export const VALID_VALUE_TYPES = new Set(['fixed', 'range', 'min', 'amrap', 'max', 'any']);

export const DIMENSION_ALLOWED_TYPES: Record<string, string[]> = {
  reps: ['fixed', 'range', 'min', 'amrap'],
  sides: ['fixed'],
  rounds: ['fixed', 'amrap'],
  load: ['fixed', 'range', 'max'],
  duration: ['fixed', 'range', 'min'],
  duration_per_side: ['fixed', 'range'],
  rest_between_sides: ['fixed'],
  tempo: ['fixed'],
  distance: ['fixed', 'range', 'min', 'amrap'],
  height: ['fixed', 'range'],
  incline: ['fixed', 'range'],
  pace: ['fixed', 'range'],
  speed: ['fixed', 'range'],
  power: ['fixed', 'range'],
  heart_rate: ['fixed', 'range', 'max'],
  heart_rate_zone: ['fixed', 'range'],
  rpe: ['fixed', 'range', 'max'],
  rir: ['fixed', 'range', 'max'],
  velocity: ['fixed', 'range'],
  calories: ['fixed', 'min', 'amrap'],
  cadence: ['fixed', 'range'],
  resistance: ['fixed', 'range'],
};

export const KNOWN_DIMENSIONS = new Set(Object.keys(DIMENSION_ALLOWED_TYPES));

export const DIMENSION_CONFLICTS: [string, string][] = [
  ['pace', 'speed'],
  ['heart_rate', 'heart_rate_zone'],
];

// Dimensions that are always allowed on any set (not part of declared dimensions)
export const UNIVERSAL_SET_DIMENSIONS = new Set(['rest_after', 'note']);

// Universal set fields that still use ValueObject shapes.
export const UNIVERSAL_SET_DIMENSION_ALLOWED_TYPES: Record<string, string[]> = {
  rest_after: ['fixed', 'range'],
};

// Extension prefix patterns — aligned with JSON Schema patternProperties
export const EXTENSION_PREFIXES = [/^x_/, /^app_/, /^[a-z]+_[a-z]+_/];

export function isExtensionField(name: string): boolean {
  return EXTENSION_PREFIXES.some(re => re.test(name));
}

// Supported spec versions — the validator knows how to handle these
export const SUPPORTED_VERSIONS = new Set(['1.0', '1.1', '1.2', '1.3', '1.4']);
export const CURRENT_VERSION = '1.4';

// Check if a value looks like a valid ValueObject structure
export function isValueObjectShape(val: unknown): boolean {
  if (!val || typeof val !== 'object') return false;
  const obj = val as Record<string, unknown>;
  if (typeof obj.type !== 'string') return false;
  return VALID_VALUE_TYPES.has(obj.type);
}

// Non-dimension fields on a set object that are always valid
// x_cue: optional in-workout cues (array of { time_offset_s, message, distance_offset_m? }) — see spec extensions
export const SET_NON_DIMENSION_FIELDS = new Set(['dimensions', 'note', 'x_cue']);

// Nutrition vocabulary (1.3) — embedded from spec/v1/schema/nutrition.json
export const NUTRIENT_UNITS: Record<string, string> = {
  calories: 'kcal',
  protein: 'g',
  carbs: 'g',
  fat: 'g',
  saturated_fat: 'g',
  sugars: 'g',
  salt: 'g',
  fiber: 'g',
  water: 'ml',
};

export const ENERGY_KCAL_PER_G: Record<string, number> = { protein: 4, carbs: 4, fat: 9 };

/** E030, W019: the most that rounding three label values to whole grams can add. */
export const MACRO_ROUNDING_GRAMS = 1.5;

export const ALLERGEN_IDS = new Set([
  'gluten', 'crustaceans', 'eggs', 'fish', 'peanuts', 'soybeans', 'milk',
  'tree_nuts', 'celery', 'mustard', 'sesame', 'sulphites', 'lupin', 'molluscs',
]);

export const ALLERGEN_LEVELS = new Set(['contains', 'may_contain']);
export const FOOD_STATES = new Set(['raw', 'cooked', 'dry', 'prepared']);
export const FOOD_UNITS = new Set(['g', 'ml']);
export const MEAL_TYPES = new Set(['breakfast', 'lunch', 'dinner', 'snack']);

export const WEEKDAYS = new Set(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
