// OpenSet v1.0 — TypeScript Type Definitions

// === Value Types ===

export type ValueType = 'fixed' | 'range' | 'min' | 'amrap' | 'max' | 'any';

export type LoadUnit = 'kg' | 'lb' | '%1RM' | '%BW';
export type TimeUnit = 's' | 'min' | 'h';
export type DistanceUnit = 'm' | 'km' | 'mi' | 'ft' | 'yd';
export type HeightUnit = 'cm' | 'in';
export type InclineUnit = '%';
export type PaceUnit = 'min/km' | 'min/mi';
export type SpeedUnit = 'km/h' | 'mph';
export type PowerUnit = 'W' | '%FTP';
export type HeartRateUnit = 'bpm';
export type VelocityUnit = 'm/s';
export type CaloriesUnit = 'kcal';
export type CadenceUnit = 'rpm' | 'spm';
export type ResistanceUnit = 'level' | '%';
export type DurationUnit = 's' | 'min' | 'h' | 'day' | 'week';

export interface FixedValue {
  type: 'fixed';
  value: number;
  unit?: string;
}

export interface RangeValue {
  type: 'range';
  min: number;
  max: number;
  unit?: string;
}

export interface MinValue {
  type: 'min';
  value: number;
  unit?: string;
}

export interface AmrapValue {
  type: 'amrap';
}

export interface MaxValue {
  type: 'max';
}

export interface AnyValue {
  type: 'any';
}

export interface FixedNoUnitValue {
  type: 'fixed';
  value: number;
}

export interface RangeNoUnitValue {
  type: 'range';
  min: number;
  max: number;
}

export interface MinNoUnitValue {
  type: 'min';
  value: number;
}

export interface FixedWithUnitValue<U extends string> {
  type: 'fixed';
  value: number;
  unit: U;
}

export interface RangeWithUnitValue<U extends string> {
  type: 'range';
  min: number;
  max: number;
  unit: U;
}

export interface MinWithUnitValue<U extends string> {
  type: 'min';
  value: number;
  unit: U;
}

export type RepsValueObject = FixedNoUnitValue | RangeNoUnitValue | MinNoUnitValue | AmrapValue;
export type SidesValueObject = FixedNoUnitValue;
export type RoundsValueObject = FixedNoUnitValue | AmrapValue;
export type LoadValueObject = FixedWithUnitValue<LoadUnit> | RangeWithUnitValue<LoadUnit> | MaxValue;
export type DurationValueObject = FixedWithUnitValue<TimeUnit> | RangeWithUnitValue<TimeUnit> | MinWithUnitValue<TimeUnit>;
export type DurationPerSideValueObject = FixedWithUnitValue<TimeUnit> | RangeWithUnitValue<TimeUnit>;
export type RestBetweenSidesValueObject = FixedWithUnitValue<TimeUnit>;
export type RestAfterValueObject = FixedWithUnitValue<TimeUnit> | RangeWithUnitValue<TimeUnit>;
export type TempoValueObject = FixedNoUnitValue;
export type DistanceValueObject = FixedWithUnitValue<DistanceUnit> | RangeWithUnitValue<DistanceUnit> | MinWithUnitValue<DistanceUnit> | AmrapValue;
export type HeightValueObject = FixedWithUnitValue<HeightUnit> | RangeWithUnitValue<HeightUnit>;
export type InclineValueObject = FixedWithUnitValue<InclineUnit> | RangeWithUnitValue<InclineUnit>;
export type PaceValueObject = FixedWithUnitValue<PaceUnit> | RangeWithUnitValue<PaceUnit>;
export type SpeedValueObject = FixedWithUnitValue<SpeedUnit> | RangeWithUnitValue<SpeedUnit>;
export type PowerValueObject = FixedWithUnitValue<PowerUnit> | RangeWithUnitValue<PowerUnit>;
export type HeartRateValueObject = FixedWithUnitValue<HeartRateUnit> | RangeWithUnitValue<HeartRateUnit> | MaxValue;
export type HeartRateZoneValueObject = FixedNoUnitValue | RangeNoUnitValue;
export type RpeValueObject = FixedNoUnitValue | RangeNoUnitValue | MaxValue;
export type VelocityValueObject = FixedWithUnitValue<VelocityUnit> | RangeWithUnitValue<VelocityUnit>;
export type CaloriesValueObject = FixedWithUnitValue<CaloriesUnit> | MinWithUnitValue<CaloriesUnit> | AmrapValue;
export type CadenceValueObject = FixedWithUnitValue<CadenceUnit> | RangeWithUnitValue<CadenceUnit>;
export type ResistanceValueObject = FixedWithUnitValue<ResistanceUnit> | RangeWithUnitValue<ResistanceUnit>;

export type ValueObject =
  | FixedValue
  | RangeValue
  | MinValue
  | AmrapValue
  | MaxValue
  | AnyValue;

// === Execution Modes ===

export type ExecutionMode =
  | 'SEQUENTIAL'
  | 'CIRCUIT'
  | 'SUPERSET'
  | 'AMRAP'
  | 'FOR_TIME'
  | 'INTERVAL'
  | 'TABATA'
  | 'EMOM'
  | 'LADDER'
  | 'CLUSTER';

// === Dimensions ===

export type Dimension =
  | 'reps'
  | 'sides'
  | 'rounds'
  | 'load'
  | 'duration'
  | 'duration_per_side'
  | 'rest_between_sides'
  | 'tempo'
  | 'distance'
  | 'height'
  | 'incline'
  | 'pace'
  | 'speed'
  | 'power'
  | 'heart_rate'
  | 'heart_rate_zone'
  | 'rpe'
  | 'velocity'
  | 'calories'
  | 'cadence'
  | 'resistance';

// === Set ===

export interface Set {
  dimensions: Dimension[];
  reps?: RepsValueObject;
  sides?: SidesValueObject;
  rounds?: RoundsValueObject;
  load?: LoadValueObject;
  duration?: DurationValueObject;
  duration_per_side?: DurationPerSideValueObject;
  rest_between_sides?: RestBetweenSidesValueObject;
  rest_after?: RestAfterValueObject;
  tempo?: TempoValueObject;
  distance?: DistanceValueObject;
  height?: HeightValueObject;
  incline?: InclineValueObject;
  pace?: PaceValueObject;
  speed?: SpeedValueObject;
  power?: PowerValueObject;
  heart_rate?: HeartRateValueObject;
  heart_rate_zone?: HeartRateZoneValueObject;
  rpe?: RpeValueObject;
  velocity?: VelocityValueObject;
  calories?: CaloriesValueObject;
  cadence?: CadenceValueObject;
  resistance?: ResistanceValueObject;
  note?: string;
  /** Extension dimensions — any key with x_, app_, or reverse-DNS prefix */
  [key: `x_${string}`]: ValueObject | undefined;
  [key: `app_${string}`]: ValueObject | undefined;
  [key: string]: unknown;
}

// === Exercise ===

export interface Exercise {
  exercise_id?: string;
  name?: string;
  group?: string;
  note?: string;
  sets: Set[];
}

// === Series ===

export interface Series {
  id?: string;
  execution_mode: ExecutionMode;
  rounds?: ValueObject;
  rest_after?: ValueObject;
  note?: string;
  exercises: Exercise[];
}

// === Block ===

export interface Block {
  id?: string;
  name?: string;
  note?: string;
  series: Series[];
}

// === Document Metadata ===

export interface DocumentMetadata {
  version?: string;
  author?: string;
  provider?: string;
  license?: string;
  created_at?: string;
  updated_at?: string;
}

// === Workout ===

export interface Workout {
  openset_version?: string;
  type?: 'workout';
  id?: string;
  name?: string;
  date?: string;
  sports?: string[];
  note?: string;
  library?: LibraryRef;
  level?: 'beginner' | 'intermediate' | 'advanced' | 'elite';
  duration?: { value: number; unit: DurationUnit };
  /** Declared extension namespaces used in this document */
  x_extensions?: string[];
  /** Optional tags for filtering and discovery */
  tags?: string[];
  /** Document metadata (version, author, provider, license, timestamps) */
  metadata?: DocumentMetadata;
  /** Optional instructional or marketing videos and photos (same shape as exercise / workout-library) */
  media?: Media;
  blocks: Block[];
}

// === Phase ===

export interface Phase {
  id?: string;
  name: string;
  week_start?: number;
  week_end?: number;
  goal?: string;
  workouts: Workout[];
}

// === Program ===

export interface Program {
  openset_version: string;
  type: 'program';
  id?: string;
  name: string;
  description?: string;
  sports?: string[];
  duration?: { value: number; unit: DurationUnit };
  /** Declared extension namespaces used in this document */
  x_extensions?: string[];
  phases: Phase[];
  /** Document metadata (version, author, provider, license, timestamps) */
  metadata?: DocumentMetadata;
  /** Optional instructional or marketing videos and photos (same shape as exercise / workout-library) */
  media?: Media;
}

// === Library Reference ===

export interface LibraryRef {
  id: string;
  version?: string;
}

// === OpenSet Document (union of standalone workout or program) ===

export type OpenSetDocument = Workout | Program;

// === Workout execution (optional layer: what was done) ===

export interface SetRef {
  block: number;
  series: number;
  exercise: number;
  set: number;
}

export type DimensionCompletion = 'met' | 'partial' | 'missed' | 'not_logged';

export interface DimensionResult {
  value: number;
  unit?: string;
  completion: DimensionCompletion;
}

export type SetExecutionStatus = 'skipped' | 'partial' | 'completed';

export interface MediaItem {
  url: string;
  type?: 'photo' | 'video';
  label?: string;
}

export interface SetExecution {
  set_ref: SetRef;
  status: SetExecutionStatus;
  started_at: string;
  completed_at: string;
  dimensions: Record<string, DimensionResult>;
  rest_actual?: number;
  /** Optional: client's felt RPE for this set (0–10). Can be logged even when RPE was not prescribed ("real feel"). When prescribed, may use this and/or dimensions.rpe with completion. */
  rpe?: number;
  /** Same as prescribed exercise's exercise_id. Strongly recommended when exercise is from a library (enables trends by exercise); omit only for custom exercises. */
  exercise_id?: string;
  /** Per-set feedback (e.g. how that set felt, form notes, coach comments). */
  feedback?: string;
  /** Photos or videos from this set (e.g. form check on first or last set of exercise). */
  media?: MediaItem[];
}

export interface WorkoutRef {
  workout_id?: string;
  date?: string;
  program_id?: string;
  phase_index?: number;
  workout_index?: number;
}

export interface ExerciseRef {
  block: number;
  series: number;
  exercise: number;
}

export interface ExerciseFeedback {
  exercise_ref: ExerciseRef;
  feedback: string;
  media?: MediaItem[];
}

export interface WorkoutExecutionSummary {
  sets_completed?: number;
  sets_skipped?: number;
  total_volume_kg?: number;
  [key: string]: unknown;
}

/** Provenance for execution data (e.g. FIT import, manual). Use for deduplication and linking back to the original activity. */
export interface WorkoutExecutionSource {
  provider?: string;
  activity_id?: string;
  imported_at?: string;
  device?: string;
  mapping_summary?: string;
  [key: string]: unknown;
}

export interface WorkoutExecution {
  openset_version: string;
  type: 'workout_execution';
  execution_id: string;
  workout_ref: WorkoutRef;
  started_at: string;
  completed_at: string;
  set_executions: SetExecution[];
  summary?: WorkoutExecutionSummary;
  /** Overall workout feedback (e.g. how the session felt, notes from the athlete or coach). */
  feedback?: string;
  /** Photos or videos for the entire session. */
  media?: MediaItem[];
  /** Feedback per exercise (and optional media); how each exercise felt overall. */
  exercise_feedback?: ExerciseFeedback[];
  /** Where this execution came from (e.g. FIT import, manual). For deduplication and audit. */
  source?: WorkoutExecutionSource;
  x_extensions?: string[];
}

// === Exercise Library Types ===

export type BodyPart = 'upper_body' | 'lower_body' | 'core' | 'full_body' | 'cardio';

export type ExerciseCategory =
  | 'push'
  | 'pull'
  | 'hinge'
  | 'squat'
  | 'carry'
  | 'rotation'
  | 'gait';

export type Mechanic = 'compound' | 'isolation';

export type Laterality = 'bilateral' | 'unilateral' | 'alternating';

export type ExerciseLevel = 'beginner' | 'intermediate' | 'advanced' | 'elite';

export interface MediaVideo {
  url: string;
  label: string;
  language?: string;
}

export interface MediaPhoto {
  url: string;
  label: string;
}

/** A looping figure animation demonstrating the movement (1.2). */
export interface MediaAnimation {
  url: string;
  label: string;
  /** Container of the loop, e.g. apng, webp, gif, webm. */
  format?: string;
  fps?: number;
  loop?: boolean;
}

export interface Media {
  videos?: MediaVideo[];
  photos?: MediaPhoto[];
  animations?: MediaAnimation[];
}

/**
 * Free text, plain or keyed by locale code (1.2). Both forms stay valid, so a 1.0
 * or 1.1 document needs no change; read one with `resolveText`.
 */
export type LocalizedText = string | Record<string, string>;

/** A list of strings, plain or keyed by locale code (1.2). Read one with `resolveTextList`. */
export type LocalizedTextList = string[] | Record<string, string[]>;

/**
 * The text for a locale: the exact match, then the language before the region
 * (`pt-BR` falls back to `pt`), then `en`, then whatever the map lists first.
 */
export function resolveText(value: LocalizedText | undefined, locale = 'en'): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'string') return value;
  return pickLocale(value, locale);
}

export function resolveTextList(value: LocalizedTextList | undefined, locale = 'en'): string[] | undefined {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return value;
  return pickLocale(value, locale);
}

function pickLocale<T>(map: Record<string, T>, locale: string): T | undefined {
  if (map[locale] !== undefined) return map[locale];
  const base = locale.split('-')[0];
  if (base && map[base] !== undefined) return map[base];
  if (map.en !== undefined) return map.en;
  const first = Object.keys(map)[0];
  return first === undefined ? undefined : map[first];
}

export interface ExerciseDefinition {
  id: string;
  name: LocalizedText;
  aliases?: LocalizedTextList;
  description?: LocalizedText;
  body_part?: BodyPart;
  category?: ExerciseCategory;
  mechanic?: Mechanic;
  laterality?: Laterality;
  level?: ExerciseLevel;
  equipment?: string[];
  target_muscles?: string[];
  synergist_muscles?: string[];
  progressions?: string[];
  regressions?: string[];
  variations?: string[];
  sport_relevance?: string[];
  common_dimensions: Dimension[][];
  media?: Media;
  note?: string;
}

export interface ExerciseLibrary {
  openset_version: string;
  type: 'exercise_library';
  id: string;
  name: LocalizedText;
  version: string;
  provider: string;
  license: string;
  exercises: ExerciseDefinition[];
}

// === Workout Library Types ===

export interface WorkoutDefinition {
  id: string;
  name: LocalizedText;
  description?: LocalizedText;
  tags?: string[];
  level?: 'beginner' | 'intermediate' | 'advanced' | 'elite';
  duration?: { value: number; unit: DurationUnit };
  sports?: string[];
  note?: string;
  library?: LibraryRef;
  media?: Media;
  blocks: Block[];
}

export interface WorkoutLibrary {
  openset_version: string;
  type: 'workout_library';
  id: string;
  name: string;
  version: string;
  provider: string;
  license: string;
  workouts: WorkoutDefinition[];
}

// === Nutrition (1.3) ===

export type NutrientName =
  | 'calories'
  | 'protein'
  | 'carbs'
  | 'fat'
  | 'saturated_fat'
  | 'sugars'
  | 'salt'
  | 'fiber'
  | 'water';

export type AllergenId =
  | 'gluten'
  | 'crustaceans'
  | 'eggs'
  | 'fish'
  | 'peanuts'
  | 'soybeans'
  | 'milk'
  | 'tree_nuts'
  | 'celery'
  | 'mustard'
  | 'sesame'
  | 'sulphites'
  | 'lupin'
  | 'molluscs';

export type AllergenLevel = 'contains' | 'may_contain';
export type Nutrients = Partial<Record<NutrientName, number>>;
export type FoodUnit = 'g' | 'ml';
export type FoodState = 'raw' | 'cooked' | 'dry' | 'prepared';
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface FoodAllergen {
  id: AllergenId;
  level: AllergenLevel;
}

/** A named amount of a food: exactly one of `grams` or `ml`, the unit of the food's `per`. */
export type FoodPortion = { name: LocalizedText } & ({ grams: number; ml?: never } | { ml: number; grams?: never });

export interface FoodSource {
  /** The food table or label the values were read from. */
  provider: string;
  /** The provider's own id of the food. */
  id?: string;
}

export interface Food {
  id: string;
  name: LocalizedText;
  /** Present on a branded food. */
  brand?: string;
  general_food_id?: string;
  /** Barcode number: 8, 12, 13 or 14 digits with a valid GS1 check digit. */
  gtin?: string;
  state?: FoodState;
  /** Always 100 g or 100 ml. */
  per: FixedWithUnitValue<FoodUnit>;
  /** Per 100 g or 100 ml. A missing key means unknown; 0 means zero. */
  nutrients: Nutrients;
  /** Where the nutrient values come from. */
  source?: FoodSource;
  portions?: FoodPortion[];
  /** No key means not checked. An empty list means checked, none. */
  allergens?: FoodAllergen[];
  tags?: string[];
}

export interface FoodLibrary {
  openset_version: string;
  type: 'food_library';
  id: string;
  name: LocalizedText;
  version: string;
  provider: string;
  license: string;
  foods: Food[];
}

export interface Ingredient {
  food_id: string;
  /** Edible amount in the state of the food, for the whole recipe. */
  amount: FixedWithUnitValue<FoodUnit>;
  /** The nutrient whose meal target resizes this ingredient. */
  scales_with?: NutrientName;
  /** Bounds of the resized amount of one serving. */
  limits?: RangeWithUnitValue<FoodUnit>;
  /** The resized amount is rounded to a multiple of this. Default 10. */
  step?: number;
}

export interface Recipe {
  openset_version: string;
  type: 'recipe';
  id: string;
  name: LocalizedText;
  /** The food library the `food_id` values resolve in. */
  library?: LibraryRef;
  servings: number;
  ingredients: Ingredient[];
  steps?: LocalizedText[];
  tags?: string[];
  x_extensions?: string[];
}

export type NutritionGoal = FixedWithUnitValue<string> | RangeWithUnitValue<string> | MinWithUnitValue<string>;

export interface NutritionTarget {
  /** A nutrient name, or a custom id. A custom target needs `name`. */
  id: NutrientName | (string & {});
  name?: LocalizedText;
  goal: NutritionGoal;
  /** The base of a g/kg goal. */
  per?: 'body_weight';
  /** Default true. */
  enabled?: boolean;
}

export interface MealOption {
  recipe_id: string;
}

export interface Meal {
  /** Unique within the day type. */
  id?: string;
  name: LocalizedText;
  /** The part of every day target this meal carries, above 0 and at most 1. */
  share: number;
  options?: MealOption[];
}

export interface DayType {
  id: string;
  name: LocalizedText;
  /** Each one replaces the top-level target with the same id. */
  targets?: NutritionTarget[];
  meals?: Meal[];
}

export interface NutritionPlan {
  openset_version: string;
  type: 'nutrition_plan';
  id: string;
  name: LocalizedText;
  targets: NutritionTarget[];
  day_types?: DayType[];
  /** Weekday to day type id. A day that is not listed uses the top-level targets. */
  schedule?: Partial<Record<Weekday, string>>;
  note?: string;
  x_extensions?: string[];
}

// === Nutrition execution (1.4): what an athlete ate on one day ===

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** A target of the day as it applied: the goal is an amount, never g/kg. */
export type ResolvedTarget = Pick<NutritionTarget, 'id' | 'name' | 'goal'>;

export interface CustomAmount {
  /** Needed when `targets` has no target with this id. */
  name?: LocalizedText;
  value: number;
  unit: string;
}

export interface EatenFood {
  /** The library food it was logged from. */
  food_id?: string;
  name?: LocalizedText;
  /** The edible amount that was eaten. */
  amount?: FixedWithUnitValue<FoodUnit>;
  /** Totals for the amount that was eaten, not per 100 g. A missing key means unknown. */
  nutrients: Nutrients;
  /** Amounts that count toward custom targets, keyed by target id. */
  custom?: Record<string, CustomAmount>;
  /** True when the amount or the nutrients are a guess. Default false. */
  estimated?: boolean;
}

export interface NutritionEntrySource {
  /** For example manual, photo, label or apple_health. */
  provider: string;
  id?: string;
}

/** One thing logged. It has `foods`, a `note` or `media`. */
export interface NutritionEntry {
  id: string;
  name?: LocalizedText;
  meal_type?: MealType;
  /** Date and time with the UTC offset of the athlete at that moment. */
  eaten_at?: string;
  /** The planned meal, in the day type `plan_ref` names. */
  meal_id?: string;
  recipe_id?: string;
  foods?: EatenFood[];
  note?: string;
  media?: MediaItem[];
  source?: NutritionEntrySource;
}

export interface NutritionExecution {
  openset_version: string;
  type: 'nutrition_execution';
  execution_id: string;
  /** The athlete's local day, as YYYY-MM-DD. */
  date: string;
  plan_ref?: { plan_id: string; day_type_id?: string };
  /** The body weight that resolved the g/kg targets of the day. */
  body_weight?: FixedWithUnitValue<'kg'>;
  targets?: ResolvedTarget[];
  library?: LibraryRef;
  entries: NutritionEntry[];
  x_extensions?: string[];
}

// === Validation Types ===

export interface ValidationMessage {
  code: string;
  level: 'error' | 'warn';
  path: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationMessage[];
  warnings: ValidationMessage[];
}
