---
title: Recipes
description: Recipe document type. Ingredients from a food library, servings, steps, and the method that resizes a recipe to an athlete's targets.
keywords: [OpenSet, recipe, ingredients, resize, scales_with, servings, meal target]
---

# Recipes

A recipe is a list of foods with amounts. It can also say which ingredients change size, so one recipe fits athletes with different targets.

## Document format

```json
{
  "openset_version": "1.3",
  "type": "recipe",
  "id": "chicken_rice_bowl",
  "name": "Chicken rice bowl",
  "library": { "id": "example-foods", "version": "1.0.0" },
  "servings": 1,
  "ingredients": [
    {
      "food_id": "rice_white_cooked",
      "amount": { "type": "fixed", "value": 250, "unit": "g" },
      "scales_with": "carbs",
      "limits": { "type": "range", "min": 100, "max": 600, "unit": "g" },
      "step": 10
    },
    {
      "food_id": "chicken_breast_raw",
      "amount": { "type": "fixed", "value": 150, "unit": "g" }
    }
  ],
  "steps": ["Warm the rice.", "Grill the chicken and slice it."]
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `openset_version` | Yes | Spec version (e.g. `"1.3"`) |
| `type` | Yes | Must be `"recipe"` |
| `id` | Yes | Recipe id. A plan points to it with `recipe_id` |
| `name` | Yes | Recipe name |
| `servings` | Yes | How many servings the amounts make. A whole number, 1 or above |
| `ingredients` | Yes | At least one [ingredient](#ingredient) |
| `library` | No | The [food library](/docs/spec/nutrition/food-library) the `food_id` values are in |
| `steps` | No | Preparation steps, in order |
| `tags` | No | Searchable tags |

## Ingredient

| Field | Required | Description |
|-------|----------|-------------|
| `food_id` | Yes | A food in the library |
| `amount` | Yes | A `fixed` value in g or ml: the unit of the food's `per`. For all servings together |
| `scales_with` | No | The nutrient that resizes this ingredient. The food must have a known value above 0 for it |
| `limits` | No | The smallest and largest resized amount of one serving |
| `step` | No | The resized amount is rounded to a multiple of this. Default `10` |

`amount` is the edible weight in the state of the food: 250 g of `rice_white_cooked` is cooked rice, not dry rice. `limits` and `step` have no effect on an ingredient without `scales_with`.

## Resizing a recipe

A plan saves the rule, not the grams. This method gives the amounts for one athlete on one day. It is one pass, so the same input always gives the same amounts.

Do this for each nutrient that an ingredient has in `scales_with`, when the day has an enabled target for it:

1. **Day target.** A goal in g/kg × the body weight for the day. A goal in g stays as it is. A `range` goal uses its middle, and a `min` goal its value.
2. **Meal target.** The day target × the [`share`](/docs/spec/nutrition/plans#meals) of the meal.
3. **Fixed part.** The nutrient in all ingredients that are not marked for it, at their recipe amounts for one serving (`amount` ÷ `servings`). An unknown value counts as 0.
4. **Factor.** (meal target − fixed part) ÷ the nutrient in the marked ingredients, at their recipe amounts for one serving. Multiply each marked ingredient by the factor.
5. **Limit and round.** Keep each amount inside its `limits`. The lower limit is 0 when it has none. Round half up to a multiple of `step`, then limit again if rounding left the range.
6. **Other nutrients.** They come from the final amounts. Two marked nutrients are each computed on their own, from the recipe amounts.

### When the target is out of reach

When the amount from step 4 is outside the limits, report the **gap**: the meal target minus the nutrient in the final amounts. Rounding alone reports no gap. If the fixed part is already above the meal target, the marked ingredients go to their lower limit, and the gap is reported. No other ingredient moves.

A marked ingredient keeps its amount for one serving when the day has no enabled target for its nutrient, or when the goal is in g/kg and there is no body weight. Computed calories are not a written target, so they resize nothing.

### Worked example

The athlete weighs 60 kg. The rest day sets carbs to 4 g/kg, and lunch has a share of 0.47.

| Step | Result |
|------|--------|
| Day target | 4 × 60 = 240 g of carbs |
| Meal target | 240 × 0.47 = 112.8 g |
| Fixed part | 0 g: the chicken has no carbs |
| Carbs in 250 g of cooked rice | 70.5 g |
| Factor | 112.8 ÷ 70.5 = 1.6 |
| Rice | 250 × 1.6 = **400 g** |

At 80 kg the same rule gives 533.3 g, rounded to 530 g.

### In code

`@diby/openset-validator` exports the reference implementation:

```typescript
import { resizeRecipe } from '@diby/openset-validator';

const { amounts, gaps } = resizeRecipe({ recipe, foods, targets, share: 0.47, body_weight: 60 });
```

To build your own, test it against [`recipe-resize.json`](https://github.com/getdiby/openset/blob/main/spec/v1/test-vectors/recipe-resize.json). It holds inputs and expected amounts, with the edge cases. An amount less than 10⁻⁹ of a step below a halfway point counts as halfway, so floating-point error cannot change the result.

## Schema

[`recipe.schema.json`](https://github.com/getdiby/openset/blob/main/spec/v1/schema/recipe.schema.json)
