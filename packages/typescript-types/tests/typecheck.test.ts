import { resolveText, resolveTextList } from '../src/index.js';
import type {
  ExerciseDefinition,
  LocalizedText,
  LocalizedTextList,
  MediaAnimation,
  FoodLibrary,
  FoodPortion,
  FoodSource,
  Recipe,
  NutritionExecution,
  NutritionPlan,
  Workout,
  Program,
  ExecutionMode,
  ValueObject,
  ValidationResult,
  Set,
} from '../src/index.js';

const sampleSet: Set = {
  dimensions: ['reps', 'load', 'rpe'],
  reps: { type: 'fixed', value: 5 },
  load: { type: 'fixed', value: 160, unit: 'kg' },
  rpe: { type: 'fixed', value: 7 },
};

const workout: Workout = {
  openset_version: '1.0',
  type: 'workout',
  name: 'Typecheck Workout',
  date: '2026-03-02',
  blocks: [
    {
      name: 'Block A',
      series: [
        {
          execution_mode: 'SEQUENTIAL' as ExecutionMode,
          exercises: [
            {
              exercise_id: 'back_squat',
              sets: [sampleSet],
            },
          ],
        },
      ],
    },
  ],
};

const program: Program = {
  openset_version: '1.0',
  type: 'program',
  name: 'Typecheck Program',
  phases: [
    {
      name: 'Phase 1',
      week_start: 1,
      week_end: 4,
      workouts: [
        {
          name: 'Day 1',
          blocks: workout.blocks,
        },
      ],
    },
  ],
};

const value: ValueObject = { type: 'range', min: 1, max: 3 };

const result: ValidationResult = {
  valid: true,
  errors: [],
  warnings: [],
};

const day: NutritionExecution = {
  openset_version: '1.4',
  type: 'nutrition_execution',
  execution_id: 'day-1',
  date: '2026-12-14',
  targets: [{ id: 'carbs', goal: { type: 'fixed', value: 240, unit: 'g' } }],
  entries: [
    { id: 'e1', meal_type: 'lunch', foods: [{ nutrients: { water: 250 }, custom: { creatine: { name: 'Creatine', value: 5, unit: 'g' } } }] },
    { id: 'e2', media: [{ url: 'dinner.jpg' }] },
  ],
};

void day;
void workout;
void program;
void value;
void result;


// === 1.2: localized text and animations compile in both forms ===

const plainName: LocalizedText = 'Back Squat';
const mappedName: LocalizedText = { en: 'Back Squat', hr: 'Stražnji čučanj', 'pt-BR': 'Agachamento' };
const plainAliases: LocalizedTextList = ['Squat', 'Barbell Back Squat'];
const mappedAliases: LocalizedTextList = { en: ['Squat'], hr: ['Čučanj'] };

const loop: MediaAnimation = {
  url: 'https://cdn.example.com/back_squat/loop.png',
  label: 'loop',
  format: 'apng',
  fps: 12,
  loop: true,
};

// A 1.0-shaped exercise still satisfies the type.
const plainExercise: ExerciseDefinition = {
  id: 'goblet_squat',
  name: plainName,
  aliases: plainAliases,
  description: 'Squat holding one dumbbell at the chest.',
  common_dimensions: [['reps', 'load']],
};

const localizedExercise: ExerciseDefinition = {
  id: 'back_squat',
  name: mappedName,
  aliases: mappedAliases,
  description: { en: 'Squat with the barbell across the upper back.' },
  common_dimensions: [['reps', 'load']],
  media: { animations: [loop] },
};

const resolved: string | undefined = resolveText(localizedExercise.name, 'hr');
const resolvedList: string[] | undefined = resolveTextList(localizedExercise.aliases, 'en');

export { plainExercise, localizedExercise, resolved, resolvedList };

// === 1.3: nutrition ===

const foods: FoodLibrary = {
  openset_version: '1.3',
  type: 'food_library',
  id: 'example-foods',
  name: 'Example Foods',
  version: '1.0.0',
  provider: 'example',
  license: 'CC0-1.0',
  foods: [
    {
      id: 'rice_white_cooked',
      name: { en: 'White rice, cooked' },
      state: 'cooked',
      per: { type: 'fixed', value: 100, unit: 'g' },
      nutrients: { calories: 130, carbs: 28.2 },
      allergens: [],
    },
  ],
};

const recipe: Recipe = {
  openset_version: '1.3',
  type: 'recipe',
  id: 'rice_bowl',
  name: 'Rice bowl',
  library: { id: 'example-foods' },
  servings: 1,
  ingredients: [
    {
      food_id: 'rice_white_cooked',
      amount: { type: 'fixed', value: 250, unit: 'g' },
      scales_with: 'carbs',
      limits: { type: 'range', min: 100, max: 600, unit: 'g' },
      step: 10,
    },
  ],
};

const plan: NutritionPlan = {
  openset_version: '1.3',
  type: 'nutrition_plan',
  id: 'base',
  name: 'Base',
  targets: [
    { id: 'carbs', per: 'body_weight', goal: { type: 'fixed', value: 5, unit: 'g/kg' } },
    { id: 'steps', name: 'Steps', goal: { type: 'min', value: 8000, unit: 'steps' }, enabled: false },
  ],
  day_types: [
    { id: 'rest', name: 'Rest day', meals: [{ name: 'Lunch', share: 1, options: [{ recipe_id: 'rice_bowl' }] }] },
  ],
  schedule: { mon: 'rest' },
  note: 'Guidance, not a strict regime.',
};

const source: FoodSource = { provider: 'USDA FoodData Central', id: '171413' };
const portions: FoodPortion[] = [{ name: '1 egg', grams: 50 }, { name: '1 glass', ml: 250 }];

export { foods, recipe, plan, source, portions };
