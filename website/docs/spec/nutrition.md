---
title: Nutrition
description: The OpenSet nutrition module — foods, recipes, nutrition plans, and what an athlete ate. Document types, nutrient names, and how they fit together.
keywords: [OpenSet, nutrition, food library, recipe, nutrition plan, nutrition execution, macros, nutrients]
---

# Nutrition

The **nutrition module** describes foods, recipes, nutrition plans, and what an athlete ate. It shares its core with the training module: the same document envelope, [value types](/docs/spec/value-types), [extensions](/docs/spec/extensions), [validator](/docs/tools/validator), and [TypeScript package](/docs/tools/typescript-types).

## Document types

| Type | Training counterpart | Holds | Since |
|------|----------------------|-------|-------|
| [`food_library`](/docs/spec/nutrition/food-library) | `exercise_library` | Foods: nutrients per 100 g or 100 ml, portions, allergens | 1.3 |
| [`recipe`](/docs/spec/nutrition/recipes) | `workout` | Ingredients, steps, and the rules that resize the recipe | 1.3 |
| [`nutrition_plan`](/docs/spec/nutrition/plans) | `program` | Targets, and optionally day types, meals, and a weekly schedule | 1.3 |
| [`nutrition_execution`](/docs/spec/nutrition/execution) | `workout_execution` | What an athlete ate and drank on one day | 1.4 |

The documents point to each other by id:

```
FOOD LIBRARY               foods
  RECIPE                   food_id + amount
    NUTRITION PLAN         targets, meals with recipe_id
      NUTRITION EXECUTION  foods eaten, plan_id, meal_id, recipe_id, food_id
```

You can use one without the others. A plan with targets only is a complete plan, and a day can be logged with no plan, no recipe, and no library.

## Quick example

A plan with two daily targets:

```json
{
  "openset_version": "1.4",
  "type": "nutrition_plan",
  "id": "simple_targets",
  "name": "Simple targets",
  "targets": [
    { "id": "calories", "goal": { "type": "fixed", "value": 2400, "unit": "kcal" } },
    { "id": "protein", "goal": { "type": "min", "value": 140, "unit": "g" } }
  ]
}
```

See [Examples](/docs/spec/examples#nutrition-examples) for a full document of each type.

## Nutrient names

One list names the nutrients of a food, the built-in targets of a plan, and the nutrient an ingredient scales with. It has the seven values of an EU nutrition label, plus fibre and water.

| Name | Unit | Meaning |
|------|------|---------|
| `calories` | kcal | Energy. Stored once, in kcal: kJ = kcal × 4.184 |
| `protein` | g | Protein |
| `carbs` | g | Available carbohydrate: sugars, starch, and polyols. Fibre is not part of it |
| `fat` | g | Total fat |
| `saturated_fat` | g | Saturated fatty acids. Part of `fat` |
| `sugars` | g | All mono- and disaccharides, without polyols. Part of `carbs` |
| `salt` | g | Salt equivalent: salt = sodium × 2.5. There is no sodium field |
| `fiber` | g | Dietary fibre. Not part of `carbs` |
| `water` | ml | Water that is drunk: plain water, or the water in a drink. The moisture in other food is not counted |

Some data counts fibre as part of carbohydrate, which is common on US labels. Subtract the fibre before you store `carbs`.

**A missing nutrient means unknown. `0` means zero.** This is true for a food in a library and for a food eaten.

## Ids and names

- The `id` of a food is snake_case and unique in its library, like the `id` of an exercise.
- Every other `id` is any string that is not empty, for example a UUID. It is unique where it is used: a target in its list, a day type in its plan, a meal in its day type.
- A name is a string, or a map of locale codes to strings: `{ "en": "White rice", "hr": "Bijela riža" }`.

## Not in the module

Body weights by date, sodium, kJ as a stored field, nutrients per portion, targets in percent of energy, and store or price lookup by barcode.
