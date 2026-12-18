# @diby/openset-validator

Validator for [OpenSet](https://github.com/getdiby/openset) training workout and program documents.

Validates documents against the OpenSet v1.0 specification, checking both structural correctness and semantic rules.

## Installation

```bash
npm install @diby/openset-validator
```

## Programmatic API

```typescript
import { validate } from '@diby/openset-validator';

const result = validate(document);

// result shape:
// {
//   valid: boolean;
//   errors: ValidationMessage[];
//   warnings: ValidationMessage[];
// }

// ValidationMessage shape:
// {
//   code: string;          // e.g. "E003"
//   level: 'error' | 'warn';
//   path: string;          // JSON path, e.g. "blocks[0].series[0].exercises[1].sets[0]"
//   message: string;       // Human-readable description
// }
```

To enable `exercise_id` membership checks, pass a library explicitly:

```typescript
const result = validate(document, {
  library: myExerciseLibrary,
});
```

To check a recipe against its foods (every `food_id` exists, units match, a marked ingredient has a value to scale with), pass the food library. A nutrition execution takes it too, and warns about a `food_id` that is not in it:

```typescript
const result = validate(recipe, {
  foodLibrary: myFoodLibrary,
});
```

`resizeRecipe` is the reference implementation of the recipe resize method in the spec. It takes a recipe, its foods, the targets of the day, the meal's share and the body weight for the day, and returns the amounts for one serving. Pass documents that are valid: it does not check them.

```typescript
import { resizeRecipe } from '@diby/openset-validator';

const { amounts, gaps } = resizeRecipe({ recipe, foods, targets, share: 0.47, body_weight: 60 });
```

## CLI

```bash
# Validate a file
npx openset validate ./my-workout.json

# Validate with structural summary
npx openset validate ./my-workout.json --summary

# Validate with verbose output
npx openset validate ./my-workout.json --verbose

# Output as JSON
npx openset validate ./my-workout.json --json
```

## Validation Rules

### Errors (invalid document)

| Code | Rule |
|------|------|
| E001 | Each entry in the `dimensions` array must be a known dimension name |
| E003 | Every dimension listed in the `dimensions` array must have a corresponding field on the set |
| E005 | Value object type must be valid (fixed, range, min, amrap, max, any) |
| E006 | Range min must be less than max |
| E007 | Dimension must use allowed value types |
| E008 | `sides` must be 1 or 2 |
| E009 | `heart_rate_zone` must be 1-5 |
| E010 | `rpe` must be 1-10 |
| E011 | `group` only valid in CLUSTER mode |
| E012 | Mutually exclusive dimensions (pace+speed, heart_rate+heart_rate_zone) |
| E013 | Unknown dimension without valid namespace prefix |
| E014 | Unsupported major `openset_version` |
| E015 | Extension field has invalid value shape (must be a valid ValueObject) |
| E016 | A text field must be a string, or a map of locale code to string |
| E017 | A locale map must have at least one entry |
| E018 | A locale map key must be a BCP 47 tag such as `en` or `pt-BR` |
| E019 | Nutrient keys of a food, of a food eaten, and `scales_with` must be nutrient names |
| E020 | `schedule` must use day types the plan defines |
| E021 | A custom target (its `id` is not a nutrient name) must have a `name` |
| E022 | A g/kg goal and `per: "body_weight"` go together |
| E023 | A built-in target must have its goal in the unit of its nutrient |
| E024 | Allergen `id` must be one of the 14 groups, `level` must be `contains` or `may_contain` |
| E025 | `gtin` must be 8, 12, 13 or 14 digits with a valid GS1 check digit |
| E026 | Ingredient `amount` must be in the unit of the food's `per`, `limits` in the unit of `amount`, and a `custom` amount in the unit of its target |
| E027 | `food_id` not in the provided food library |
| E028 | A marked ingredient's food has no known value above 0 for its nutrient (needs a food library) |
| E029 | A portion must be in the unit of its food: `grams` for a food per 100 g, `ml` for a food per 100 ml |
| E030 | `protein`, `carbs` and `fat` add up to more than 100 g in 100 g of food (1.5 g of rounding is allowed) |

### Warnings (valid but suspicious)

| Code | Rule |
|------|------|
| W001 | rest_after at both SET and SERIES level |
| W002 | rest_after in group on non-last exercise |
| W003 | exercise_id not in provided library |
| W004 | No exercise_id and no name |
| W005 | CLUSTER mode but no group fields |
| W006 | No date field on workout |
| W007 | Load range without rpe |
| W008 | Uneven set counts in non-SEQUENTIAL series |
| W009 | Unknown namespaced extension field |
| W010 | Document minor version newer than validator minor version |
| W011 | A locale map has no `en` entry |
| W012 | `progressions`, `regressions` or `variations` name an exercise that is not in the library |
| W013 | `gtin` starts with an in-store prefix (02, 20–29) |
| W014 | `calories` target more than 5% away from what its protein, carbs and fat targets add up to |
| W015 | Meal shares of a day type do not add up to 1 |
| W016 | `general_food_id` is not a food in the library |
| W017 | An entry has a `meal_id`, but `plan_ref` has no `day_type_id` to find the meal in |
| W018 | A food eaten has a `food_id` that is not in the provided food library |
| W019 | `protein`, `carbs` and `fat` of a food eaten add up to more than its amount in g (1.5 g of rounding per 100 g is allowed, and at least 1.5 g) |
| W020 | A `custom` amount has no `name`, and no target with its id is in `targets` |

## License

MIT
