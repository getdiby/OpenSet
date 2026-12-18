# OpenSet Examples

This directory contains example OpenSet documents demonstrating different use cases.

## Workout Examples

| File | Description | Key Features |
|------|-------------|--------------|
| `strength-upper-body.json` | Push/pull upper body workout | CIRCUIT, CLUSTER with groups, rest precedence |
| `strength-lower-body.json` | Squat & hinge focused workout | SEQUENTIAL, SUPERSET, RPE, per-side work |
| `conditioning-circuit.json` | Full body conditioning | AMRAP, FOR_TIME, TABATA, calories |
| `endurance-run.json` | Threshold running intervals | INTERVAL, pace, heart_rate, distance |
| `mixed-workout.json` | Strength + conditioning combo | EMOM, LADDER, 1RM testing |

## Program Example

| File | Description | Key Features |
|------|-------------|--------------|
| `full-program.json` | 4-week strength foundation | Multi-phase, progressive overload, SUPERSET |

## Workout Library Example

| File | Description | Key Features |
|------|-------------|--------------|
| `workout-library.json` | Reusable workout collection | workout_library type, tags, levels, library reference |
| `workout-execution.json` | One session of a library workout | workout_execution type, a completed, a partial and a skipped set, RPE, rest, feedback, media, source |

## Exercise Library Example

| File | Description | Key Features |
|------|-------------|--------------|
| `exercise-library-localized.json` | Two exercises, one in four languages | exercise_library type, `media.animations[]`, locale maps on `name` / `description` / `aliases` (1.2) |

## Nutrition Examples

The four documents work together: the recipe uses foods from the library, the plan uses the recipe, and the execution is one day on the plan.

| File | Description | Key Features |
|------|-------------|--------------|
| `food-library.json` | Five foods, one branded | food_library type, nutrients per 100 g and per 100 ml, `state`, portions in grams and in ml, allergens, `gtin` (1.3) |
| `recipe.json` | Chicken rice bowl | recipe type, `library` reference, `scales_with`, `limits`, `step`, localized steps (1.3) |
| `nutrition-plan.json` | Endurance plan with three day types | nutrition_plan type, g/kg targets, a switched-off target, meals with shares, weekly schedule (1.3); meal ids (1.4) |
| `nutrition-execution.json` | One rest day on the plan | nutrition_execution type, resolved targets, a meal from a recipe, an estimate from a photo, water typed in, a photo only (1.4) |

## Validating Examples

```bash
npx openset validate ./strength-upper-body.json --summary
```
