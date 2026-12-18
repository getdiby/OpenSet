---
title: Food Library
description: Food library document type. Nutrients per 100 g or 100 ml, portions, allergens, food state, and branded foods with a barcode.
keywords: [OpenSet, food library, food_library, nutrients, allergens, portions, gtin, barcode]
---

# Food library

A food library is a flat collection of foods. [Recipes](/docs/spec/nutrition/recipes) and [nutrition executions](/docs/spec/nutrition/execution) point to a food by its `id`, the same way a workout points to an exercise.

## Document format

```json
{
  "openset_version": "1.3",
  "type": "food_library",
  "id": "example-foods",
  "name": "Example Foods",
  "version": "1.0.0",
  "provider": "example",
  "license": "CC0-1.0",
  "foods": [
    {
      "id": "rice_white_cooked",
      "name": { "en": "White rice, cooked" },
      "state": "cooked",
      "per": { "type": "fixed", "value": 100, "unit": "g" },
      "nutrients": { "calories": 130, "carbs": 28.2, "protein": 2.7, "fat": 0.3, "salt": 0 },
      "portions": [{ "name": "1 cup", "grams": 158 }],
      "allergens": []
    }
  ]
}
```

All fields of the document are required, and `foods` has at least one food.

## Food

| Field | Required | Description |
|-------|----------|-------------|
| `id` | Yes | Unique snake_case id within the library |
| `name` | Yes | Food name |
| `per` | Yes | The amount the nutrients are for: always 100 g or 100 ml |
| `nutrients` | Yes | Values by [nutrient name](/docs/spec/nutrition#nutrient-names), per 100 g or 100 ml |
| `state` | No | `raw` \| `cooked` \| `dry` \| `prepared` |
| `portions` | No | Named amounts, such as 1 egg = 50 g |
| `allergens` | No | Allergens of the food, see [Allergens](#allergens) |
| `source` | No | Where the nutrient values come from: the `provider`, and the provider's own `id` of the food |
| `tags` | No | Searchable tags |
| `brand` | No | Brand name, see [Branded foods](#branded-foods) |
| `general_food_id` | No | The general food in the same library that a branded food is a kind of |
| `gtin` | No | Barcode number of a branded food |

### Nutrients

Nutrients are always per 100 g or 100 ml, never per portion or per pack. A missing key means unknown, and `0` means zero.

In a food per 100 g, `protein`, `carbs`, and `fat` cannot add up to more than 100 g. The validator allows 101.5 g, because a label can round each of the three. A food per 100 ml is not checked: 100 ml of syrup weighs more than 100 g.

### State

The same food raw and cooked is **two foods**, because the nutrients per 100 g differ. `state` lets an app show which one it is:

- `raw` — before cooking
- `cooked` — after cooking
- `dry` — before water is added: oats, pasta, powder
- `prepared` — made up as the pack says, or ready to eat

### Portions

A portion has a `name` and exactly one of `grams` or `ml`. It is the unit of the food's `per`: `grams` for a food per 100 g, `ml` for a food per 100 ml.

```json
"portions": [{ "name": "1 glass", "ml": 250 }]
```

### Allergens

Each entry has an `id` and a `level`, `contains` or `may_contain`:

```json
"allergens": [{ "id": "milk", "level": "contains" }]
```

The ids are the 14 groups of EU Regulation 1169/2011, Annex II: `gluten`, `crustaceans`, `eggs`, `fish`, `peanuts`, `soybeans`, `milk`, `tree_nuts`, `celery`, `mustard`, `sesame`, `sulphites`, `lupin`, `molluscs`.

**No `allergens` field means not checked. An empty list means checked, and there are none.** Show the two differently in an app. A recipe stores no allergens: they are those of its foods.

### Branded foods

A branded food has a `brand`. It can also have a `general_food_id` and one `gtin`:

```json
{
  "id": "example_brand_rice_pouch",
  "name": "Example Brand cooked rice, 250 g pouch",
  "brand": "Example Brand",
  "general_food_id": "rice_white_cooked",
  "gtin": "1234567890128",
  "per": { "type": "fixed", "value": 100, "unit": "g" },
  "nutrients": { "calories": 140, "carbs": 30, "protein": 3, "fat": 0.9 }
}
```

`gtin` has 8, 12, 13, or 14 digits with a valid GS1 check digit. An in-store number (its GTIN-13 form starts with 02 or 20–29) is valid but gives a warning, because it is not unique outside the store that printed it. Looking up a store or a price by barcode is outside OpenSet.

## Schema

[`food-library.schema.json`](https://github.com/getdiby/openset/blob/main/spec/v1/schema/food-library.schema.json)
