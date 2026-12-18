export interface MessageTemplate {
  level: 'error' | 'warn';
  template: string;
}

export const MESSAGES: Record<string, MessageTemplate> = {
  // Structural rules
  E001: { level: 'error', template: '"{0}" in dimensions array is not a known dimension name' },
  E003: { level: 'error', template: 'Dimension "{0}" is listed in dimensions array but missing from the set' },
  E005: { level: 'error', template: 'Value object type must be one of: fixed, range, min, amrap, max, any — got "{0}"' },
  E006: { level: 'error', template: 'Range min ({0}) must be less than max ({1})' },
  E007: { level: 'error', template: 'Dimension "{0}" does not allow value type "{1}"' },
  E008: { level: 'error', template: '"sides" value must be 1 or 2, got {0}' },
  E009: { level: 'error', template: '"heart_rate_zone" value must be between 1 and 5, got {0}' },
  E010: { level: 'error', template: '"rpe" value must be between 1 and 10, got {0}' },
  E011: { level: 'error', template: '"group" on an exercise is only valid when series execution_mode is CLUSTER' },
  E012: { level: 'error', template: 'Mutually exclusive dimensions present on the same set: "{0}" and "{1}"' },
  E013: { level: 'error', template: 'Unknown dimension "{0}" without a valid namespace prefix (x_, app_, or reverse-DNS)' },
  E014: { level: 'error', template: 'Unsupported major version "{0}" — this validator supports version(s): {1}' },
  E015: { level: 'error', template: 'Extension field "{0}" has an invalid value — extension dimensions must be ValueObjects with a valid "type" field' },
  E016: { level: 'error', template: '"{0}" must be {1}, or a map of locale code to that' },
  E017: { level: 'error', template: '"{0}" is a locale map with no entries — give it at least one locale' },
  E018: { level: 'error', template: '"{0}" is not a locale code (in "{1}") — use a BCP 47 tag such as en, hr or pt-BR' },
  E019: { level: 'error', template: '"{0}" is not a nutrient name — use one of: calories, protein, carbs, fat, saturated_fat, sugars, salt, fiber, water' },
  E020: { level: 'error', template: 'Schedule day "{0}" uses day type "{1}", which this plan does not define' },
  E021: { level: 'error', template: 'Target "{0}" is not a nutrient name, so it is a custom target and needs a "name"' },
  E022: { level: 'error', template: 'Target "{0}": a g/kg goal and "per": "body_weight" go together — one is here without the other' },
  E023: { level: 'error', template: 'Target "{0}" has its goal in "{1}" — use {2}' },
  E024: { level: 'error', template: 'Allergen "{0}" with level "{1}" is not valid — use one of the 14 allergen ids, with level contains or may_contain' },
  E025: { level: 'error', template: 'gtin "{0}" must be 8, 12, 13 or 14 digits with a valid GS1 check digit' },
  E026: { level: 'error', template: '{0} is in "{1}" but {2} uses "{3}" — the two units must be the same' },
  E027: { level: 'error', template: 'food_id "{0}" not found in the provided food library' },
  E028: { level: 'error', template: 'Ingredient "{0}" scales with "{1}", but its food has no known value above 0 for that nutrient' },
  E029: { level: 'error', template: 'Portion is in "{0}" but its food is per 100 {1} — use "grams" for a food per 100 g and "ml" for a food per 100 ml' },
  E030: { level: 'error', template: 'protein, carbs and fat add up to {0} g in 100 g of food' },

  // Warnings
  W010: { level: 'warn', template: 'Document version "{0}" is newer than this validator\'s version "{1}" — some features may not be validated' },
  W001: { level: 'warn', template: 'rest_after present at both SET and SERIES level — SET takes precedence, SERIES value is ignored' },
  W002: { level: 'warn', template: 'rest_after present inside a group on a non-last exercise — rest fires after the last exercise in the group, not here' },
  W003: { level: 'warn', template: 'exercise_id "{0}" not found in the provided library — treated as a custom exercise' },
  W004: { level: 'warn', template: 'Exercise has no exercise_id and no name — technically valid but not useful' },
  W005: { level: 'warn', template: 'Series has execution_mode CLUSTER but no exercises have a "group" field' },
  W006: { level: 'warn', template: 'Workout has no "date" field' },
  W007: { level: 'warn', template: '"load" is a range type but "rpe" is absent — consider adding RPE guidance' },
  W008: { level: 'warn', template: 'Exercises in a non-SEQUENTIAL series have uneven set counts — later cycles will skip missing exercises' },
  W009: { level: 'warn', template: 'Unknown namespaced extension field "{0}" present — valid but not part of the OpenSet standard' },
  W011: { level: 'warn', template: '"{0}" is a locale map without an "en" entry — readers that do not speak a listed locale have nothing to fall back to' },
  W012: { level: 'warn', template: '"{0}" in {1} is not an exercise in this library — the link resolves to nothing' },
  W013: { level: 'warn', template: 'gtin "{0}" starts with an in-store prefix (02 or 20–29) — it is not unique outside the store that issued it' },
  W014: { level: 'warn', template: 'calories target of {0} kcal is more than 5% away from the {1} kcal its protein, carbs and fat targets add up to' },
  W015: { level: 'warn', template: 'Meal shares of day type "{0}" add up to {1}, not 1' },
  W016: { level: 'warn', template: 'general_food_id "{0}" is not a food in this library — the link resolves to nothing' },
  W017: { level: 'warn', template: 'meal_id "{0}" names a planned meal, but plan_ref has no day_type_id to find it in' },
  W018: { level: 'warn', template: 'food_id "{0}" not found in the provided food library' },
  W019: { level: 'warn', template: 'protein, carbs and fat add up to {0} g in {1} g of food — nutrients are for the amount eaten, not per 100 g' },
  W020: { level: 'warn', template: 'Custom amount "{0}" has no "name" and no target in this document — nothing says what it is' },
};

export function formatMessage(code: string, ...args: (string | number)[]): string {
  const msg = MESSAGES[code];
  if (!msg) return `Unknown validation code: ${code}`;
  let result = msg.template;
  for (let i = 0; i < args.length; i++) {
    result = result.replace(`{${i}}`, String(args[i]));
  }
  return result;
}
