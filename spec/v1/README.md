# OpenSet Specification v1.4

This document provides a narrative overview of the OpenSet v1.0 specification.

## Philosophy

OpenSet models **what should be done, how it should feel, and under what constraints**. It is a prescription format first. Two optional execution documents record what was done: `workout_execution` and `nutrition_execution`. It does not model sensor data or real-time athlete behavior.

## Document Hierarchy

```
PROGRAM
  PHASE
    WORKOUT          <-- minimum valid standalone document
      BLOCK
        SERIES
          EXERCISE
            SET
```

A valid OpenSet document is either a standalone **workout**, a **program** containing phases and workouts, or a **workout_library** containing reusable workout definitions. An optional **workout execution** document type (`workout_execution`) records what was actually done for a workout instance (session + set-level actuals); see `workout-execution.schema.json` and the [Workout execution](https://openset.dev/docs/spec/workout-execution) spec.

## Schema type naming

In `openset.schema.json`:

| Type | Role |
|------|------|
| **Workout** | Workout payload (blocks, name, tags, optional `media`, etc.). Used as the shape of workouts inside a program (`Phase.workouts[]`) and as the base for the workout root document. |
| **WorkoutDocument** | Root document: a single workout file. Composes `Workout` with `openset_version`, `type: "workout"`, and `x_extensions`. |
| **ProgramDocument** | Root document: a program file. Contains `phases`, each with an array of `Workout`. May include optional `media` at the program level (same `videos` / `photos` shape as exercise and workout-library entries). |

Root documents are the two top-level shapes (`WorkoutDocument` \| `ProgramDocument`). The shared workout content is defined once as `Workout`.

## Execution Modes

Series-level field that defines how exercises flow:

| Mode | Description |
|------|-------------|
| `SEQUENTIAL` | Complete all sets of each exercise before moving on |
| `CIRCUIT` | Cycle through exercises, one set each, repeat |
| `SUPERSET` | Two exercises back to back with minimal rest |
| `AMRAP` | As many rounds as possible within a time window |
| `FOR_TIME` | Complete prescribed work as fast as possible |
| `INTERVAL` | Repeating work/rest structure |
| `TABATA` | 20s work / 10s rest, fixed protocol |
| `EMOM` | Every minute on the minute |
| `LADDER` | Ascending, descending, or pyramid scheme |
| `CLUSTER` | Sub-groups of exercises with internal rest |

## Set Dimensions

Each set declares a `dimensions` array listing the dimension names that define the set's prescription shape. Any combination of dimensions is valid — no fixed enum of types.

See `spec/v1/schema/dimensions.json` for the complete dimension vocabulary with allowed value types.

## Value Types

Every prescribed dimension uses one of six types:

| Type | Description | Example |
|------|-------------|---------|
| `fixed` | Exact target | `{ "type": "fixed", "value": 100, "unit": "kg" }` |
| `range` | Min/max bounds | `{ "type": "range", "min": 8, "max": 12, "unit": "kg" }` |
| `min` | At least this value | `{ "type": "min", "value": 30, "unit": "s" }` |
| `amrap` | As many as possible | `{ "type": "amrap" }` |
| `max` | Maximum effort | `{ "type": "max" }` |
| `any` | No target | `{ "type": "any" }` |

## Dimensions

Measurable axes of a set. See `spec/v1/schema/dimensions.json` for the complete list with allowed value types per dimension.

Key dimensions: `reps`, `load`, `duration`, `distance`, `height`, `pace`, `speed`, `power`, `heart_rate`, `heart_rate_zone`, `rpe`, `rir`, `calories`, `tempo`, `velocity`, `incline`, `sides`, `rounds`, `cadence`, `resistance`, `rest_after`.

## Extension Mechanism

Custom dimensions and exercises are supported via namespacing:

| Prefix | Usage |
|--------|-------|
| `x_` | Generic extension |
| `app_` | App-specific |
| reverse-DNS | Organization-specific |

Unknown fields with a valid namespace prefix produce a warning (W009). Unknown fields without a prefix produce an error (E013).

Recommended patterns:

- Use **`x_*`** for generic extensions that could reasonably be shared across apps (e.g. `x_status`, `x_load_strategy`, `x_resistance_band`, `x_load_components`).
- Use **`app_*`** for strictly app-specific fields that are unlikely to be reused elsewhere (e.g. `app_tracking_id`).
- Use **reverse-DNS prefixes** for organization-specific contracts you control across multiple apps (e.g. `com_myapp_custom_field`).
- Declare any namespaces you rely on in the document's `x_extensions` array so consumers can detect them up front and decide whether to interpret or ignore them.
- Consumers should be free to ignore unknown namespaced fields, but **should preserve them** when re-serializing documents to avoid losing extension data.

## Exercise Library

The canonical library (`openset-default`) ships with 50 broadly recognized exercises under MIT license. The library format is defined by `exercise-library.schema.json`. Third-party libraries must validate against this schema to claim OpenSet compatibility.

## Localized text

`name`, `description` and `aliases` each accept two forms. A plain string (or, for `aliases`, a plain
array) means one language and is what every 1.0 and 1.1 document uses. A map keyed by
[BCP 47](https://www.rfc-editor.org/info/bcp47) locale code carries several:

```json
"name": "Back Squat"
"name": { "en": "Back Squat", "hr": "Stražnji čučanj", "pt-BR": "Agachamento" }

"aliases": ["Squat", "Barbell Back Squat"]
"aliases": { "en": ["Squat", "Barbell Back Squat"], "hr": ["Čučanj"] }
```

Both forms stay valid, so nothing written before 1.2 needs changing. A map must carry at least one
locale; `en` is recommended, not required, and its absence is a warning. `@diby/openset-types`
exports `resolveText` and `resolveTextList`, which read either form: the exact locale, then the
language before the region (`pt-BR` falls back to `pt`), then `en`, then the first entry.

## Animations

`media` carries `animations[]` beside `photos[]` and `videos[]`. An animation is a looping
demonstration of the movement — a figure, not a filmed athlete — so it needs no language:

```json
"media": {
  "animations": [
    { "url": "https://…/back_squat/loop.png", "label": "loop", "format": "apng", "fps": 12, "loop": true }
  ]
}
```

`url` and `label` are required; `format`, `fps` and `loop` are optional hints for the player.

## Recommended muscle vocabulary

`target_muscles` and `synergist_muscles` are free text and stay that way — nothing here is enforced.
This is a shared vocabulary so two libraries that mean the same muscle write it the same way, in three
layers with one job each.

**Body part — 5.** `upper_body`, `lower_body`, `core`, `full_body`, `cardio`. Unchanged since 1.0.

**Muscle — 28.** What goes in `target_muscles` and `synergist_muscles`. The plain word is what an app
may show a reader; the group is the filter it belongs under.

| Term | Plain word | Group | Older words it covers |
| --- | --- | --- | --- |
| `pectoralis_major` | Chest | Chest | `chest`, `pectorals` |
| `pectoralis_clavicular` | Upper chest | Chest | `upper_chest`, `upper_pectorals` |
| `serratus_anterior` | Serratus | Chest | — |
| `latissimus_dorsi` | Lats | Back | `lats`, `back` |
| `rhomboids` | Upper back | Back | `rhomboids`, `upper_back`, `back` |
| `trapezius_mid` | Upper back | Back | `upper_back` |
| `trapezius_upper` | Traps | Back | `traps`, `upper_traps` |
| `deltoid_anterior` | Front delts | Shoulders | `anterior_deltoids`, `shoulders` |
| `deltoid_lateral` | Side delts | Shoulders | `lateral_deltoids`, `shoulders` |
| `deltoid_posterior` | Rear delts | Shoulders | `rear_deltoids`, `shoulders` |
| `biceps_brachii` | Biceps | Biceps | `biceps` |
| `brachialis` | Biceps | Biceps | — |
| `triceps_brachii` | Triceps | Triceps | `triceps` |
| `forearm_flexors` | Forearms | Forearms | `forearms` |
| `forearm_extensors` | Forearms | Forearms | `forearms` |
| `rectus_abdominis` | Abs | Core | `abs` |
| `obliques` | Obliques | Core | `obliques` |
| `transverse_abdominis` | Deep core | Core | `core` |
| `erector_spinae` | Lower back | Core | `lower_back`, `spinal_erectors` |
| `gluteus_maximus` | Glutes | Glutes | `glutes` |
| `gluteus_medius` | Glutes (side) | Glutes | — |
| `quadriceps` | Quads | Quads | `quads` |
| `hamstrings` | Hamstrings | Hamstrings | — |
| `gastrocnemius` | Calves | Calves | `calves` |
| `soleus` | Calves | Calves | `calves` |
| `adductors` | Inner thigh | Hips | `adductors` |
| `hip_flexors` | Hip flexors | Hips | — |
| `cardiovascular` | Cardio | Cardio | — |

An older word that named a region rather than a muscle — `shoulders`, `back`, `calves`, `forearms`,
`upper_back` — becomes every term on its row.

**Filter group — 13**, in display order: Chest · Back · Shoulders · Biceps · Triceps · Forearms ·
Core · Glutes · Quads · Hamstrings · Calves · Hips · Cardio. An exercise belongs to a group when any
of its muscles does.

`openset-default` keeps the words it already ships; the table says what each one maps to.

## Nutrition module

OpenSet is one shared core with two modules. The core is the envelope (`openset_version`, `type`, `x_`
extensions), the value objects and units in `value-types.json`, localized text, and the validator.
The training module is everything above. The nutrition module (1.3) has four document types,
built the same way:

| Type | Schema | Like | Holds |
| --- | --- | --- | --- |
| `food_library` | `food-library.schema.json` | `exercise_library` | Foods: nutrients per 100 g or 100 ml, portions, allergens |
| `recipe` | `recipe.schema.json` | `workout` | Ingredients (a `food_id` and an amount), steps, and the rules that resize it |
| `nutrition_plan` | `nutrition-plan.schema.json` | `program` | Targets, and optionally day types, meals and a weekly schedule |
| `nutrition_execution` (1.4) | `nutrition-execution.schema.json` | `workout_execution` | What an athlete ate and drank on one day |

`spec/v1/schema/nutrition.json` holds the vocabulary: nutrient names, allergen ids, food states,
meal types. The `id` of a food is snake_case and unique in its library, as the `id` of an exercise
is. Every other `id` is any string that is not empty, for example a UUID, and unique where it is
used: a recipe or a plan in the collection an app keeps it in, a target in its list, a day type in
its plan, a meal in its day type.

### Nutrient names

One list names the keys of a food's `nutrients`, the `id` of a built-in target, and `scales_with`.
These are the seven values of an EU nutrition label, plus fibre and water.

| Name | Unit | Meaning |
| --- | --- | --- |
| `calories` | kcal | Energy. Stored once, in kcal: kJ = kcal × 4.184 |
| `protein` | g | Protein |
| `carbs` | g | Available carbohydrate: sugars, starch and polyols. Fibre is not part of it |
| `fat` | g | Total fat |
| `saturated_fat` | g | Saturated fatty acids. Part of `fat` |
| `sugars` | g | All mono- and disaccharides, without polyols. Part of `carbs` |
| `salt` | g | Salt equivalent: salt = sodium × 2.5. There is no sodium field |
| `fiber` | g | Dietary fibre. Not part of `carbs` |
| `water` | ml | Water that is drunk: plain water, or the water in a drink. The moisture in other food is not counted |

Data that counts carbohydrate with fibre in it (common on US labels) must subtract the fibre first.

### Foods

```json
{
  "id": "rice_white_cooked",
  "name": { "en": "White rice, cooked" },
  "state": "cooked",
  "per": { "type": "fixed", "value": 100, "unit": "g" },
  "nutrients": { "calories": 130, "carbs": 28.2, "protein": 2.7, "fat": 0.3, "salt": 0 },
  "portions": [{ "name": "1 cup", "grams": 158 }],
  "allergens": []
}
```

- **`per`** is always 100 g or 100 ml. Nutrients are never stored per portion or per pack.
- **`nutrients`**: a missing key means unknown. `0` means zero. In a food per 100 g, `protein`,
  `carbs` and `fat` cannot add up to more than 100 g. A validator allows 101.5 g, because a label
  can round each of the three to a whole gram. A food per 100 ml is not checked: 100 ml can weigh
  more than 100 g, as syrup does.
- **`source`** says where the nutrient values come from: the `provider`, and the provider's own
  `id` of the food. It is optional, and it lets an app credit the provider and import again.
- **`state`** is `raw`, `cooked`, `dry` (before water is added: oats, pasta, powder) or `prepared`
  (made up as the pack says, or ready to eat). It is optional, so an app can show it next to the
  grams. The same food raw and cooked is two foods, because the nutrients per 100 g differ.
- **`portions`** name an amount of the food, for example 1 egg = 50 g or 1 glass = 250 ml. A
  portion has exactly one of `grams` or `ml`, and it is the unit of the food's `per`: `grams` for
  a food per 100 g, `ml` for a food per 100 ml.
- **`allergens`** use the 14 groups of EU Regulation 1169/2011, Annex II: `gluten`, `crustaceans`,
  `eggs`, `fish`, `peanuts`, `soybeans`, `milk`, `tree_nuts`, `celery`, `mustard`, `sesame`,
  `sulphites`, `lupin`, `molluscs`. Each entry has a `level`: `contains` or `may_contain`. No
  `allergens` key means not checked. An empty list means checked, none. A recipe stores no
  allergens: they are those of its foods.
- **A branded food** has a `brand`. It can add `general_food_id`, the general food in the same
  library it is a kind of, and one `gtin`: the barcode number, 8, 12, 13 or 14 digits with a valid
  GS1 check digit. A 12-, 13- or 14-digit number whose GTIN-13 form starts with an in-store
  prefix (02, 20–29) is valid but draws a warning, because it is not unique outside the store
  that printed it. An 8-digit number is not checked for this. Looking up a store or a price by
  barcode is outside OpenSet.

### Recipes

```json
{
  "openset_version": "1.3",
  "type": "recipe",
  "id": "chicken_rice_bowl",
  "name": "Chicken rice bowl",
  "library": { "id": "example-foods", "version": "1.0.0" },
  "servings": 1,
  "ingredients": [
    { "food_id": "rice_white_cooked", "scales_with": "carbs",
      "amount": { "type": "fixed", "value": 250, "unit": "g" },
      "limits": { "type": "range", "min": 100, "max": 600, "unit": "g" }, "step": 10 },
    { "food_id": "chicken_breast_raw", "amount": { "type": "fixed", "value": 150, "unit": "g" } }
  ]
}
```

- A recipe points to its food library with `library`, and to a food with `food_id`, the same way
  a workout points to an exercise library and an exercise.
- **`amount`** is a `fixed` value in the unit of the food's `per`. It is the edible weight in the
  state of the food: 250 g of `rice_white_cooked` is cooked rice. The amounts make `servings`
  servings.
- **`scales_with`** marks an ingredient that changes size to meet the meal target of one nutrient.
  The food must have a known value above 0 for that nutrient. **`limits`** (a `range`) and
  **`step`** (default 10) apply to the resized amount of one serving, in the unit of `amount`.
  They have no effect on an ingredient that is not marked.
- `name` and each entry of `steps` are localized text.

### Nutrition plans

A plan with `targets` only is a complete plan: the athlete eats freely and logs against the
targets. Day types, meals and recipes are optional depth on the same document type.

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
    { "id": "creatine", "name": "Creatine", "goal": { "type": "min", "value": 5, "unit": "g" } },
    { "id": "water", "enabled": false, "goal": { "type": "min", "value": 2500, "unit": "ml" } }
  ],
  "day_types": [
    { "id": "rest", "name": "Rest day",
      "targets": [
        { "id": "carbs", "per": "body_weight", "goal": { "type": "fixed", "value": 4, "unit": "g/kg" } }
      ],
      "meals": [
        { "id": "breakfast", "name": "Breakfast", "share": 0.26 },
        { "id": "lunch", "name": "Lunch", "share": 0.47, "options": [{ "recipe_id": "chicken_rice_bowl" }] },
        { "id": "dinner", "name": "Dinner", "share": 0.27 }
      ] }
  ],
  "schedule": { "mon": "rest" }
}
```

**Targets.** A target has an `id` and a `goal`.

- A built-in target has a nutrient name as its `id`, and its goal is in the unit of that nutrient.
  Any other `id` is a custom target: it needs a `name`, and its unit is free.
- `goal` is a `fixed`, `range` or `min` value object. "At most" is a `range` with `min` 0. `max` is
  not used: in OpenSet it means maximum effort. There are no targets in percent of energy.
- A nutrient in g can have its goal in `g/kg`. Such a target names its base with `per`. There is
  one base, `body_weight`: grams per kg of body weight. How an app stores body weights by
  date is outside the spec.
- `enabled: false` switches a target off and keeps it. The default is `true`.

**Calories.** A food keeps its own `calories` value. In a plan, a `calories` target is optional.
When it is not set and `protein`, `carbs` and `fat` all have targets, calories are computed from
them with 4, 4 and 9 kcal per g. When it is set, and all four goals are `fixed` values in kcal and
g, it should agree with the computed value: a difference of more than 5% of the calories target is
a warning. A goal in g/kg skips the check.

**Day types.** A day-type target replaces the top-level target with the same `id`. Every other
top-level target stays. `schedule` maps a weekday (`mon` … `sun`) to a day type the plan defines.
A day that is not in the schedule uses the top-level targets. The schedule is the default: an app
can choose a day's day type another way, for example from the training planned for that day.

**Meals.** A meal has one `share`, above 0 and at most 1. It is the meal's part of every target
of the day. The shares of a day type should add up to 1, to two decimal places; if not, a warning.
`options` lists the recipes the meal can be made of, each by `recipe_id`. The optional `id` (1.4)
lets a nutrition execution point at the meal.

**Note.** `note` is free text, the same field as on a workout.

### Resizing a recipe

A plan saves the rule, not the grams. This method turns a recipe into the amounts for one athlete
on one day. It is one pass, so the same input always gives the same amounts. Its input is the
recipe, its foods, the targets of the day, the share of the meal, and the body weight for the day.

For each nutrient that an ingredient is marked for with `scales_with`, when the day has an enabled
target for it:

1. **Day target.** A goal in g/kg × the body weight for the day. A goal in g stays as it is. A
   `range` goal uses its middle, a `min` goal its value.
2. **Meal target.** The day target × the meal's `share`.
3. **Fixed part.** The nutrient in all ingredients not marked for it, at their recipe amounts for
   one serving: `amount` ÷ `servings`. An unknown nutrient value counts as 0.
4. **Factor.** (meal target − fixed part) ÷ the nutrient in the marked ingredients, at their
   recipe amounts for one serving. Each marked ingredient = its amount for one serving × the
   factor, so marked ingredients keep their ratio.
5. **Limit and round.** For each marked ingredient: keep the amount inside its `limits` (the lower
   limit is 0 when it has none), round half up to a multiple of its `step`, then limit again if
   rounding left the range. An amount less than 10⁻⁹ of a step below a halfway point counts as
   halfway, so floating-point error cannot change the result. When the amount from step 4 was
   outside the limits, report the gap: the meal target minus the nutrient in the final amounts.
   Rounding alone reports no gap. If the fixed part is already above the meal target, the factor
   is negative, so the marked ingredients go to their lower limit, and the gap is reported. No
   other ingredient moves.
6. **Other nutrients.** They come from the final amounts. With two marked nutrients, each one is
   computed on its own from the recipe amounts, not from the result of the other.

A marked ingredient keeps its amount for one serving when its nutrient has no enabled target
written in the plan, or when the goal is in g/kg and there is no body weight for the day.
Computed calories are not a written target: they resize nothing.

Example: a rest day sets carbs to 4 g/kg, and the athlete weighs 60 kg, so the day target is
240 g. Lunch has a share of 0.47: 112.8 g. The recipe above has 250 g of cooked rice marked for
carbs (70.5 g of carbs) and no carbs in the chicken. The factor is 112.8 ÷ 70.5 = 1.6, and the
rice is 400 g. At 80 kg the same rule gives 533.3 g, rounded to 530 g.

`spec/v1/test-vectors/recipe-resize.json` holds inputs and expected amounts for these and the
edge cases. `@diby/openset-validator` exports `resizeRecipe`, the reference implementation that
the vectors run against.

### Nutrition executions

A `nutrition_execution` (1.4) is what one athlete ate and drank on one day. It is a snapshot:
names, nutrients and targets are copied in when they are logged. A later change to a food, a recipe
or a plan does not change the day.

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
    { "id": "e1", "meal_type": "lunch", "meal_id": "lunch", "recipe_id": "chicken_rice_bowl",
      "eaten_at": "2026-12-14T12:40:00+01:00",
      "foods": [
        { "food_id": "rice_white_cooked", "name": "White rice, cooked",
          "amount": { "type": "fixed", "value": 400, "unit": "g" },
          "nutrients": { "calories": 520, "carbs": 112.8, "protein": 10.8, "fat": 1.2 } }
      ] },
    { "id": "e2", "foods": [{ "nutrients": { "water": 500 } }] },
    { "id": "e3", "foods": [{ "nutrients": {}, "custom": { "creatine": { "value": 5, "unit": "g" } } }] },
    { "id": "e4", "meal_type": "dinner", "media": [{ "url": "https://example.com/dinner.jpg", "type": "photo" }] }
  ]
}
```

**The day.** `date` is the athlete's local day. Every entry belongs to that day, also one eaten
after midnight: the app or the athlete chooses the day, and `eaten_at` does not move it. `plan_ref`
names the plan and the day type the day followed.

**Targets of the day.** `targets` are the targets that applied, as the plan writes them, with every
g/kg goal resolved to g. `body_weight` is the weight that was used. A target that is switched off
is left out, and so is a g/kg target when there is no body weight. Computed calories are not a
written target: a reader computes them from these targets, as it does for a plan.

**Entries.** An entry is one thing logged: a meal, a drink, a supplement, or a number typed in.

- It has `foods`, a `note` or `media`, or more than one of them. A photo of a meal nobody has
  measured yet is an entry with `media` and no `foods`.
- `meal_type` is `breakfast`, `lunch`, `dinner` or `snack`. Any other meal has a `name` and no
  `meal_type`. An entry can have both.
- `eaten_at` is a date and time with the UTC offset of the athlete at that moment, so it also gives
  the time on the athlete's clock.
- `meal_id` is a meal of the day type that `plan_ref` names. `recipe_id` is the recipe it was made
  from. `foods` holds the amounts eaten, not the amounts planned.
- `source` says where the entry came from: the `provider`, and the provider's own `id` of it. It
  lets an app import again without a duplicate.

**Foods eaten.** `nutrients` uses the nutrient names above. The values are totals for the amount
eaten, not values per 100 g. A missing key means unknown, `0` means zero, and `{}` means nothing is
known. `amount` is the edible weight or volume, and `food_id` the library food it was logged from.
All three of `food_id`, `name` and `amount` are optional: 500 ml of water typed in is
`{ "nutrients": { "water": 500 } }`. `custom` holds amounts that count toward custom targets, by
target `id`, in the unit of the target. Such an amount has its own `name` when `targets` has no
target with that `id`. `estimated: true` marks a guess, for example from a photo.

**Totals.** The total of a day is the sum over all foods in all entries, for each nutrient and each
custom `id`. It is not stored. An unknown value adds nothing, so a total with unknown values in it
is a lower bound. The calories of a food are its own value: a reader does not compute them from the macros. An app that
logs protein, carbs and fat and wants the energy to count writes `calories` too.

### Not in the nutrition module

Body weights by date, sodium, kJ as a stored field, nutrients per portion, and targets in percent
of energy.

## Validation

The `@diby/openset-validator` package enforces 28 error rules and 20 warning rules. Errors make a document invalid. Warnings are informational.

See the [validator README](../../packages/validator/README.md) for the full rule reference.

## Interoperability and related formats

OpenSet can represent the same prescription intent as other workout and prescription formats. Conversion to and from these formats is out of scope of the core spec but is encouraged for implementers and tools (e.g. in the [tools/convert](../../tools/convert/) directory).

| Format | Domain | Notes |
|--------|--------|------|
| **Zwift (ZWO)** | Indoor cycling/running | XML; segment types (Warmup, SteadyState, IntervalsT, Ramp, etc.) map to OpenSet blocks/series/sets and execution modes. Power as %FTP or fixed W. |
| **ERG / MRC** | Cycling trainers | Text-based time + power (Watts or %FTP). Intervals map to OpenSet sets with `duration`, `power`, `rest_after`. |
| **FHIR Physical Activity IG** | Healthcare | CarePlan, ServiceRequest, Goal for high-level prescriptions (e.g. minutes/week). OpenSet can describe the detailed workout structure referenced by or embedded in FHIR workflows. |
| **Structured Workout Format (SWF)** | Cross-platform JSON | Sections, intervals, repeats with volume and intensity. OpenSet covers the same ideas with blocks, series, sets, and dimensions; conversion is straightforward. |
| **TCX / FIT** | Garmin, devices | Primarily recording/targets; OpenSet is prescription-first. Export from OpenSet to FIT/TCX for device use is a tooling concern. |

## Versioning

- `MAJOR.MINOR` semantic versioning
- Minor bumps: additive, backward compatible
- Major bumps: breaking, with migration guides
- All documents carry `openset_version`

| Version | Added |
| --- | --- |
| 1.0 | The specification |
| 1.1 | `media` on prescription documents |
| 1.2 | `media.animations[]`; `name` / `description` / `aliases` accept a locale map; recommended muscle vocabulary |
| 1.3 | The nutrition module: `food_library`, `recipe` and `nutrition_plan` documents; units `g`, `ml`, `g/kg`; the recipe resize method |
| 1.4 | `nutrition_execution`: what an athlete ate on one day; `id` on a planned meal; any string as the `id` of a recipe, plan, target or day type |

A validator accepts any minor version it knows and warns on one newer than itself, so a 1.0 document
keeps validating under a 1.4 validator, unchanged. A validator does not report fields it does not know
in a newer document. A JSON Schema file does: it describes its own version only.
