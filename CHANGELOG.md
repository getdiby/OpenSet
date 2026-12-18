# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.4.0] - 2026-12-18

### Added

- **`nutrition_execution`** (`nutrition-execution.schema.json`): what an athlete ate and drank on one day. It is to `nutrition_plan` what `workout_execution` is to a workout. Each entry holds the foods eaten with the nutrients for that amount, a note, or a photo. The targets of the day are copied in, with every g/kg goal resolved to grams.
- `id` on a planned meal, optional, so that an entry can point at it.
- `meal_types` in `nutrition.json`: `breakfast`, `lunch`, `dinner`, `snack`.
- Validation path for the new type. Warnings `W017` (`meal_id` without a day type), `W018` (a food eaten that is not in the provided library), `W019` (macros above the amount eaten, the sign of values per 100 g), `W020` (a custom amount that nothing names). `E019`, `E021`, `E023` and `E026` cover it too.
- `@diby/openset-types` exports `NutritionExecution`, `NutritionEntry`, `EatenFood`, `CustomAmount`, `ResolvedTarget`, `MealType`, `NutritionEntrySource` and `Nutrients`.
- `examples/nutrition-execution.json`, one day on the example plan, and `examples/workout-execution.json`, one session of a library workout.

### Changed

- The `id` of a recipe, a plan, a target and a day type is any string that is not empty. 1.3 asked for snake_case, which a UUID is not. A food `id` stays snake_case.
- In a nutrition document the validator now reports a missing or malformed `openset_version`, and a field it does not know. The JSON Schemas already rejected both. It does not report unknown fields in a document newer than itself, so a later minor version can add fields.
- The `library` of a recipe needs an `id`.
- `water` is defined: water that is drunk. The moisture in other food is not counted.

### Fixed

- `validate()` had no path for `workout_execution`: every such document was reported as a workout missing its `blocks`. It is now checked against what `workout-execution.schema.json` asks for, and `validate(document, { library })` warns about an unknown `exercise_id` (`W003`).
- `workout-execution.schema.json` had `x_extensions` outside `properties`, so a strict JSON Schema validator could not load it. It is now an array of strings, as in the other schemas.

### Unchanged

- Every rule for workouts, programs and libraries, and their schemas.

### Published packages

- `@diby/openset-types@1.4.0`
- `@diby/openset-validator@1.4.0`
- `@diby/openset-codegen@1.4.0` (version alignment; no codegen change)

## [1.3.0] - 2026-12-18

### Added

- **The nutrition module.** OpenSet is now one shared core with a training module and a nutrition module. Three new document types, each with its own schema: `food_library` (`food-library.schema.json`), `recipe` (`recipe.schema.json`) and `nutrition_plan` (`nutrition-plan.schema.json`). A plan with targets only is valid; day types, meals and recipes are optional depth. A food's portion is in `grams` or in `ml`, the unit of the food, and its `source` says where its values come from.
- **Nutrition vocabulary** in `spec/v1/schema/nutrition.json`: nine nutrient names with a unit and a one-line meaning (`calories`, `protein`, `carbs`, `fat`, `saturated_fat`, `sugars`, `salt`, `fiber`, `water`), the 14 EU allergen groups with the levels `contains` and `may_contain`, and four food states.
- **Units** `g`, `ml` and `g/kg` in `value-types.json`.
- **The recipe resize method**, normative text in `spec/v1/README.md`: an ingredient marked with `scales_with` changes size to meet a meal target, inside its `limits`, rounded to its `step`. `spec/v1/test-vectors/recipe-resize.json` holds 16 cases with expected amounts, and `@diby/openset-validator` exports `resizeRecipe`, the reference implementation they run against.
- **Validation paths for the three types.** `validate(recipe, { foodLibrary })` also checks a recipe against its foods. Error rules `E019`–`E030`: nutrient names, schedule day types, custom target names, g/kg and `per`, target units, allergens, `gtin` check digit, ingredient units, unknown `food_id`, a marked ingredient with nothing to scale, a portion in the wrong unit, macros above 100 g in 100 g of food. Warnings `W013` (in-store `gtin` prefix), `W014` (`calories` target more than 5% from its macros), `W015` (meal shares do not add up to 1), `W016` (`general_food_id` leaves the library).
- `@diby/openset-types` exports `FoodLibrary`, `Food`, `Recipe`, `Ingredient`, `NutritionPlan`, `NutritionTarget`, `DayType`, `Meal`, `NutrientName`, `AllergenId` and the smaller types they use.
- `examples/food-library.json`, `examples/recipe.json` and `examples/nutrition-plan.json`, which work together.

### Changed

- The README title is "OpenSet: an open standard for training and nutrition data".
- The validator knows version 1.3.

### Unchanged

- Every training schema, example and rule. A 1.0, 1.1 or 1.2 document validates as before.

### Published packages

None. 1.3.0 was not published to npm. Its content is in the 1.4.0 packages.

## [1.2.0] - 2026-09-12

### Added

- **`media.animations[]`** on exercises, workout-library entries and prescription documents, beside `photos` and `videos`. An animation is a looping demonstration of the movement: `url` and `label` required, `format`, `fps` and `loop` optional.
- **Localized text.** `name`, `description` and `aliases` accept either the plain form or a map keyed by BCP 47 locale code. Both forms are valid, so no existing document changes. `@diby/openset-types` exports `LocalizedText`, `LocalizedTextList`, `resolveText` and `resolveTextList`, which read either form and fall back from `pt-BR` to `pt` to `en`.
- **A validation path for `exercise_library` documents.** `validate()` had none: a library fell through to the prescription checks and was reported as a workout missing its `blocks`. It now checks required fields, snake_case and unique ids, the shape of every localized field, and whether `progressions` / `regressions` / `variations` resolve inside the library.
- Error rules `E016` (localized field has the wrong shape), `E017` (locale map with no entries), `E018` (key that is not a language tag); warnings `W011` (locale map without `en`), `W012` (easier / harder / similar link that leaves the library).
- `examples/exercise-library-localized.json` — two exercises, one carrying animations and four languages.
- A recommended muscle vocabulary in `spec/v1/README.md`: 5 body parts, 28 muscle terms and 13 filter groups, with the older word each term covers. Documented, not enforced — `target_muscles` and `synergist_muscles` stay free text.

### Changed

- `exercise-library.schema.json` and `workout-library.schema.json` pinned `openset_version` to the literal `"1.0"`, so a 1.1 or 1.2 library could not declare its own version. Both now accept `^1\.[0-9]+$`, matching the other schemas.
- The validator knows versions 1.0, 1.1 and 1.2; a 1.1 document no longer draws the `W010` "newer than this validator" warning.
- Rebuilt the canonical `openset-default` exercise library around 50 broadly recognized starter exercises and updated example documents, docs, and codegen fixtures to match. *(Committed in March, released here.)*
- Validator `W003` library-membership warnings now run only when a library is explicitly provided via `validate(document, { library })`. *(Committed in March, released here.)*

### Unchanged

- `spec/v1/libraries/openset-default.json` keeps its 50 exercises and their existing muscle words. The vocabulary table above is a mapping, not a migration.

### Published packages

- `@diby/openset-types@1.2.0`
- `@diby/openset-validator@1.2.0`
- `@diby/openset-codegen@1.2.0`

## [1.1.0] - 2025-03-22

### Added

- Prescription `workout` and `program` documents: optional `media` field (`videos` / `photos`), same structure as exercise and workout-library entries (`openset.schema.json`, TypeScript types, codegen builders).

### Changed

- **npm package name:** fluent builder is published as `@diby/openset-codegen` (formerly `@openset/codegen`, which could not be published without an `@openset` org on npm). Update installs and imports accordingly.

### Published packages

- `@diby/openset-types@1.1.0`
- `@diby/openset-codegen@1.1.0`
- `@diby/openset-validator@1.1.0` (version alignment; no validator logic change for `media`)

## [1.0.0] - 2026-02-20

### Added

- OpenSet v1.0 specification
- Document types: `workout`, `program`, `workout_library`
- JSON Schemas: `openset.schema.json`, `exercise-library.schema.json`, `workout-library.schema.json`
- Vocabulary files: 21 dimensions, 6 value types
- Canonical exercise library with 50 exercises (`openset-default.json`)
- `@diby/openset-types` — TypeScript type definitions
- `@diby/openset-validator` — CLI and programmatic validator
  - 15 error rules (E001–E015)
  - 10 warning rules (W001–W010)
- `@diby/openset-codegen` — Fluent TypeScript builder for documents
- 7 example documents (strength, conditioning, endurance, mixed, program, workout library)
- LLM conversion prompt for unstructured text to OpenSet JSON
- Docusaurus documentation website
