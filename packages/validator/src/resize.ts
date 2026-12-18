import type { Food, NutritionGoal, NutritionTarget, Recipe } from '@diby/openset-types';

export interface ResizeInput {
  recipe: Pick<Recipe, 'servings' | 'ingredients'>;
  foods: Pick<Food, 'id' | 'nutrients'>[];
  /** The targets of the day: a day-type target has already replaced the top-level one with the same id. */
  targets: NutritionTarget[];
  /** The meal's share of the day. */
  share: number;
  /** Body weight for the day, in kg. Needed only for a g/kg goal. */
  body_weight?: number;
}

export interface ResizeResult {
  /** The amount of each ingredient for one serving, in ingredient order and in the ingredient's own unit. */
  amounts: number[];
  /** For each nutrient a limit stopped: the meal target minus what the final amounts give. */
  gaps: Record<string, number>;
}

const DEFAULT_STEP = 10;
const EPSILON = 1e-9;

function goalValue(goal: NutritionGoal): number {
  return goal.type === 'range' ? (goal.min + goal.max) / 2 : goal.value;
}

function roundHalfUp(value: number, step: number): number {
  return Math.round(Math.floor(value / step + 0.5 + EPSILON) * step * 1e6) / 1e6;
}

/**
 * The reference implementation of the resize method in spec/v1/README.md ("Resizing a recipe").
 * One pass, no state: the same input always gives the same amounts. Expects documents that pass validate().
 */
export function resizeRecipe(input: ResizeInput): ResizeResult {
  const { recipe, share } = input;
  const nutrients = new Map(input.foods.map(food => [food.id, food.nutrients as Record<string, number | undefined>]));
  const per100 = (foodId: string, nutrient: string) => nutrients.get(foodId)?.[nutrient] ?? 0;
  const content = (grams: number[], nutrient: string, only?: (index: number) => boolean) =>
    recipe.ingredients.reduce(
      (sum, ing, i) => (only && !only(i) ? sum : sum + (grams[i] * per100(ing.food_id, nutrient)) / 100),
      0,
    );

  const serving = recipe.ingredients.map(ing => ing.amount.value / recipe.servings);
  const amounts = [...serving];
  const stopped: [nutrient: string, mealTarget: number][] = [];

  for (const nutrient of new Set(recipe.ingredients.map(ing => ing.scales_with))) {
    if (!nutrient) continue;
    const target = input.targets.find(t => t.id === nutrient && t.enabled !== false);
    if (!target) continue;
    const perKg = target.goal.unit === 'g/kg';
    const weight = input.body_weight;
    if (perKg && !(typeof weight === 'number' && weight > 0)) continue;

    const mealTarget = goalValue(target.goal) * (perKg ? weight! : 1) * share;
    const marked = (i: number) => recipe.ingredients[i].scales_with === nutrient;
    const scalable = content(serving, nutrient, marked);
    if (scalable <= 0) continue;
    const factor = (mealTarget - content(serving, nutrient, i => !marked(i))) / scalable;

    let limited = false;
    recipe.ingredients.forEach((ing, i) => {
      if (!marked(i)) return;
      const limit = (v: number) => Math.min(ing.limits?.max ?? Infinity, Math.max(ing.limits?.min ?? 0, v));
      const computed = serving[i] * factor;
      if (Math.abs(limit(computed) - computed) > EPSILON) limited = true;
      amounts[i] = limit(roundHalfUp(limit(computed), ing.step ?? DEFAULT_STEP));
    });
    if (limited) stopped.push([nutrient, mealTarget]);
  }

  const gaps: Record<string, number> = {};
  for (const [nutrient, mealTarget] of stopped) gaps[nutrient] = mealTarget - content(amounts, nutrient);
  return { amounts, gaps };
}
