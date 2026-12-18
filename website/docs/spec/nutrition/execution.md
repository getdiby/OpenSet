---
title: Nutrition Execution
description: Nutrition execution document type. What an athlete ate and drank on one day — meals, drinks, supplements, photos, and the targets that applied.
keywords: [OpenSet, nutrition execution, nutrition_execution, food log, meal log, food diary]
---

# Nutrition execution

A nutrition execution records **what one athlete ate and drank on one day**. It is the counterpart of a [workout execution](/docs/spec/workout-execution).

It is a **snapshot**. Names, nutrients, and targets are copied in when they are logged, so a later change to a food, a recipe, or a plan does not change the day.

## Document format

```json
{
  "openset_version": "1.4",
  "type": "nutrition_execution",
  "execution_id": "0b7c2f3e-5a1d-4c8e-9f60-2d4b6a8c0e12",
  "date": "2026-12-14",
  "plan_ref": { "plan_id": "endurance_base", "day_type_id": "rest" },
  "body_weight": { "type": "fixed", "value": 60, "unit": "kg" },
  "targets": [
    { "id": "carbs", "goal": { "type": "fixed", "value": 240, "unit": "g" } },
    { "id": "creatine", "name": "Creatine", "goal": { "type": "min", "value": 5, "unit": "g" } }
  ],
  "library": { "id": "example-foods", "version": "1.0.0" },
  "entries": [
    {
      "id": "e1",
      "meal_type": "lunch",
      "meal_id": "lunch",
      "recipe_id": "chicken_rice_bowl",
      "eaten_at": "2026-12-14T12:40:00+01:00",
      "foods": [
        {
          "food_id": "rice_white_cooked",
          "name": "White rice, cooked",
          "amount": { "type": "fixed", "value": 400, "unit": "g" },
          "nutrients": { "calories": 520, "carbs": 112.8, "protein": 10.8, "fat": 1.2 }
        }
      ]
    },
    { "id": "e2", "foods": [{ "nutrients": { "water": 500 } }] },
    { "id": "e3", "foods": [{ "nutrients": {}, "custom": { "creatine": { "value": 5, "unit": "g" } } }] },
    { "id": "e4", "meal_type": "dinner", "media": [{ "url": "https://example.com/dinner.jpg", "type": "photo" }] }
  ]
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `openset_version` | Yes | Spec version (e.g. `"1.4"`) |
| `type` | Yes | Must be `"nutrition_execution"` |
| `execution_id` | Yes | Unique id of this day (e.g. a UUID) |
| `date` | Yes | The athlete's local day, as `YYYY-MM-DD` |
| `entries` | Yes | What was logged, see [Entries](#entries). Can be empty |
| `plan_ref` | No | The plan (`plan_id`) and the day type (`day_type_id`) the day followed |
| `targets` | No | The targets that applied, see [Targets of the day](#targets-of-the-day) |
| `body_weight` | No | The body weight, in kg, that resolved the g/kg targets |
| `library` | No | The [food library](/docs/spec/nutrition/food-library) the `food_id` values are in |

Every entry belongs to `date`, also one eaten after midnight. The app or the athlete chooses the day, and `eaten_at` does not move it.

## Targets of the day

`targets` are the targets of the plan as they applied on this day:

- Every g/kg goal is resolved to g. At 60 kg, 4 g/kg of carbs is written as 240 g.
- A target that is switched off is left out. So is a g/kg target when there is no body weight.
- Computed calories are not written. A reader computes them, as it does for a [plan](/docs/spec/nutrition/plans#calories).

## Entries

An entry is one thing logged: a meal, a drink, a supplement, or a number typed in. It has an `id` and at least one of `foods`, `note`, or `media`.

| Field | Required | Description |
|-------|----------|-------------|
| `id` | Yes | Unique within the day |
| `foods` | One of the three | The [foods eaten](#foods-eaten) |
| `note` | One of the three | Free text |
| `media` | One of the three | Photos or videos. A photo of a meal nobody has measured yet is an entry with `media` and no `foods` |
| `meal_type` | No | `breakfast` \| `lunch` \| `dinner` \| `snack` |
| `name` | No | Name of the meal. Use it when no `meal_type` fits |
| `eaten_at` | No | Date and time with the UTC offset of the athlete at that moment, so it also gives the time on the athlete's clock |
| `meal_id` | No | The planned meal, in the day type that `plan_ref` names |
| `recipe_id` | No | The recipe it was made from. `foods` holds the amounts eaten, not the amounts planned |
| `source` | No | Where the entry came from: the `provider`, and the provider's own `id` of it. It lets an app import again without a duplicate |

## Foods eaten

| Field | Required | Description |
|-------|----------|-------------|
| `nutrients` | Yes | **Totals for the amount eaten**, not per 100 g. `{}` means nothing is known |
| `food_id` | No | The library food it was logged from |
| `name` | No | Food name at the time it was logged |
| `amount` | No | Edible weight or volume, in g or ml |
| `custom` | No | Amounts that count toward custom targets, by target `id` |
| `estimated` | No | `true` marks a guess, for example from a photo |

Only `nutrients` is required, so 500 ml of water typed in is `{ "nutrients": { "water": 500 } }`.

A `custom` amount has a `value` in the unit of the target. Give it its own `name` when `targets` has no target with that `id`:

```json
"custom": {
  "creatine": { "value": 5, "unit": "g" },
  "caffeine": { "name": "Caffeine", "value": 80, "unit": "mg" }
}
```

## Totals

The total of a day is the sum over all foods in all entries, for each nutrient and each custom `id`. It is **not stored**.

- An unknown value adds nothing, so a total with unknown values in it is a lower bound.
- The calories of a food are its own value. A reader does not compute them from protein, carbs, and fat. An app that logs the three and wants the energy to count writes `calories` too.

## Schema

[`nutrition-execution.schema.json`](https://github.com/getdiby/openset/blob/main/spec/v1/schema/nutrition-execution.schema.json)
