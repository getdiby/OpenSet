import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { validate } from '../src/index.js';
import { isValidGtin } from '../src/rules/nutrition.js';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf-8'));
const codes = (messages: { code: string }[]) => messages.map(m => m.code);

function food(extra: any = {}) {
  return {
    id: 'rice_white_cooked',
    name: 'White rice, cooked',
    per: { type: 'fixed', value: 100, unit: 'g' },
    nutrients: { calories: 130, carbs: 28.2, protein: 2.7, fat: 0.3 },
    ...extra,
  };
}

function foodLibrary(foods: any[] = [food()]) {
  return {
    openset_version: '1.3',
    type: 'food_library',
    id: 'test-foods',
    name: 'Test Foods',
    version: '1.0.0',
    provider: 'test',
    license: 'MIT',
    foods,
  };
}

function ingredient(extra: any = {}) {
  return { food_id: 'rice_white_cooked', amount: { type: 'fixed', value: 250, unit: 'g' }, ...extra };
}

function recipe(ingredients: any[] = [ingredient()], extra: any = {}) {
  return { openset_version: '1.3', type: 'recipe', id: 'rice_bowl', name: 'Rice bowl', servings: 1, ingredients, ...extra };
}

function plan(extra: any = {}) {
  return { openset_version: '1.3', type: 'nutrition_plan', id: 'base', name: 'Base', targets: [], ...extra };
}

const grams = (value: number) => ({ type: 'fixed', value, unit: 'g' });

describe('1.3 — the version and the three nutrition document types', () => {
  it('knows version 1.3', () => {
    expect(codes(validate(foodLibrary()).warnings)).not.toContain('W010');
  });

  it('accepts a minimal food library, recipe and plan', () => {
    for (const doc of [foodLibrary(), recipe(), plan()]) {
      const result = validate(doc);
      expect(result.errors).toEqual([]);
      expect(result.valid).toBe(true);
    }
  });

  it('accepts a plan with targets only — the "macros only" plan', () => {
    const result = validate(plan({
      targets: [
        { id: 'calories', goal: { type: 'fixed', value: 2200, unit: 'kcal' } },
        { id: 'protein', goal: grams(130) },
        { id: 'carbs', goal: grams(240) },
        { id: 'fat', goal: grams(70) },
      ],
    }));
    expect(result.valid).toBe(true);
    expect(result.warnings).toEqual([]);
  });

  it('errors on missing required fields and duplicate ids', () => {
    expect(validate(foodLibrary([])).valid).toBe(false);
    expect(validate(recipe([])).valid).toBe(false);
    expect(validate(recipe([ingredient()], { servings: 0 })).valid).toBe(false);
    expect(validate({ ...plan(), targets: undefined }).valid).toBe(false);
    const dup = validate(foodLibrary([food(), food()]));
    expect(dup.errors.some(e => e.message.includes('Duplicate food id'))).toBe(true);
  });

  it('errors when "per" is not 100 g or 100 ml', () => {
    expect(validate(foodLibrary([food({ per: { type: 'fixed', value: 1, unit: 'g' } })])).valid).toBe(false);
    expect(validate(foodLibrary([food({ per: { type: 'fixed', value: 100, unit: 'ml' } })])).valid).toBe(true);
  });
});

describe('optional fields — a value of the wrong type is an error, not an empty field', () => {
  const day = (extra: any) => plan({ day_types: [{ id: 'rest', name: 'Rest', ...extra }] });

  it.each([
    ['foods[0].allergens', foodLibrary([food({ allergens: 'milk' })])],
    ['foods[0].portions', foodLibrary([food({ portions: {} })])],
    ['foods[0].tags', foodLibrary([food({ tags: 'grain' })])],
    ['foods[0].tags[0]', foodLibrary([food({ tags: [1] })])],
    ['foods[0].brand', foodLibrary([food({ brand: 1 })])],
    ['foods[0].general_food_id', foodLibrary([food({ brand: 'Example', general_food_id: 1 })])],
    ['library', recipe(undefined, { library: 'example-foods' })],
    ['library.version', recipe(undefined, { library: { id: 'example-foods', version: 1 } })],
    ['steps', recipe(undefined, { steps: 'Cook the rice' })],
    ['tags', recipe(undefined, { tags: null })],
    ['day_types', plan({ day_types: {} })],
    ['day_types[0].targets', day({ targets: {} })],
    ['day_types[0].meals', day({ meals: 'Lunch' })],
    ['day_types[0].meals[0].options', day({ meals: [{ name: 'Lunch', share: 1, options: 'rice_bowl' }] })],
    ['schedule', plan({ schedule: ['rest'] })],
    ['note', plan({ note: 1 })],
  ])('%s', (path, doc) => {
    expect(validate(doc).errors.map(e => [e.code, e.path])).toEqual([['SCHEMA', path]]);
  });
});

describe('E019 — nutrient names come from one list', () => {
  it('errors on an unknown nutrient key in a food', () => {
    const result = validate(foodLibrary([food({ nutrients: { sodium: 0.4 } })]));
    expect(codes(result.errors)).toContain('E019');
  });

  it('errors on an unknown scales_with', () => {
    const result = validate(recipe([ingredient({ scales_with: 'carbohydrate' })]));
    expect(codes(result.errors)).toContain('E019');
  });

  it('does not take an Object.prototype key for a nutrient name', () => {
    expect(codes(validate(foodLibrary([food({ nutrients: { toString: 5 } })])).errors)).toEqual(['E019']);
    expect(codes(validate(recipe([ingredient({ scales_with: 'constructor' })])).errors)).toEqual(['E019']);
    const custom = validate(plan({ targets: [{ id: 'constructor', name: 'X', goal: grams(1) }] }));
    expect(custom.valid).toBe(true);
  });

  it('treats a missing nutrient as unknown and 0 as zero — both valid', () => {
    const result = validate(foodLibrary([food({ nutrients: { salt: 0 } })]));
    expect(result.valid).toBe(true);
  });
});

describe('E020 — the schedule uses only day types the plan defines', () => {
  const dayTypes = [{ id: 'rest', name: 'Rest day' }];

  it('errors on an undefined day type', () => {
    const result = validate(plan({ day_types: dayTypes, schedule: { mon: 'rest', tue: 'hard' } }));
    expect(codes(result.errors)).toEqual(['E020']);
  });

  it('passes when every day type is defined', () => {
    expect(validate(plan({ day_types: dayTypes, schedule: { mon: 'rest' } })).valid).toBe(true);
  });

  it('errors on a key that is not a weekday', () => {
    expect(validate(plan({ day_types: dayTypes, schedule: { monday: 'rest' } })).valid).toBe(false);
  });
});

describe('E021, E022, E023 — targets', () => {
  const withTarget = (target: any) => validate(plan({ targets: [target] }));

  it('E021: a custom target needs a name', () => {
    expect(codes(withTarget({ id: 'caffeine', goal: { type: 'range', min: 0, max: 400, unit: 'mg' } }).errors)).toEqual(['E021']);
    expect(withTarget({ id: 'caffeine', name: 'Caffeine', goal: { type: 'range', min: 0, max: 400, unit: 'mg' } }).valid).toBe(true);
  });

  it('E022: a g/kg goal needs per: body_weight, and per needs a g/kg goal', () => {
    expect(codes(withTarget({ id: 'carbs', goal: { type: 'fixed', value: 4, unit: 'g/kg' } }).errors)).toEqual(['E022']);
    expect(codes(withTarget({ id: 'carbs', per: 'body_weight', goal: grams(240) }).errors)).toEqual(['E022']);
    expect(withTarget({ id: 'carbs', per: 'body_weight', goal: { type: 'fixed', value: 4, unit: 'g/kg' } }).valid).toBe(true);
  });

  it('E023: a built-in target uses the unit of its nutrient', () => {
    expect(codes(withTarget({ id: 'protein', goal: { type: 'fixed', value: 130, unit: 'kcal' } }).errors)).toEqual(['E023']);
    expect(codes(withTarget({ id: 'water', goal: { type: 'min', value: 2.5, unit: 'l' } }).errors)).toEqual(['E023']);
    expect(withTarget({ id: 'water', goal: { type: 'min', value: 2500, unit: 'ml' } }).valid).toBe(true);
  });

  it('allows fixed, range and min goals only — max means maximum effort', () => {
    expect(withTarget({ id: 'sugars', goal: { type: 'range', min: 0, max: 60, unit: 'g' } }).valid).toBe(true);
    expect(withTarget({ id: 'sugars', goal: { type: 'max' } }).valid).toBe(false);
    expect(codes(withTarget({ id: 'sugars', goal: { type: 'range', min: 60, max: 0, unit: 'g' } }).errors)).toEqual(['E006']);
  });

  it('checks day-type targets the same way', () => {
    const result = validate(plan({
      day_types: [{ id: 'rest', name: 'Rest day', targets: [{ id: 'carbs', goal: { type: 'fixed', value: 4, unit: 'g/kg' } }] }],
    }));
    expect(codes(result.errors)).toEqual(['E022']);
  });
});

describe('E024 — allergens', () => {
  it('errors on an id or a level outside the lists', () => {
    expect(codes(validate(foodLibrary([food({ allergens: [{ id: 'nuts', level: 'contains' }] })])).errors)).toEqual(['E024']);
    expect(codes(validate(foodLibrary([food({ allergens: [{ id: 'milk', level: 'traces' }] })])).errors)).toEqual(['E024']);
  });

  it('accepts an empty list (checked, none) and a missing key (not checked)', () => {
    expect(validate(foodLibrary([food({ allergens: [] })])).valid).toBe(true);
    expect(validate(foodLibrary([food({ allergens: [{ id: 'tree_nuts', level: 'may_contain' }] })])).valid).toBe(true);
  });
});

describe('E029 — a portion is in the unit of its food', () => {
  const perGram = (portion: any) => validate(foodLibrary([food({ portions: [portion] })]));
  const perMl = (portion: any) => validate(foodLibrary([food({ per: { type: 'fixed', value: 100, unit: 'ml' }, portions: [portion] })]));

  it('accepts grams for a food per 100 g and ml for a food per 100 ml', () => {
    expect(perGram({ name: '1 cup', grams: 158 }).errors).toEqual([]);
    expect(perMl({ name: '1 glass', ml: 250 }).errors).toEqual([]);
  });

  it('E029: errors on the other unit', () => {
    expect(codes(perGram({ name: '1 cup', ml: 240 }).errors)).toEqual(['E029']);
    expect(codes(perMl({ name: '1 glass', grams: 258 }).errors)).toEqual(['E029']);
  });

  it('errors on both, on neither, and on 0', () => {
    expect(perGram({ name: '1 cup', grams: 158, ml: 240 }).valid).toBe(false);
    expect(perGram({ name: '1 cup' }).valid).toBe(false);
    expect(perMl({ name: '1 glass', ml: 0 }).valid).toBe(false);
  });
});

describe('E030 — macros fit in 100 g of food', () => {
  const macros = (protein: number, carbs: number, fat: number, extra: any = {}) =>
    codes(validate(foodLibrary([food({ nutrients: { protein, carbs, fat }, ...extra })])).errors);

  it('accepts 100 g, and 101.5 g from three rounded label values', () => {
    expect(macros(0, 0, 100)).toEqual([]);
    expect(macros(33.8, 33.9, 33.8)).toEqual([]);
  });

  it('E030: errors above that', () => {
    expect(macros(34, 34, 33.6)).toEqual(['E030']);
    expect(macros(250, 0, 0)).toEqual(['E030']);
  });

  it('does not check a food per 100 ml: 100 ml of syrup weighs more than 100 g', () => {
    expect(macros(0, 115, 0, { per: { type: 'fixed', value: 100, unit: 'ml' } })).toEqual([]);
  });
});

describe('food source', () => {
  it('takes a provider, with or without its id of the food', () => {
    for (const source of [{ provider: 'Label' }, { provider: 'USDA FoodData Central', id: '171413' }]) {
      expect(validate(foodLibrary([food({ source })])).errors).toEqual([]);
    }
  });

  it('errors without a provider, in the validator and in the schema', () => {
    const check = new Ajv2020().compile(read('spec/v1/schema/food-library.schema.json'));
    for (const source of ['USDA', {}, { id: '171413' }, { provider: 1 }, { provider: 'USDA FoodData Central', id: 171413 }]) {
      const doc = foodLibrary([food({ source })]);
      expect(codes(validate(doc).errors)).toEqual(['SCHEMA']);
      expect(check(doc)).toBe(false);
    }
  });
});

describe('E025, W013 — gtin', () => {
  const branded = (gtin: string) => validate(foodLibrary([food({ brand: 'Example Brand', gtin })]));

  it('checks the length and the GS1 check digit', () => {
    for (const gtin of ['96385074', '036000291452', '1234567890128', '3851234567893', '10012345678902']) {
      expect(isValidGtin(gtin), gtin).toBe(true);
    }
    for (const gtin of ['1234567890123', '123456789', '12345678901', 'ABCDEFGH', 1234567890128]) {
      expect(isValidGtin(gtin), String(gtin)).toBe(false);
    }
  });

  it('E025: errors on a wrong check digit', () => {
    expect(codes(branded('1234567890123').errors)).toEqual(['E025']);
    expect(branded('1234567890128').valid).toBe(true);
  });

  it('W013: warns on an in-store prefix, and stays valid', () => {
    for (const gtin of ['2012345678903', '0212345678909', '212345678909']) {
      const result = branded(gtin);
      expect(result.valid, gtin).toBe(true);
      expect(codes(result.warnings), gtin).toEqual(['W013']);
    }
    expect(branded('1234567890128').warnings).toEqual([]);
  });

  it('keeps gtin and general_food_id for branded foods', () => {
    expect(validate(foodLibrary([food({ gtin: '1234567890128' })])).valid).toBe(false);
  });

  it('W016: warns when general_food_id leaves the library', () => {
    const result = validate(foodLibrary([food({ brand: 'Example Brand', general_food_id: 'rice' })]));
    expect(codes(result.warnings)).toEqual(['W016']);
    expect(result.valid).toBe(true);
  });
});

describe('E026, E027, E028 — a recipe against its food library', () => {
  const library = foodLibrary([
    food(),
    food({ id: 'olive_oil', nutrients: { fat: 100, carbs: 0 } }),
    food({ id: 'egg_raw', nutrients: { protein: 12.6 } }),
    food({ id: 'milk_whole', per: { type: 'fixed', value: 100, unit: 'ml' } }),
  ]) as any;
  const check = (ingredients: any[]) => validate(recipe(ingredients), { foodLibrary: library });

  it('passes when every food resolves', () => {
    expect(check([ingredient({ scales_with: 'carbs' }), ingredient({ food_id: 'olive_oil' })]).errors).toEqual([]);
  });

  it('E026: the amount is in the unit of the food', () => {
    expect(codes(check([ingredient({ food_id: 'milk_whole' })]).errors)).toEqual(['E026']);
    expect(check([ingredient({ food_id: 'milk_whole', amount: { type: 'fixed', value: 200, unit: 'ml' } })]).valid).toBe(true);
  });

  it('E026: limits are in the unit of the amount — with or without a library', () => {
    const result = validate(recipe([ingredient({ scales_with: 'carbs', limits: { type: 'range', min: 100, max: 600, unit: 'ml' } })]));
    expect(codes(result.errors)).toEqual(['E026']);
  });

  it('E027: every food_id exists in the library', () => {
    expect(codes(check([ingredient({ food_id: 'quinoa_cooked' })]).errors)).toEqual(['E027']);
  });

  it('E028: a marked food has a known value above 0 for its nutrient', () => {
    expect(codes(check([ingredient({ food_id: 'olive_oil', scales_with: 'carbs' })]).errors)).toEqual(['E028']);
    expect(codes(check([ingredient({ food_id: 'egg_raw', scales_with: 'carbs' })]).errors)).toEqual(['E028']);
  });

  it('skips the library checks when no library is given', () => {
    expect(validate(recipe([ingredient({ food_id: 'quinoa_cooked', scales_with: 'carbs' })])).valid).toBe(true);
  });
});

describe('W014 — a calories target against its macros', () => {
  const macros = (calories: number, extra: any[] = []) => plan({
    targets: [
      { id: 'calories', goal: { type: 'fixed', value: calories, unit: 'kcal' } },
      { id: 'protein', goal: grams(130) },
      { id: 'carbs', goal: grams(240) },
      { id: 'fat', goal: grams(70) },
      ...extra,
    ],
  });

  it('does not warn inside 5%: the macros give 2110 kcal, 4% under 2200', () => {
    expect(validate(macros(2200)).warnings).toEqual([]);
  });

  it('warns outside 5%', () => {
    expect(codes(validate(macros(2500)).warnings)).toEqual(['W014']);
    expect(validate(macros(2500)).valid).toBe(true);
  });

  it('skips the check when a macro goal is in g/kg, missing, or switched off', () => {
    const perKg = plan({
      targets: [
        { id: 'calories', goal: { type: 'fixed', value: 2500, unit: 'kcal' } },
        { id: 'protein', per: 'body_weight', goal: { type: 'fixed', value: 1.8, unit: 'g/kg' } },
        { id: 'carbs', goal: grams(240) },
        { id: 'fat', goal: grams(70) },
      ],
    });
    expect(validate(perKg).warnings).toEqual([]);
    expect(validate(plan({ targets: [{ id: 'calories', goal: { type: 'fixed', value: 2500, unit: 'kcal' } }] })).warnings).toEqual([]);
    const off = macros(2500);
    off.targets[0].enabled = false;
    expect(validate(off).warnings).toEqual([]);
  });

  it('checks a day type with its targets in place of the top-level ones', () => {
    const result = validate({
      ...macros(2200),
      day_types: [{ id: 'hard', name: 'Hard day', targets: [{ id: 'carbs', goal: grams(400) }] }],
    });
    expect(result.warnings.map(w => w.path)).toEqual(['day_types[0].targets']);
  });
});

describe('W015 — meal shares add up to 1', () => {
  const meals = (...shares: number[]) => plan({
    day_types: [{ id: 'rest', name: 'Rest day', meals: shares.map((share, i) => ({ name: `Meal ${i + 1}`, share })) }],
  });

  it('passes on 0.26 + 0.47 + 0.27 and on three thirds', () => {
    expect(validate(meals(0.26, 0.47, 0.27)).warnings).toEqual([]);
    expect(validate(meals(0.333, 0.333, 0.334)).warnings).toEqual([]);
  });

  it('warns when they do not', () => {
    const result = validate(meals(0.47));
    expect(codes(result.warnings)).toEqual(['W015']);
    expect(result.valid).toBe(true);
  });

  it('errors on a share outside 0–1', () => {
    expect(validate(meals(1.2)).valid).toBe(false);
    expect(validate(meals(0)).valid).toBe(false);
  });
});

describe('examples — the three nutrition documents work together', () => {
  const foods = read('examples/food-library.json');
  const recipeDoc = read('examples/recipe.json');
  const planDoc = read('examples/nutrition-plan.json');

  it('each validates with no errors and no warnings', () => {
    for (const result of [validate(foods), validate(recipeDoc, { foodLibrary: foods }), validate(planDoc)]) {
      expect(result.errors).toEqual([]);
      expect(result.warnings).toEqual([]);
    }
  });

  it('the recipe points at the library, and the plan at the recipe', () => {
    expect(recipeDoc.library.id).toBe(foods.id);
    const recipeIds = planDoc.day_types.flatMap((d: any) => (d.meals ?? []).flatMap((m: any) => (m.options ?? []).map((o: any) => o.recipe_id)));
    expect(recipeIds).toEqual([recipeDoc.id]);
  });

  it('each matches its JSON Schema', () => {
    const ajv = new Ajv2020({ allErrors: true });
    for (const [schemaFile, doc] of [
      ['food-library', foods],
      ['recipe', recipeDoc],
      ['nutrition-plan', planDoc],
    ] as const) {
      const check = ajv.compile(read(`spec/v1/schema/${schemaFile}.schema.json`));
      expect(check(doc), JSON.stringify(check.errors)).toBe(true);
    }
  });

  it('the plan schema rejects what the validator rejects', () => {
    const check = new Ajv2020().compile(read('spec/v1/schema/nutrition-plan.schema.json'));
    const withTarget = (target: any) => check(plan({ targets: [target] }));
    expect(withTarget({ id: 'carbs', goal: { type: 'fixed', value: 4, unit: 'g/kg' } })).toBe(false);
    expect(withTarget({ id: 'carbs', per: 'body_weight', goal: grams(240) })).toBe(false);
    expect(withTarget({ id: 'caffeine', goal: { type: 'range', min: 0, max: 400, unit: 'mg' } })).toBe(false);
    expect(withTarget({ id: 'protein', goal: { type: 'fixed', value: 130, unit: 'kcal' } })).toBe(false);
    expect(withTarget({ id: 'carbs', per: 'body_weight', goal: { type: 'fixed', value: 4, unit: 'g/kg' } })).toBe(true);
    expect(check(plan({ note: 'Guidance.' }))).toBe(true);
    expect(check(plan({ notes: 'Guidance.' }))).toBe(false);
  });

  it('the food schema takes exactly one of grams or ml, in the unit of per', () => {
    const check = new Ajv2020().compile(read('spec/v1/schema/food-library.schema.json'));
    const ml = { per: { type: 'fixed', value: 100, unit: 'ml' } };
    const withPortion = (portion: any, extra: any = {}) => check(foodLibrary([food({ ...extra, portions: [portion] })]));
    expect(withPortion({ name: '1 cup', grams: 158 })).toBe(true);
    expect(withPortion({ name: '1 glass', ml: 250 }, ml)).toBe(true);
    expect(withPortion({ name: '1 cup', ml: 240 })).toBe(false);
    expect(withPortion({ name: '1 glass', grams: 258 }, ml)).toBe(false);
    expect(withPortion({ name: '1 cup', grams: 158, ml: 240 })).toBe(false);
    expect(withPortion({ name: '1 cup' })).toBe(false);
  });
});

// === 1.4 ===

function eaten(extra: any = {}) {
  return { name: 'Rice', amount: grams(200), nutrients: { calories: 260, carbs: 56.4, protein: 5.4, fat: 0.6 }, ...extra };
}

function entry(extra: any = {}) {
  return { id: 'e1', foods: [eaten()], ...extra };
}

function execution(entries: any[] = [entry()], extra: any = {}) {
  return { openset_version: '1.4', type: 'nutrition_execution', execution_id: 'day-1', date: '2026-12-14', entries, ...extra };
}

const schemaCheck = (name: string) => {
  const ajv = new Ajv2020({ allErrors: true });
  addFormats(ajv);
  return ajv.compile(read(`spec/v1/schema/${name}.schema.json`));
};

describe('1.4 — nutrition_execution', () => {
  const check = schemaCheck('nutrition-execution');

  /** The validator and the JSON Schema both reject it, and the validator names the code and the path. */
  function expectRejected(doc: any, code: string, path: string) {
    const found = validate(doc).errors.map(e => `${e.code} ${e.path}`);
    expect(found).toContain(`${code} ${path}`);
    expect(check(doc), 'schema').toBe(false);
  }

  function expectClean(doc: any) {
    const result = validate(doc);
    expect([...result.errors, ...result.warnings]).toEqual([]);
    expect(check(doc), JSON.stringify(check.errors)).toBe(true);
  }

  it('accepts a day with no entries, a photo only, a note only, and an amount typed in', () => {
    expectClean(execution([]));
    expectClean(execution([{ id: 'e1', media: [{ url: 'meals/1.jpg' }] }]));
    expectClean(execution([{ id: 'e1', note: 'Two burek, 200 g each' }]));
    expectClean(execution([{ id: 'e1', foods: [{ nutrients: { water: 250 } }] }]));
  });

  it('accepts UUID ids and a custom target', () => {
    const target = { id: 'custom-m4x-1a2b', name: 'Creatine', goal: { type: 'min', value: 5, unit: 'g' } };
    const custom = { 'custom-m4x-1a2b': { value: 5, unit: 'g' } };
    expectClean(execution([entry({ id: 'f3b1c2d4-0b63-4a0f-9d0e-3a1a6a1f2b3c', foods: [{ nutrients: {}, custom }] })], {
      targets: [target],
      plan_ref: { plan_id: '8a4e6c7e-0b63-4a0f-9d0e-3a1a6a1f2b3c' },
    }));
  });

  it('needs an execution_id, a real local date and entries', () => {
    expectRejected(execution([], { execution_id: undefined }), 'SCHEMA', '');
    expectRejected(execution([], { execution_id: '' }), 'SCHEMA', 'execution_id');
    for (const date of [undefined, '2026-02-30', '14.12.2026', '2026-12-14T00:00:00Z']) {
      expectRejected(execution([], { date }), 'SCHEMA', 'date');
    }
    expectRejected(execution(undefined, { entries: undefined }), 'SCHEMA', 'entries');
  });

  it('needs a UTC offset on eaten_at', () => {
    for (const eaten_at of ['2026-12-14T12:30:00Z', '2026-12-14T12:30:00.123+01:00', '2026-12-15T00:20:00-05:00']) {
      expectClean(execution([entry({ eaten_at })]));
    }
    for (const eaten_at of ['2026-12-14T12:30:00', '2026-12-14', '2026-02-30T12:30:00Z', '12:30']) {
      expectRejected(execution([entry({ eaten_at })]), 'SCHEMA', 'entries[0].eaten_at');
    }
  });

  it('needs foods, a note or media in an entry, and no empty foods list', () => {
    expectRejected(execution([{ id: 'e1', name: 'Lunch' }]), 'SCHEMA', 'entries[0]');
    expectRejected(execution([{ id: 'e1', note: 'x', foods: [] }]), 'SCHEMA', 'entries[0].foods');
  });

  it('reports a duplicate entry id', () => {
    expect(validate(execution([entry(), entry()])).errors).toMatchObject([{ path: 'entries[1].id' }]);
  });

  it('takes one of four meal types; any other meal uses a name', () => {
    expectClean(execution([entry({ meal_type: 'snack' })]));
    expectClean(execution([entry({ name: 'Pre-workout' })]));
    expectRejected(execution([entry({ meal_type: 'snacks' })]), 'SCHEMA', 'entries[0].meal_type');
  });

  it('E019, SCHEMA: nutrients use the nutrient names, and custom amounts do not', () => {
    expectRejected(execution([entry({ foods: [{ nutrients: { kcal: 100 } }] })]), 'E019', 'entries[0].foods[0].nutrients.kcal');
    expectRejected(execution([entry({ foods: [{ nutrients: {}, custom: { protein: { value: 5, unit: 'g' } } }] })]), 'SCHEMA', 'entries[0].foods[0].custom.protein');
  });

  it('E023, SCHEMA: targets are resolved, never in g/kg', () => {
    const perKg = { type: 'fixed', value: 4, unit: 'g/kg' };
    expectRejected(execution([], { targets: [{ id: 'carbs', goal: perKg }] }), 'E023', 'targets[0].goal');
    expectRejected(execution([], { targets: [{ id: 'bcaa', name: 'BCAA', goal: perKg }] }), 'SCHEMA', 'targets[0].goal');
    expectRejected(execution([], { targets: [{ id: 'carbs', per: 'body_weight', goal: grams(240) }] }), 'SCHEMA', 'targets[0].per');
    expectRejected(execution([], { targets: [{ id: 'caffeine', goal: { type: 'fixed', value: 400, unit: 'mg' } }] }), 'E021', 'targets[0]');
  });

  it('E026: a custom amount is in the unit of its target', () => {
    const targets = [{ id: 'creatine', name: 'Creatine', goal: { type: 'fixed', value: 5, unit: 'g' } }];
    const result = validate(execution([entry({ foods: [{ nutrients: {}, custom: { creatine: { value: 5000, unit: 'mg' } } }] })], { targets }));
    expect(result.errors).toMatchObject([{ code: 'E026', path: 'entries[0].foods[0].custom.creatine' }]);
  });

  it('W020: a custom amount needs a name or a target', () => {
    const doc = (amount: any, extra: any = {}) => execution([entry({ foods: [{ nutrients: {}, custom: { creatine: amount } }] })], extra);
    const targets = [{ id: 'creatine', name: 'Creatine', goal: { type: 'fixed', value: 5, unit: 'g' } }];
    expect(codes(validate(doc({ value: 5, unit: 'g' })).warnings)).toEqual(['W020']);
    expectClean(doc({ name: 'Creatine', value: 5, unit: 'g' }));
    expectClean(doc({ value: 5, unit: 'g' }, { targets }));
  });

  it('reports a duplicate target id', () => {
    const target = { id: 'carbs', goal: grams(240) };
    expect(validate(execution([], { targets: [target, target] })).errors).toMatchObject([{ path: 'targets[1].id' }]);
  });

  it('needs the id of a library', () => {
    expectRejected(execution([], { library: {} }), 'SCHEMA', 'library');
    expect(validate(recipe(undefined, { library: { version: '1.0.0' } })).valid).toBe(false);
    expect(schemaCheck('recipe')(recipe(undefined, { library: { version: '1.0.0' } }))).toBe(false);
  });

  it('W017: a meal_id needs a day type to be found in', () => {
    const doc = (plan_ref: any) => execution([entry({ meal_id: 'lunch' })], { plan_ref });
    expect(codes(validate(doc({ plan_id: 'base' })).warnings)).toEqual(['W017']);
    expect(validate(doc({ plan_id: 'base', day_type_id: 'rest' })).warnings).toEqual([]);
  });

  it('W018: a food that left the library is a warning, so an old day stays valid', () => {
    const result = validate(execution([entry({ foods: [eaten({ food_id: 'gone' })] })]), { foodLibrary: foodLibrary() as any });
    expect(result.valid).toBe(true);
    expect(codes(result.warnings)).toEqual(['W018']);
  });

  it('W019: macros above the amount, the sign of values per 100 g', () => {
    const of = (amount: any, carbs: number) => codes(validate(execution([entry({ foods: [{ amount, nutrients: { carbs } }] })])).warnings);
    expect(of(grams(30), 75)).toEqual(['W019']);
    expect(of(grams(30), 31.5)).toEqual([]);
    expect(of(grams(30), 31.6)).toEqual(['W019']);
    expect(of(grams(200), 203)).toEqual([]);
    expect(of(grams(200), 203.1)).toEqual(['W019']);
    expect(of({ type: 'fixed', value: 30, unit: 'ml' }, 40)).toEqual([]);
  });

  it('the example matches its schema, the library, the recipe and the plan', () => {
    const [day, foods, recipeDoc, planDoc] = ['nutrition-execution', 'food-library', 'recipe', 'nutrition-plan'].map(f => read(`examples/${f}.json`));
    expectClean(day);
    expect(validate(day, { foodLibrary: foods }).warnings).toEqual([]);

    const dayType = planDoc.day_types.find((d: any) => d.id === day.plan_ref.day_type_id);
    expect(day.plan_ref.plan_id).toBe(planDoc.id);
    expect(planDoc.schedule[['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(day.date).getUTCDay()]]).toBe(dayType.id);
    for (const e of day.entries) {
      if (e.meal_id) expect(dayType.meals.map((m: any) => m.id)).toContain(e.meal_id);
      if (e.recipe_id) expect(e.recipe_id).toBe(recipeDoc.id);
      for (const f of e.foods ?? []) {
        const source = foods.foods.find((x: any) => x.id === f.food_id);
        for (const [key, value] of Object.entries<number>(source?.nutrients ?? {})) {
          expect(f.nutrients[key], `${f.food_id} ${key}`).toBeCloseTo((value * f.amount.value) / 100, 6);
        }
      }
    }
  });
});

describe('1.4 — tighter checks on every nutrition document', () => {
  it('needs openset_version', () => {
    for (const doc of [foodLibrary(), recipe(), plan(), execution()]) {
      for (const openset_version of [undefined, 1.4, '1', '1.x']) {
        expect(validate({ ...doc, openset_version }).errors).toMatchObject([{ path: 'openset_version' }]);
      }
    }
  });

  it('reports a field it does not know, at any depth', () => {
    expect(validate(recipe([ingredient({ scale_with: 'carbs' })])).errors).toMatchObject([{ path: 'ingredients[0].scale_with' }]);
    expect(validate(plan({ notes: 'x' })).errors).toMatchObject([{ path: 'notes' }]);
  });

  it('lets a document of a later minor version have fields it does not know', () => {
    const doc = { ...plan({ targets: [{ id: 'carbs', goal: grams(240), later: 1 }] }), later: 1 };
    expect(validate(doc).valid).toBe(false);
    expect(validate({ ...doc, openset_version: '1.99' })).toMatchObject({ valid: true, warnings: [{ code: 'W010' }] });
    expect(validate({ ...doc, openset_version: '1.99', targets: {} }).valid).toBe(false);
  });

  it('accepts extension fields where the schema does', () => {
    for (const doc of [recipe(), plan(), execution()]) {
      expect(validate({ ...doc, x_extensions: ['x_app'], x_app: { needs_check: true } }).errors).toEqual([]);
    }
    expect(validate({ ...foodLibrary(), x_app: 1 }).valid).toBe(false);
  });

  it('takes any id for a plan, a target, a day type and a recipe; a food id is snake_case', () => {
    const id = '8a4e6c7e-0b63-4a0f-9d0e-3a1a6a1f2b3c';
    const target = { id: 'custom-m4x-1a2b', name: 'Creatine', goal: { type: 'min', value: 5, unit: 'g' } };
    const planDoc = plan({ id, targets: [target], day_types: [{ id, name: 'Rest' }], schedule: { mon: id } });
    expect(validate(planDoc).errors).toEqual([]);
    expect(schemaCheck('nutrition-plan')(planDoc)).toBe(true);
    expect(validate(recipe(undefined, { id })).errors).toEqual([]);
    expect(schemaCheck('recipe')(recipe(undefined, { id }))).toBe(true);
    expect(validate(foodLibrary([food({ id })])).valid).toBe(false);
  });

  it('reports two meals with one id in a day type', () => {
    const meals = [{ id: 'lunch', name: 'Lunch', share: 0.5 }, { id: 'lunch', name: 'Dinner', share: 0.5 }];
    expect(validate(plan({ day_types: [{ id: 'rest', name: 'Rest', meals }] })).errors).toMatchObject([{ path: 'day_types[0].meals[1].id' }]);
  });

  it('never accepts what the JSON Schema rejects: one change at a time, in every example', () => {
    const changes: any[] = ['zzz', '', -1, 0, 1e9, true, null, [], {}, undefined];
    const places = (value: any, at: string[] = []): string[][] =>
      value && typeof value === 'object' ? [at, ...Object.keys(value).flatMap(key => places(value[key], [...at, key]))] : [at];

    for (const name of ['food-library', 'recipe', 'nutrition-plan', 'nutrition-execution']) {
      const base = read(`examples/${name}.json`);
      const check = schemaCheck(name);
      const missed: string[] = [];
      const run = (at: string[], label: string, change: (parent: any, key: string) => void) => {
        const doc = structuredClone(base);
        change(at.slice(0, -1).reduce((o, key) => o[key], doc), at.at(-1)!);
        const copy = JSON.parse(JSON.stringify(doc));
        if (!check(copy) && validate(copy).valid) missed.push(`${at.join('.')} = ${label}`);
      };
      for (const at of places(base).slice(1)) {
        for (const value of changes) run(at, JSON.stringify(value) ?? 'removed', (parent, key) => { parent[key] = value; });
        run([...at, 'unknown_'], 'unknown field', (parent, key) => { if (parent && typeof parent === 'object' && !Array.isArray(parent)) parent[key] = 1; });
      }
      expect(missed, name).toEqual([]);
    }
  });
});
