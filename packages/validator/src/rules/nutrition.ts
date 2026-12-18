import type { Food, FoodLibrary, ValidationMessage } from '@diby/openset-types';
import {
  ALLERGEN_IDS,
  ALLERGEN_LEVELS,
  ENERGY_KCAL_PER_G,
  FOOD_STATES,
  FOOD_UNITS,
  MAX_MACRO_GRAMS,
  NUTRIENT_UNITS,
  WEEKDAYS,
} from '../data.js';
import { formatMessage, MESSAGES } from '../messages.js';
import { localizedTextRules } from './exercise-library-document.js';

/**
 * Validates the nutrition documents of 1.3: `food_library`, `recipe` and `nutrition_plan`.
 *
 * Rules: E019–E030, W013–W016. Reused: E006, E016–E018, W011.
 */

const ID_PATTERN = /^[a-z][a-z0-9]*(_[a-z0-9]+)*$/;

interface Report {
  errors: ValidationMessage[];
  warnings: ValidationMessage[];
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
  if (!ID_PATTERN.test(value)) schema(r, join(path, 'id'), `${what} id "${value}" is not snake_case`);
  if (seen?.has(value)) schema(r, join(path, 'id'), `Duplicate ${what.toLowerCase()} id "${value}"`);
  seen?.add(value);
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

export function foodLibraryRules(doc: any, errors: ValidationMessage[], warnings: ValidationMessage[]): void {
  const r = { errors, warnings };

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
    idRules(r, food.id, path, 'Food', ids);
    nameRules(r, food.name, path, 'Food');

    const perOk = isObject(food.per) && food.per.type === 'fixed' && food.per.value === 100 && FOOD_UNITS.has(food.per.unit);
    if (!perOk) schema(r, `${path}.per`, 'Food "per" must be a fixed value of 100 in g or ml');
    if (food.state !== undefined && !FOOD_STATES.has(food.state)) {
      schema(r, `${path}.state`, `Food "state" must be one of: raw, cooked, dry, prepared — got "${food.state}"`);
    }

    if (!isObject(food.nutrients)) {
      schema(r, path, 'Food is missing required field "nutrients"');
    } else {
      for (const [key, value] of Object.entries(food.nutrients)) {
        if (!isNutrient(key)) rule(r, 'E019', `${path}.nutrients.${key}`, key);
        else if (!isNumber(value) || value < 0) schema(r, `${path}.nutrients.${key}`, `Nutrient "${key}" must be a number, 0 or above`);
      }
      if (perOk && food.per.unit === 'g') {
        const macros = Object.keys(ENERGY_KCAL_PER_G).map(key => food.nutrients[key]).filter(isNumber);
        const total = Math.round(macros.reduce((sum, value) => sum + value, 0) * 100) / 100;
        if (total > MAX_MACRO_GRAMS) rule(r, 'E030', `${path}.nutrients`, total);
      }
    }

    for (const [pi, portion] of list(r, food, 'portions', path).entries()) {
      const portionPath = `${path}.portions[${pi}]`;
      nameRules(r, portion?.name, portionPath, 'Portion');
      const units = ['grams', 'ml'].filter(unit => portion?.[unit] !== undefined);
      if (units.length !== 1 || !isNumber(portion[units[0]]) || portion[units[0]] <= 0) {
        schema(r, portionPath, 'Portion must have exactly one of "grams" or "ml", a number above 0');
      } else if (perOk && (units[0] === 'ml') !== (food.per.unit === 'ml')) {
        rule(r, 'E029', portionPath, units[0], food.per.unit);
      }
    }

    for (const [ai, allergen] of list(r, food, 'allergens', path).entries()) {
      if (!ALLERGEN_IDS.has(allergen?.id) || !ALLERGEN_LEVELS.has(allergen?.level)) {
        rule(r, 'E024', `${path}.allergens[${ai}]`, String(allergen?.id), String(allergen?.level));
      }
    }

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

export function recipeRules(
  doc: any,
  errors: ValidationMessage[],
  warnings: ValidationMessage[],
  foodLibrary: FoodLibrary | null,
): void {
  const r = { errors, warnings };
  const foods = foodLibrary ? new Map<string, Food>(foodLibrary.foods.map(food => [food.id, food])) : null;

  idRules(r, doc.id, '', 'Recipe');
  nameRules(r, doc.name, '', 'Recipe');
  if (!Number.isInteger(doc.servings) || doc.servings < 1) {
    schema(r, 'servings', 'Recipe "servings" must be a whole number, 1 or above');
  }
  for (const [i, step] of list(r, doc, 'steps', '').entries()) {
    localizedTextRules(step, `steps[${i}]`, 'steps', false, errors, warnings);
  }
  tagRules(r, doc, '');
  if (isObject(doc.library)) {
    stringRule(r, doc.library.id, 'library.id');
    stringRule(r, doc.library.version, 'library.version');
  } else if (doc.library !== undefined) {
    schema(r, 'library', 'Recipe "library" must be an object with "id" and "version"');
  }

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

    const amount = ing.amount;
    const amountOk = isObject(amount) && amount.type === 'fixed' && isNumber(amount.value) && amount.value > 0 && FOOD_UNITS.has(amount.unit);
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

function targetRules(r: Report, targets: any[], path: string): void {
  const ids = new Set<string>();

  for (const [i, target] of targets.entries()) {
    const targetPath = `${path}[${i}]`;
    if (!isObject(target)) {
      schema(r, targetPath, 'Target must be an object');
      continue;
    }
    idRules(r, target.id, targetPath, 'Target', ids);
    const id = String(target.id);
    const nutrientUnit = isNutrient(target.id) ? NUTRIENT_UNITS[target.id] : undefined;

    if (target.name !== undefined) nameRules(r, target.name, targetPath, 'Target');
    else if (typeof target.id === 'string' && !nutrientUnit) rule(r, 'E021', targetPath, id);

    if (target.enabled !== undefined && typeof target.enabled !== 'boolean') {
      schema(r, `${targetPath}.enabled`, 'Target "enabled" must be true or false');
    }

    const goal = target.goal;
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

    if ((goal.unit === 'g/kg') !== (target.per === 'body_weight') || (target.per !== undefined && target.per !== 'body_weight')) {
      rule(r, 'E022', targetPath, id);
    }
    if (nutrientUnit === 'g' && goal.unit !== 'g' && goal.unit !== 'g/kg') {
      rule(r, 'E023', `${targetPath}.goal`, id, goal.unit, '"g" or "g/kg"');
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

export function nutritionPlanRules(doc: any, errors: ValidationMessage[], warnings: ValidationMessage[]): void {
  const r = { errors, warnings };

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
    idRules(r, dayType.id, path, 'Day type', dayTypeIds);
    nameRules(r, dayType.name, path, 'Day type');

    const dayTargets = list(r, dayType, 'targets', path);
    targetRules(r, dayTargets, `${path}.targets`);
    if (dayTargets.length > 0) {
      const own = new Set(dayTargets.map(t => t?.id));
      caloriesRule(r, [...dayTargets, ...targets.filter(t => !own.has(t?.id))], `${path}.targets`);
    }

    const meals = list(r, dayType, 'meals', path);
    let shares = 0;
    for (const [mi, meal] of meals.entries()) {
      const mealPath = `${path}.meals[${mi}]`;
      nameRules(r, meal?.name, mealPath, 'Meal');
      if (!isNumber(meal?.share) || meal.share <= 0 || meal.share > 1) {
        schema(r, mealPath, 'Meal "share" must be a number above 0 and at most 1');
      } else {
        shares += meal.share;
      }
      for (const [oi, option] of list(r, meal ?? {}, 'options', mealPath).entries()) {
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
