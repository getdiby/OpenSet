---
title: Nutrition Plans
description: Nutrition plan document type. Daily targets in grams or g/kg, day types such as rest and training days, meals with shares, and a weekly schedule.
keywords: [OpenSet, nutrition plan, nutrition_plan, targets, macros, g/kg, day types, meals, schedule]
---

# Nutrition plans

A nutrition plan says what an athlete should eat in a day. A plan with `targets` only is complete: the athlete eats freely and logs against the targets. Day types, meals, and recipes add depth to the same document.

## Document format

```json
{
  "openset_version": "1.4",
  "type": "nutrition_plan",
  "id": "endurance_base",
  "name": "Endurance base",
  "targets": [
    { "id": "protein", "per": "body_weight", "goal": { "type": "fixed", "value": 1.8, "unit": "g/kg" } },
    { "id": "carbs", "per": "body_weight", "goal": { "type": "fixed", "value": 5, "unit": "g/kg" } },
    { "id": "sugars", "goal": { "type": "range", "min": 0, "max": 60, "unit": "g" } },
    { "id": "creatine", "name": "Creatine", "goal": { "type": "min", "value": 5, "unit": "g" } }
  ],
  "day_types": [
    {
      "id": "rest",
      "name": "Rest day",
      "targets": [
        { "id": "carbs", "per": "body_weight", "goal": { "type": "fixed", "value": 4, "unit": "g/kg" } }
      ],
      "meals": [
        { "id": "breakfast", "name": "Breakfast", "share": 0.26 },
        { "id": "lunch", "name": "Lunch", "share": 0.47, "options": [{ "recipe_id": "chicken_rice_bowl" }] },
        { "id": "dinner", "name": "Dinner", "share": 0.27 }
      ]
    }
  ],
  "schedule": { "mon": "rest" }
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `openset_version` | Yes | Spec version (e.g. `"1.4"`) |
| `type` | Yes | Must be `"nutrition_plan"` |
| `id` | Yes | Plan id |
| `name` | Yes | Plan name |
| `targets` | Yes | The [targets](#targets) of every day |
| `day_types` | No | Kinds of day with their own targets and meals, see [Day types](#day-types) |
| `schedule` | No | Weekday (`mon` … `sun`) to the `id` of a day type |
| `note` | No | Free text |

## Targets

| Field | Required | Description |
|-------|----------|-------------|
| `id` | Yes | A [nutrient name](/docs/spec/nutrition#nutrient-names), or the id of a custom target |
| `goal` | Yes | A `fixed`, `range`, or `min` [value](/docs/spec/value-types) with a unit |
| `name` | Custom targets | Name of a custom target |
| `per` | g/kg goals | Must be `"body_weight"` |
| `enabled` | No | `false` switches the target off and keeps it. Default `true` |

- **Built-in target.** Its `id` is a nutrient name, and its goal is in the unit of that nutrient.
- **Custom target.** Any other `id`, such as `creatine`. It needs a `name`, and its unit is free.
- **At most.** Use a `range` with `min` 0. The value type `max` is not used here: in OpenSet it means maximum effort.
- **Per kg of body weight.** A nutrient in g can have its goal in `g/kg`, together with `"per": "body_weight"`. How an app stores body weights by date is outside the spec.

There are no targets in percent of energy.

### Calories

A `calories` target is optional. When it is not set, and `protein`, `carbs`, and `fat` all have targets, calories are computed from them with 4, 4, and 9 kcal per g.

When it is set, it should agree with the computed value. A difference of more than 5% gives a warning. The check runs only when all four goals are `fixed` values in kcal and g.

## Day types

A day type is a kind of day, such as a rest day or a long run. It has an `id`, a `name`, and optionally `targets` and `meals`.

A day-type target **replaces** the plan's target with the same `id`. Every other target of the plan stays. In the example above, a rest day has 4 g/kg of carbs, and keeps the protein, sugars, and creatine targets.

`schedule` is the default week. A day that is not in it uses the plan's own targets. An app can choose the day type another way, for example from the training planned for that day.

## Meals

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Meal name |
| `share` | Yes | The meal's part of every target of the day, above 0 and at most 1 |
| `id` | No | Lets a [nutrition execution](/docs/spec/nutrition/execution) point to the meal (since 1.4) |
| `options` | No | The recipes the meal can be made of, each as `{ "recipe_id": "…" }` |

The shares of a day type should add up to 1. If they do not, the validator gives a warning. The share sets how much of a recipe the athlete gets, see [Resizing a recipe](/docs/spec/nutrition/recipes#resizing-a-recipe).

## Schema

[`nutrition-plan.schema.json`](https://github.com/getdiby/openset/blob/main/spec/v1/schema/nutrition-plan.schema.json)
