# OpenSet: an open standard for training and nutrition data

[npm @diby/openset-types](https://www.npmjs.com/package/@diby/openset-types)
[npm @diby/openset-validator](https://www.npmjs.com/package/@diby/openset-validator)
[npm @diby/openset-codegen](https://www.npmjs.com/package/@diby/openset-codegen)
[License: MIT](./LICENSE)

An open, sport-agnostic standard for representing structured training and nutrition data — workouts, programs, foods, recipes and nutrition plans — as machine-readable JSON.

## What is OpenSet?

OpenSet is a JSON-based data standard for describing training workouts across any sport or physical activity. It defines a strict vocabulary for how workouts are structured — from high-level programs down to individual sets and their prescribed dimensions — so that coaches, athletes, and software tools can exchange training data without ambiguity.

## Layout

OpenSet is one shared core with two modules.

| Part | Holds | Schemas in `spec/v1/schema/` |
| --- | --- | --- |
| **Core** | The envelope (`openset_version`, `type`, `x_` extensions), value objects and units, localized text | `value-types.json`, `dimensions.json` |
| **Training** | Workouts, programs, exercise and workout libraries, workout executions | `openset.schema.json`, `exercise-library.schema.json`, `workout-library.schema.json`, `workout-execution.schema.json` |
| **Nutrition** | Food libraries, recipes, nutrition plans (1.3), nutrition executions (1.4) | `food-library.schema.json`, `recipe.schema.json`, `nutrition-plan.schema.json`, `nutrition-execution.schema.json`, `nutrition.json` |

Both modules share one validator and one types package. The [specification](./spec/v1/README.md) describes each module.

## Quick Start

### Validate a document

```bash
npx @diby/openset-validator validate ./my-workout.json --summary
```

### Use TypeScript types

```bash
npm install @diby/openset-types
```

```typescript
import type { Workout, Set, Exercise } from '@diby/openset-types';
```

### Validate programmatically

```bash
npm install @diby/openset-validator
```

```typescript
import { validate } from '@diby/openset-validator';

const result = validate(myDocument);
// { valid: true, errors: [], warnings: [] }
```

## Minimal Example

```json
{
  "openset_version": "1.0",
  "type": "workout",
  "name": "Upper Body",
  "date": "2026-02-19",
  "blocks": [
    {
      "name": "Main Work",
      "series": [
        {
          "execution_mode": "SUPERSET",
          "rounds": { "type": "fixed", "value": 3 },
          "rest_after": { "type": "fixed", "value": 90, "unit": "s" },
          "exercises": [
            {
              "exercise_id": "bench_press",
              "sets": [
                { "dimensions": ["reps", "load"], "reps": { "type": "fixed", "value": 8 }, "load": { "type": "fixed", "value": 80, "unit": "kg" } },
                { "dimensions": ["reps", "load"], "reps": { "type": "fixed", "value": 8 }, "load": { "type": "fixed", "value": 80, "unit": "kg" } },
                { "dimensions": ["reps", "load"], "reps": { "type": "fixed", "value": 8 }, "load": { "type": "fixed", "value": 80, "unit": "kg" } }
              ]
            },
            {
              "exercise_id": "pull_up",
              "sets": [
                { "dimensions": ["reps"], "reps": { "type": "fixed", "value": 10 } },
                { "dimensions": ["reps"], "reps": { "type": "fixed", "value": 10 } },
                { "dimensions": ["reps"], "reps": { "type": "fixed", "value": 10 } }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

## Project Structure

```
openset/
├── spec/v1/                    # Specification files
│   ├── schema/                 # JSON Schemas and vocabulary
│   ├── libraries/              # Canonical exercise library
│   ├── test-vectors/           # Inputs and expected results for normative methods
│   └── types/                  # TypeScript type definitions
├── packages/
│   ├── typescript-types/       # @diby/openset-types npm package
│   └── validator/              # @diby/openset-validator npm package
├── examples/                   # Example OpenSet documents
├── tools/convert/              # LLM conversion prompt
└── website/                    # Documentation website
```

## Core Concepts

**Data Hierarchy:** `Program > Phase > Workout > Block > Series > Exercise > Set`

**Document types:** `workout`, `program`, `exercise_library`, `workout_library`, `workout_execution` (training); `food_library`, `recipe`, `nutrition_plan`, `nutrition_execution` (nutrition)

**Workout** is the minimum valid standalone document.

**Execution Modes** define how exercises in a series flow: `SEQUENTIAL`, `CIRCUIT`, `SUPERSET`, `AMRAP`, `FOR_TIME`, `INTERVAL`, `TABATA`, `EMOM`, `LADDER`, `CLUSTER`.

**Set Dimensions** define the measurable axes of each set. The `dimensions` array declares which dimensions are required (e.g., `["reps", "load"]`), and any other known dimension can be added freely.

**Nutrition** mirrors training: a food is to a recipe what an exercise is to a workout, and a nutrition plan is to recipes what a program is to workouts. A plan with targets only is valid; day types, meals and recipes add depth. A recipe saves the rule, not the grams: one written method resizes it for an athlete's targets and body weight.

**Value Types** describe how targets are prescribed: `fixed` (exact), `range` (min/max), `min` (at least), `amrap` (as many as possible), `max` (maximum effort), `any` (no target).

## Packages


| Package                                              | Description                             |
| ---------------------------------------------------- | --------------------------------------- |
| `[@diby/openset-types](./packages/typescript-types)` | TypeScript type definitions             |
| `[@diby/openset-validator](./packages/validator)`    | CLI and programmatic validator          |
| `[@diby/openset-codegen](./packages/codegen)`        | Fluent TypeScript builder for documents |


## Publishing packages

These packages are published to npm under the `@diby` scope. You need npm publish access.

### @diby/openset-types

```bash
# from repo root
npm run test -w @diby/openset-types
npm run build -w @diby/openset-types

# bump version (choose patch/minor/major)
npm version patch -w @diby/openset-types

# publish
npm publish -w @diby/openset-types --access public
```

If you are publishing a prerelease, use `npm version prerelease -w <package>` and add `--tag next` to `npm publish`.

### @diby/openset-codegen

Same pattern: use `-w @diby/openset-codegen` for `test`, `build`, `version`, and `publish`.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on adding exercises, proposing new dimensions, and contributing to the spec. A list of contributors is in [CONTRIBUTORS.md](./CONTRIBUTORS.md).

## Contact

For general questions, partnerships, or community inquiries, email `hello@openset.dev`.

For security vulnerabilities, see [SECURITY.md](./SECURITY.md) and use `security@openset.dev`.

## License

[MIT](./LICENSE)