import type { Food, FoodLibrary, ValidationMessage } from '@diby/openset-types';
import {
  ALLERGEN_IDS,
  ALLERGEN_LEVELS,
  ENERGY_KCAL_PER_G,
  FOOD_STATES,
  FOOD_UNITS,
  isExtensionField,
  MACRO_ROUNDING_GRAMS,
  MEAL_TYPES,
  NUTRIENT_UNITS,
  WEEKDAYS,
} from '../data.js';
import { formatMessage, MESSAGES } from '../messages.js';
import { localizedTextRules } from './exercise-library-document.js';

/**
 * Validates the nutrition documents: `food_library`, `recipe`, `nutrition_plan` (1.3) and `nutrition_execution` (1.4).
 *
 * Rules: E019–E030, W013–W020. Reused: E006, E016–E018, W011.
 */

const ID_PATTERN = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;

interface Report {
  errors: ValidationMessage[];
  warnings: ValidationMessage[];
  /** A minor version after ours can have fields this validator does not know. W010 reports it. */
  newer: boolean;
}

function isObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNutrient(value: unknown): value is string {
  return typeof value === 'string' && Object.hasOwn(NUTRIENT_UNITS, value);
}

function join(path: string, field: string): string {
  return path ? `${path}.${field}` : field;
}

function schema(r: Report, path: string, message: string): void {
  r.errors.push({ code: 'SCHEMA', level: 'error', path, message });
}

function rule(r: Report, code: string, path: string, ...args: (string | number)[]): void {
  const level = MESSAGES[code].level;
  (level === 'error' ? r.errors : r.warnings).push({ code, level, path, message: formatMessage(code, ...args) });
}

/** A misspelt field name is an error here: nothing else would report it. */
function fieldRules(r: Report, value: unknown, path: string, allowed: string): void {
  if (r.newer || !isObject(value)) return;
  const known = allowed.split(' ');
  for (const key of Object.keys(value)) {
    if (!known.includes(key)) schema(r, join(path, key), `Unknown field "${key}" — use one of: ${known.join(', ')}`);
  }
}

function documentRules(r: Report, doc: Record<string, any>, allowed: string): void {
  if (typeof doc.openset_version !== 'string' || !/^1\.[0-9]+$/.test(doc.openset_version)) {
    schema(r, 'openset_version', 'Document needs an "openset_version" such as "1.4"');
  }
  const extensible = allowed.endsWith(' x_extensions');
  const own = Object.fromEntries(Object.entries(doc).filter(([key]) => !(extensible && isExtensionField(key))));
  fieldRules(r, own, '', `openset_version type ${allowed}`);
  if (extensible && doc.x_extensions !== undefined && !(Array.isArray(doc.x_extensions) && doc.x_extensions.every((x: unknown) => typeof x === 'string'))) {
    schema(r, 'x_extensions', '"x_extensions" must be an array of strings');
  }
}

/** The items of an optional list field. A value that is not a list is an error, never an empty list. */
function list(r: Report, parent: Record<string, any>, field: string, path: string): any[] {
  const value = parent[field];
  if (Array.isArray(value)) return value;
  if (value !== undefined) schema(r, join(path, field), `"${field}" must be an array`);
  return [];
}

function stringRule(r: Report, value: unknown, path: string): void {
  if (value !== undefined && typeof value !== 'string') schema(r, path, `"${path.split('.').pop()}" must be a string`);
}

function tagRules(r: Report, parent: Record<string, any>, path: string): void {
  for (const [i, tag] of list(r, parent, 'tags', path).entries()) {
    if (typeof tag !== 'string') schema(r, `${join(path, 'tags')}[${i}]`, 'Tag must be a string');
  }
}

function nameRules(r: Report, value: unknown, path: string, what: string): void {
  if (value === undefined) schema(r, path, `${what} is missing required field "name"`);
  localizedTextRules(value, join(path, 'name'), 'name', false, r.errors, r.warnings);
}

function idRules(r: Report, value: unknown, path: string, what: string, seen?: Set<string>): void {
  if (typeof value !== 'string' || value === '') {
    schema(r, path, `${what} is missing required field "id"`);
    return;
  }
  if (seen?.has(value)) schema(r, join(path, 'id'), `Duplicate ${what.toLowerCase()} id "${value}"`);
  seen?.add(value);
}

function libraryRefRules(r: Report, value: unknown): void {
  if (value === undefined) return;
  if (!isObject(value)) {
    schema(r, 'library', '"library" must be an object with "id" and "version"');
    return;
  }
  fieldRules(r, value, 'library', 'id version');
  if (typeof value.id !== 'string') schema(r, 'library', '"library" needs the "id" of a food library');
  stringRule(r, value.version, 'library.version');
}

/** An amount of food: a fixed value above 0 in g or ml. */
function isAmount(value: unknown): value is { value: number; unit: string } {
  return isObject(value) && value.type === 'fixed' && isNumber(value.value) && value.value > 0 && FOOD_UNITS.has(value.unit);
}

/** Checks a map of nutrients, and returns the grams of protein, carbs and fat in it. */
function nutrientRules(r: Report, nutrients: Record<string, any>, path: string): number {
  for (const [key, value] of Object.entries(nutrients)) {
    if (!isNutrient(key)) rule(r, 'E019', `${path}.${key}`, key);
    else if (!isNumber(value) || value < 0) schema(r, `${path}.${key}`, `Nutrient "${key}" must be a number, 0 or above`);
  }
  const macros = Object.keys(ENERGY_KCAL_PER_G).map(key => nutrients[key]).filter(isNumber);
  return Math.round(macros.reduce((sum, value) => sum + value, 0) * 100) / 100;
}

/** 8, 12, 13 or 14 digits, the last one a GS1 mod-10 check digit. */
export function isValidGtin(gtin: unknown): gtin is string {
  if (typeof gtin !== 'string' || !/^(\d{8}|\d{12,14})$/.test(gtin)) return false;
  const digits = [...gtin].map(Number);
  const check = digits.pop()!;
  const sum = digits.reverse().reduce((acc, digit, i) => acc + digit * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

// === food_library ===

function foodLibraryRules(r: Report, doc: any): void {
  documentRules(r, doc, 'id name version provider license foods');
  for (const field of ['id', 'version', 'provider', 'license']) {
    if (typeof doc[field] !== 'string') schema(r, '', `food_library is missing required field "${field}"`);
  }
  nameRules(r, doc.name, '', 'food_library');

  if (!Array.isArray(doc.foods) || doc.foods.length === 0) {
    schema(r, 'foods', 'food_library must have a non-empty "foods" array');
    return;
  }

  const ids = new Set<string>();
  for (const [i, food] of doc.foods.entries()) {
    const path = `foods[${i}]`;
    if (!isObject(food)) {
      schema(r, path, 'Food must be an object');
      continue;
    }
    fieldRules(r, food, path, 'id name brand general_food_id gtin state per nutrients source portions allergens tags');
    idRules(r, food.id, path, 'Food', ids);
    if (typeof food.id === 'string' && food.id !== '' && !ID_PATTERN.test(food.id)) {
      schema(r, `${path}.id`, `Food id "${food.id}" is not snake_case`);
    }
    nameRules(r, food.name, path, 'Food');

    const perOk = isObject(food.per) && food.per.type === 'fixed' && food.per.value === 100 && FOOD_UNITS.has(food.per.unit);
    fieldRules(r, food.per, `${path}.per`, 'type value unit');
    if (!perOk) schema(r, `${path}.per`, 'Food "per" must be a fixed value of 100 in g or ml');
    if (food.state !== undefined && !FOOD_STATES.has(food.state)) {
      schema(r, `${path}.state`, `Food "state" must be one of: raw, cooked, dry, prepared — got "${food.state}"`);
    }

    if (!isObject(food.nutrients)) {
      schema(r, path, 'Food is missing required field "nutrients"');
    } else {
      const macros = nutrientRules(r, food.nutrients, `${path}.nutrients`);
      if (perOk && food.per.unit === 'g' && macros > 100 + MACRO_ROUNDING_GRAMS) rule(r, 'E030', `${path}.nutrients`, macros);
    }

    for (const [pi, portion] of list(r, food, 'portions', path).entries()) {
      const portionPath = `${path}.portions[${pi}]`;
      fieldRules(r, portion, portionPath, 'name grams ml');
      nameRules(r, portion?.name, portionPath, 'Portion');
      const units = ['grams', 'ml'].filter(unit => portion?.[unit] !== undefined);
      if (units.length !== 1 || !isNumber(portion[units[0]]) || portion[units[0]] <= 0) {
        schema(r, portionPath, 'Portion must have exactly one of "grams" or "ml", a number above 0');
      } else if (perOk && (units[0] === 'ml') !== (food.per.unit === 'ml')) {
        rule(r, 'E029', portionPath, units[0], food.per.unit);
      }
    }

    for (const [ai, allergen] of list(r, food, 'allergens', path).entries()) {
      fieldRules(r, allergen, `${path}.allergens[${ai}]`, 'id level');
      if (!ALLERGEN_IDS.has(allergen?.id) || !ALLERGEN_LEVELS.has(allergen?.level)) {
        rule(r, 'E024', `${path}.allergens[${ai}]`, String(allergen?.id), String(allergen?.level));
      }
    }

    fieldRules(r, food.source, `${path}.source`, 'provider id');
    if (food.source !== undefined && (!isObject(food.source) || typeof food.source.provider !== 'string')) {
      schema(r, `${path}.source`, 'Food "source" must be an object with a "provider"');
    } else {
      stringRule(r, food.source?.id, `${path}.source.id`);
    }
    tagRules(r, food, path);
    stringRule(r, food.brand, `${path}.brand`);
    stringRule(r, food.general_food_id, `${path}.general_food_id`);
    for (const field of ['gtin', 'general_food_id']) {
      if (food[field] !== undefined && typeof food.brand !== 'string') {
        schema(r, `${path}.${field}`, `"${field}" is only for a branded food — add "brand"`);
      }
    }
    if (food.gtin !== undefined) {
      if (!isValidGtin(food.gtin)) rule(r, 'E025', `${path}.gtin`, String(food.gtin));
      else if (/^(02|2)/.test(food.gtin.padStart(14, '0').slice(1))) rule(r, 'W013', `${path}.gtin`, food.gtin);
    }
  }

  for (const [i, food] of doc.foods.entries()) {
    if (typeof food?.general_food_id === 'string' && !ids.has(food.general_food_id)) {
      rule(r, 'W016', `foods[${i}].general_food_id`, food.general_food_id);
    }
  }
}

// === recipe ===

function recipeRules(r: Report, doc: any, foodLibrary: FoodLibrary | null): void {
  const foods = foodLibrary ? new Map<string, Food>(foodLibrary.foods.map(food => [food.id, food])) : null;

  documentRules(r, doc, 'id name library servings ingredients steps tags x_extensions');
  idRules(r, doc.id, '', 'Recipe');
  nameRules(r, doc.name, '', 'Recipe');
  if (!Number.isInteger(doc.servings) || doc.servings < 1) {
    schema(r, 'servings', 'Recipe "servings" must be a whole number, 1 or above');
  }
  for (const [i, step] of list(r, doc, 'steps', '').entries()) {
    localizedTextRules(step, `steps[${i}]`, 'steps', false, r.errors, r.warnings);
  }
  tagRules(r, doc, '');
  libraryRefRules(r, doc.library);

  if (!Array.isArray(doc.ingredients) || doc.ingredients.length === 0) {
    schema(r, 'ingredients', 'recipe must have a non-empty "ingredients" array');
    return;
  }

  for (const [i, ing] of doc.ingredients.entries()) {
    const path = `ingredients[${i}]`;
    if (!isObject(ing) || typeof ing.food_id !== 'string' || ing.food_id === '') {
      schema(r, path, 'Ingredient is missing required field "food_id"');
      continue;
    }

    fieldRules(r, ing, path, 'food_id amount scales_with limits step');
    fieldRules(r, ing.amount, `${path}.amount`, 'type value unit');
    fieldRules(r, ing.limits, `${path}.limits`, 'type min max unit');

    const amount = ing.amount;
    const amountOk = isAmount(amount);
    if (!amountOk) schema(r, `${path}.amount`, 'Ingredient "amount" must be a fixed value above 0 in g or ml');

    if (ing.scales_with !== undefined && !isNutrient(ing.scales_with)) {
      rule(r, 'E019', `${path}.scales_with`, String(ing.scales_with));
    }
    if (ing.step !== undefined && (!isNumber(ing.step) || ing.step <= 0)) {
      schema(r, `${path}.step`, 'Ingredient "step" must be a number above 0');
    }

    const limits = ing.limits;
    if (limits !== undefined) {
      if (!(isObject(limits) && limits.type === 'range' && isNumber(limits.min) && limits.min >= 0 && isNumber(limits.max))) {
        schema(r, `${path}.limits`, 'Ingredient "limits" must be a range value object with min 0 or above');
      } else {
        if (limits.min >= limits.max) rule(r, 'E006', `${path}.limits`, limits.min, limits.max);
        if (amountOk && limits.unit !== amount.unit) rule(r, 'E026', `${path}.limits`, 'limits', String(limits.unit), 'amount', amount.unit);
      }
    }

    if (!foods) continue;
    const food = foods.get(ing.food_id);
    if (!food) {
      rule(r, 'E027', path, ing.food_id);
      continue;
    }
    if (amountOk && amount.unit !== food.per?.unit) {
      rule(r, 'E026', `${path}.amount`, 'Ingredient amount', amount.unit, `food "${food.id}"`, String(food.per?.unit));
    }
    if (isNutrient(ing.scales_with)) {
      const value = (food.nutrients as Record<string, unknown> | undefined)?.[ing.scales_with];
      if (!isNumber(value) || value <= 0) rule(r, 'E028', path, ing.food_id, ing.scales_with);
    }
  }
}

// === nutrition_plan ===

/** `resolved`: the targets of a nutrition execution, where a g/kg goal is already in g. */
function targetRules(r: Report, targets: any[], path: string, resolved = false): void {
  const ids = new Set<string>();

  for (const [i, target] of targets.entries()) {
    const targetPath = `${path}[${i}]`;
    if (!isObject(target)) {
      schema(r, targetPath, 'Target must be an object');
      continue;
    }
    fieldRules(r, target, targetPath, resolved ? 'id name goal' : 'id name goal per enabled');
    idRules(r, target.id, targetPath, 'Target', ids);
    const id = String(target.id);
    const nutrientUnit = isNutrient(target.id) ? NUTRIENT_UNITS[target.id] : undefined;

    if (target.name !== undefined) nameRules(r, target.name, targetPath, 'Target');
    else if (typeof target.id === 'string' && !nutrientUnit) rule(r, 'E021', targetPath, id);

    if (target.enabled !== undefined && typeof target.enabled !== 'boolean') {
      schema(r, `${targetPath}.enabled`, 'Target "enabled" must be true or false');
    }

    const goal = target.goal;
    fieldRules(r, goal, `${targetPath}.goal`, goal?.type === 'range' ? 'type min max unit' : 'type value unit');
    const numbers = goal?.type === 'range' ? [goal.min, goal.max] : [goal?.value];
    const goalOk = isObject(goal)
      && ['fixed', 'range', 'min'].includes(goal.type)
      && numbers.every(n => isNumber(n) && n >= 0)
      && typeof goal.unit === 'string';
    if (!goalOk) {
      schema(r, `${targetPath}.goal`, 'Target "goal" must be a fixed, range or min value object with a unit and no value below 0');
      continue;
    }
    if (goal.type === 'range' && goal.min >= goal.max) rule(r, 'E006', `${targetPath}.goal`, goal.min, goal.max);

    if (resolved) {
      if (goal.unit === 'g/kg' && !nutrientUnit) schema(r, `${targetPath}.goal`, 'Target "goal" must be resolved: an amount, not g/kg');
    } else if ((goal.unit === 'g/kg') !== (target.per === 'body_weight') || (target.per !== undefined && target.per !== 'body_weight')) {
      rule(r, 'E022', targetPath, id);
    }
    if (nutrientUnit === 'g' && goal.unit !== 'g' && (resolved || goal.unit !== 'g/kg')) {
      rule(r, 'E023', `${targetPath}.goal`, id, goal.unit, resolved ? '"g"' : '"g" or "g/kg"');
    } else if (nutrientUnit && nutrientUnit !== 'g' && goal.unit !== nutrientUnit) {
      rule(r, 'E023', `${targetPath}.goal`, id, goal.unit, `"${nutrientUnit}"`);
    }
  }
}

/** W014: a calories target more than 5% away from what fixed protein, carbs and fat targets in g add up to. */
function caloriesRule(r: Report, targets: any[], path: string): void {
  const fixed = (id: string, unit: string): number | null => {
    const goal = targets.find(t => t?.id === id && t.enabled !== false)?.goal;
    return goal?.type === 'fixed' && goal.unit === unit && isNumber(goal.value) ? goal.value : null;
  };
  const calories = fixed('calories', 'kcal');
  if (calories === null) return;

  let computed = 0;
  for (const [id, kcalPerGram] of Object.entries(ENERGY_KCAL_PER_G)) {
    const grams = fixed(id, 'g');
    if (grams === null) return;
    computed += grams * kcalPerGram;
  }
  if (Math.abs(calories - computed) > calories * 0.05) rule(r, 'W014', path, calories, computed);
}

function nutritionPlanRules(r: Report, doc: any): void {
  documentRules(r, doc, 'id name targets day_types schedule note x_extensions');
  idRules(r, doc.id, '', 'Plan');
  nameRules(r, doc.name, '', 'Plan');

  const targets: any[] = Array.isArray(doc.targets) ? doc.targets : [];
  if (!Array.isArray(doc.targets)) schema(r, 'targets', 'nutrition_plan is missing required field "targets"');
  targetRules(r, targets, 'targets');
  caloriesRule(r, targets, 'targets');
  stringRule(r, doc.note, 'note');

  const dayTypeIds = new Set<string>();
  for (const [i, dayType] of list(r, doc, 'day_types', '').entries()) {
    const path = `day_types[${i}]`;
    if (!isObject(dayType)) {
      schema(r, path, 'Day type must be an object');
      continue;
    }
    fieldRules(r, dayType, path, 'id name targets meals');
    idRules(r, dayType.id, path, 'Day type', dayTypeIds);
    nameRules(r, dayType.name, path, 'Day type');

    const dayTargets = list(r, dayType, 'targets', path);
    targetRules(r, dayTargets, `${path}.targets`);
    if (dayTargets.length > 0) {
      const own = new Set(dayTargets.map(t => t?.id));
      caloriesRule(r, [...dayTargets, ...targets.filter(t => !own.has(t?.id))], `${path}.targets`);
    }

    const meals = list(r, dayType, 'meals', path);
    const mealIds = new Set<string>();
    let shares = 0;
    for (const [mi, meal] of meals.entries()) {
      const mealPath = `${path}.meals[${mi}]`;
      fieldRules(r, meal, mealPath, 'id name share options');
      if (meal?.id !== undefined) idRules(r, meal.id, mealPath, 'Meal', mealIds);
      nameRules(r, meal?.name, mealPath, 'Meal');
      if (!isNumber(meal?.share) || meal.share <= 0 || meal.share > 1) {
        schema(r, mealPath, 'Meal "share" must be a number above 0 and at most 1');
      } else {
        shares += meal.share;
      }
      for (const [oi, option] of list(r, meal ?? {}, 'options', mealPath).entries()) {
        fieldRules(r, option, `${mealPath}.options[${oi}]`, 'recipe_id');
        if (typeof option?.recipe_id !== 'string' || option.recipe_id === '') {
          schema(r, `${mealPath}.options[${oi}]`, 'Meal option is missing required field "recipe_id"');
        }
      }
    }
    const total = Math.round(shares * 100) / 100;
    if (meals.length > 0 && total !== 1) rule(r, 'W015', `${path}.meals`, String(dayType.id), total);
  }

  if (doc.schedule !== undefined && !isObject(doc.schedule)) {
    schema(r, 'schedule', 'Plan "schedule" must be an object of weekday to day type id');
  }
  for (const [day, dayTypeId] of Object.entries(isObject(doc.schedule) ? doc.schedule : {})) {
    if (!WEEKDAYS.has(day)) schema(r, `schedule.${day}`, `"${day}" is not a weekday — use mon, tue, wed, thu, fri, sat or sun`);
    else if (!dayTypeIds.has(dayTypeId as string)) rule(r, 'E020', `schedule.${day}`, day, String(dayTypeId));
  }
}

// === nutrition_execution ===

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/i;

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** An optional reference to something else: a string that is not empty. */
function refRule(r: Report, value: unknown, path: string): void {
  if (value !== undefined && (typeof value !== 'string' || value === '')) {
    schema(r, path, `"${path.split('.').pop()}" must be a string that is not empty`);
  }
}

function eatenFoodRules(r: Report, food: any, path: string, customUnits: Map<string, string>, known: Set<string> | null): void {
  if (!isObject(food)) {
    schema(r, path, 'Food must be an object');
    return;
  }
  fieldRules(r, food, path, 'food_id name amount nutrients custom estimated');
  refRule(r, food.food_id, `${path}.food_id`);
  if (known && typeof food.food_id === 'string' && !known.has(food.food_id)) rule(r, 'W018', path, food.food_id);
  if (food.name !== undefined) nameRules(r, food.name, path, 'Food');
  if (food.estimated !== undefined && typeof food.estimated !== 'boolean') {
    schema(r, `${path}.estimated`, 'Food "estimated" must be true or false');
  }

  fieldRules(r, food.amount, `${path}.amount`, 'type value unit');
  if (food.amount !== undefined && !isAmount(food.amount)) {
    schema(r, `${path}.amount`, 'Food "amount" must be a fixed value above 0 in g or ml');
  }
  if (!isObject(food.nutrients)) {
    schema(r, path, 'Food is missing required field "nutrients"');
  } else {
    const macros = nutrientRules(r, food.nutrients, `${path}.nutrients`);
    if (isAmount(food.amount) && food.amount.unit === 'g') {
      const grams = food.amount.value;
      if (macros > grams + MACRO_ROUNDING_GRAMS * Math.max(1, grams / 100)) rule(r, 'W019', `${path}.nutrients`, macros, grams);
    }
  }

  if (food.custom !== undefined && !isObject(food.custom)) schema(r, `${path}.custom`, 'Food "custom" must be an object of target id to amount');
  for (const [id, amount] of Object.entries<any>(isObject(food.custom) ? food.custom : {})) {
    const customPath = `${path}.custom.${id}`;
    if (isNutrient(id)) schema(r, customPath, `"${id}" is a nutrient name — put it in "nutrients"`);
    fieldRules(r, amount, customPath, 'name value unit');
    if (!isObject(amount) || !isNumber(amount.value) || amount.value < 0 || typeof amount.unit !== 'string') {
      schema(r, customPath, 'A custom amount must have a "value", 0 or above, and a "unit"');
      continue;
    }
    if (amount.name !== undefined) nameRules(r, amount.name, customPath, 'Custom amount');
    const unit = customUnits.get(id);
    if (unit === undefined && amount.name === undefined) rule(r, 'W020', customPath, id);
    if (unit !== undefined && unit !== amount.unit) rule(r, 'E026', customPath, `Custom amount "${id}"`, amount.unit, 'its target', unit);
  }
}

function nutritionExecutionRules(r: Report, doc: any, foodLibrary: FoodLibrary | null): void {
  const known = foodLibrary ? new Set(foodLibrary.foods.map(food => food.id)) : null;

  documentRules(r, doc, 'execution_id date plan_ref body_weight targets library entries x_extensions');
  if (doc.execution_id === undefined) schema(r, '', 'nutrition_execution is missing required field "execution_id"');
  refRule(r, doc.execution_id, 'execution_id');
  if (!isDate(doc.date)) schema(r, 'date', '"date" must be the athlete\'s local day, as YYYY-MM-DD');
  libraryRefRules(r, doc.library);

  if (doc.plan_ref !== undefined && (!isObject(doc.plan_ref) || doc.plan_ref.plan_id === undefined)) {
    schema(r, 'plan_ref', '"plan_ref" must be an object with a "plan_id"');
  }
  fieldRules(r, doc.plan_ref, 'plan_ref', 'plan_id day_type_id');
  refRule(r, doc.plan_ref?.plan_id, 'plan_ref.plan_id');
  refRule(r, doc.plan_ref?.day_type_id, 'plan_ref.day_type_id');

  const weight = doc.body_weight;
  fieldRules(r, weight, 'body_weight', 'type value unit');
  if (weight !== undefined && !(isObject(weight) && weight.type === 'fixed' && isNumber(weight.value) && weight.value > 0 && weight.unit === 'kg')) {
    schema(r, 'body_weight', '"body_weight" must be a fixed value above 0 in kg');
  }

  const targets = list(r, doc, 'targets', '');
  targetRules(r, targets, 'targets', true);
  const customUnits = new Map<string, string>(
    targets.filter(t => typeof t?.goal?.unit === 'string' && !isNutrient(t.id)).map(t => [t.id, t.goal.unit]),
  );

  if (!Array.isArray(doc.entries)) schema(r, 'entries', 'nutrition_execution must have an "entries" array');
  const ids = new Set<string>();
  for (const [i, entry] of (Array.isArray(doc.entries) ? doc.entries : []).entries()) {
    const path = `entries[${i}]`;
    if (!isObject(entry)) {
      schema(r, path, 'Entry must be an object');
      continue;
    }
    fieldRules(r, entry, path, 'id name meal_type eaten_at meal_id recipe_id foods note media source');
    idRules(r, entry.id, path, 'Entry', ids);
    if (entry.name !== undefined) nameRules(r, entry.name, path, 'Entry');
    if (entry.meal_type !== undefined && !MEAL_TYPES.has(entry.meal_type)) {
      schema(r, `${path}.meal_type`, `Entry "meal_type" must be one of: ${[...MEAL_TYPES].join(', ')} — use "name" for any other meal`);
    }
    if (entry.eaten_at !== undefined && !(typeof entry.eaten_at === 'string' && isDate(DATE_TIME.exec(entry.eaten_at)?.[1]))) {
      schema(r, `${path}.eaten_at`, 'Entry "eaten_at" must be a date and time with a UTC offset, as 2026-01-31T12:30:00+01:00');
    }
    refRule(r, entry.meal_id, `${path}.meal_id`);
    refRule(r, entry.recipe_id, `${path}.recipe_id`);
    if (typeof entry.meal_id === 'string' && doc.plan_ref?.day_type_id === undefined) rule(r, 'W017', `${path}.meal_id`, entry.meal_id);

    if (['foods', 'note', 'media'].every(field => entry[field] === undefined)) {
      schema(r, path, 'Entry must have "foods", a "note" or "media"');
    }
    if (Array.isArray(entry.foods) && entry.foods.length === 0) {
      schema(r, `${path}.foods`, 'Entry "foods" must not be empty — leave it out when the foods are not known');
    }
    for (const [fi, food] of list(r, entry, 'foods', path).entries()) {
      eatenFoodRules(r, food, `${path}.foods[${fi}]`, customUnits, known);
    }
    stringRule(r, entry.note, `${path}.note`);

    for (const [mi, item] of list(r, entry, 'media', path).entries()) {
      const mediaPath = `${path}.media[${mi}]`;
      fieldRules(r, item, mediaPath, 'url type label');
      if (typeof item?.url !== 'string') schema(r, mediaPath, 'Media item is missing required field "url"');
      if (item?.type !== undefined && item.type !== 'photo' && item.type !== 'video') {
        schema(r, `${mediaPath}.type`, 'Media "type" must be photo or video');
      }
      stringRule(r, item?.label, `${mediaPath}.label`);
    }

    fieldRules(r, entry.source, `${path}.source`, 'provider id');
    if (entry.source !== undefined && (!isObject(entry.source) || typeof entry.source.provider !== 'string')) {
      schema(r, `${path}.source`, 'Entry "source" must be an object with a "provider"');
    } else {
      stringRule(r, entry.source?.id, `${path}.source.id`);
    }
  }
}

// === Entry point ===

const RULES: Record<string, (r: Report, doc: any, foodLibrary: FoodLibrary | null) => void> = {
  food_library: foodLibraryRules,
  recipe: recipeRules,
  nutrition_plan: nutritionPlanRules,
  nutrition_execution: nutritionExecutionRules,
};

export function isNutritionDocument(doc: any): boolean {
  return typeof doc.type === 'string' && Object.hasOwn(RULES, doc.type);
}

export function nutritionRules(
  doc: any,
  errors: ValidationMessage[],
  warnings: ValidationMessage[],
  foodLibrary: FoodLibrary | null,
): void {
  const newer = warnings.some(w => w.code === 'W010');
  RULES[doc.type]({ errors, warnings, newer }, doc, foodLibrary);
}
