---
title: Validator
description: CLI and programmatic validator for OpenSet documents. Install via npm, validate JSON files and get errors and warnings.
keywords: [OpenSet, validator, CLI, validation]
---

# @diby/openset-validator

A comprehensive validator for OpenSet documents, available as both a CLI tool and a programmatic API.

## Installation

```bash
npm install @diby/openset-validator
```

## CLI Usage

```bash
npx openset validate <file> [options]
```

### Options

| Flag | Description |
|------|-------------|
| `--summary` | Show document summary (counts of blocks, series, exercises, sets) |
| `--verbose` | Show all details including passing checks |
| `--json` | Output results as JSON |

### Example Output

```
openset_version: 1.0
type: workout
2 blocks, 4 series, 12 exercises, 31 sets

ERRORS (1):
  E003  blocks[0].series[1].exercises[0].sets[2]
        dimensions declares "reps" but field is missing from set

WARNINGS (2):
  W003  blocks[1].series[0].exercises[2]
        exercise_id "chest_press" not found in the provided library

Result: INVALID
```

## Programmatic API

```typescript
import { validate } from '@diby/openset-validator';

const document = {
  openset_version: '1.0',
  type: 'workout',
  blocks: [/* ... */]
};

const result = validate(document);

console.log(result.valid);    // true or false
console.log(result.errors);   // ValidationMessage[]
console.log(result.warnings); // ValidationMessage[]
```

By default, the validator checks structure and semantics only. If you also want `exercise_id` membership checks, pass a library explicitly.

### Options

```typescript
const result = validate(document, {
  library: customExerciseLibrary  // Enable exercise_id membership checks for this library
});
```

For nutrition documents, pass a food library. It enables the checks of a [recipe](/docs/spec/nutrition/recipes) against its foods, and warns about a `food_id` of a [nutrition execution](/docs/spec/nutrition/execution) that is not in it:

```typescript
const result = validate(recipe, {
  foodLibrary: myFoodLibrary
});
```

The package also exports `resizeRecipe`, see [Resizing a recipe](/docs/spec/nutrition/recipes#resizing-a-recipe).

## Validation Rules

### Errors

| Code | Description |
|------|-------------|
| E001 | Unknown dimension name in dimensions array |
| ~~E002~~ | _Removed_ |
| E003 | Dimension declared in dimensions array but missing from set |
| ~~E004~~ | _Removed_ |
| E005 | Invalid value type for dimension |
| E006 | Range min must be less than max |
| E007 | Invalid value type used on dimension |
| E008 | sides value must be 1 or 2 |
| E009 | heart_rate_zone must be 1-5 |
| E010 | rpe must be 1-10 |
| E011 | group only valid in CLUSTER execution mode |
| E012 | Conflicting dimensions on same set (e.g. pace + speed) |
| E013 | Unknown dimension without a valid namespace prefix |
| E014 | Unsupported major version |
| E015 | Extension field has invalid value (must be a ValueObject) |
| E016 | A text field must be a string, or a map of locale code to string |
| E017 | A locale map must have at least one entry |
| E018 | A locale map key must be a BCP 47 tag such as `en` or `pt-BR` |

#### Nutrition

| Code | Description |
|------|-------------|
| E019 | A nutrient key or `scales_with` is not a nutrient name |
| E020 | `schedule` uses a day type the plan does not define |
| E021 | A custom target has no `name` |
| E022 | A g/kg goal and `per: "body_weight"` must go together |
| E023 | A built-in target has its goal in the wrong unit |
| E024 | Unknown allergen `id`, or `level` is not `contains` or `may_contain` |
| E025 | `gtin` must be 8, 12, 13 or 14 digits with a valid GS1 check digit |
| E026 | Units do not match: an ingredient `amount` and its food, `limits` and `amount`, or a `custom` amount and its target |
| E027 | `food_id` not found in provided food library |
| E028 | The food of an ingredient with `scales_with` has no known value above 0 for that nutrient (needs a food library) |
| E029 | A portion is not in the unit of its food |
| E030 | `protein`, `carbs` and `fat` add up to more than 100 g in 100 g of food (1.5 g of rounding is allowed) |

### Warnings

| Code | Description |
|------|-------------|
| W001 | Set rest_after overrides series rest |
| W002 | rest_after on non-last exercise in a CLUSTER group |
| W003 | exercise_id not found in provided library |
| W004 | Exercise has no exercise_id and no name |
| W005 | CLUSTER mode but no group fields |
| W006 | Workout has no date field |
| W007 | Load is a range but rpe is absent |
| W008 | Uneven set counts in non-SEQUENTIAL series |
| W009 | Extension field detected |
| W010 | Document minor version newer than validator minor version |
| W011 | A locale map has no `en` entry |
| W012 | `progressions`, `regressions` or `variations` name an exercise that is not in the library |

#### Nutrition

| Code | Description |
|------|-------------|
| W013 | `gtin` starts with an in-store prefix (02, 20–29) |
| W014 | `calories` target more than 5% away from what its protein, carbs and fat targets add up to |
| W015 | Meal shares of a day type do not add up to 1 |
| W016 | `general_food_id` is not a food in the library |
| W017 | An entry has a `meal_id`, but `plan_ref` has no `day_type_id` |
| W018 | `food_id` of a food eaten not found in provided food library |
| W019 | `protein`, `carbs` and `fat` of a food eaten add up to more than its amount |
| W020 | A `custom` amount has no `name`, and no target with its id is in `targets` |

## Version Handling

The validator checks `openset_version` on every document:

- **Same major, same or older minor** (e.g. `1.0`) — validates normally
- **Same major, newer minor** (e.g. `1.1`) — validates with **W010** warning, continues checking all rules
- **Different major** (e.g. `2.0`) — **E014** error, stops validation immediately

This ensures forward compatibility: a v1.0 validator can still validate v1.1 documents (with a warning about potentially unvalidated features), while rejecting incompatible major versions.

## Supported Document Types

The validator supports all OpenSet document types:

- `workout` — Standalone workout documents
- `program` — Multi-phase training programs
- `exercise_library` — Exercise definition collections
- `workout_library` — Reusable workout template collections
- `workout_execution` — What was done in one workout
- `food_library` — Food collections
- `recipe` — Ingredients, steps, and resize rules
- `nutrition_plan` — Targets, day types, meals, and a weekly schedule
- `nutrition_execution` — What an athlete ate on one day

For workout library documents, inner workouts are validated using the same rules as standalone workouts. W006 ("Workout has no date") is suppressed for library workouts since they are templates without a scheduled date.
