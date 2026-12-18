import type { ValidationMessage } from '@diby/openset-types';
import { isExtensionField } from '../data.js';
import { formatMessage, MESSAGES } from '../messages.js';

export interface Report {
  errors: ValidationMessage[];
  warnings: ValidationMessage[];
  /** A minor version after ours can have fields this validator does not know. W010 reports it. */
  newer: boolean;
}

export function isObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function join(path: string, field: string): string {
  return path ? `${path}.${field}` : field;
}

export function schema(r: Report, path: string, message: string): void {
  r.errors.push({ code: 'SCHEMA', level: 'error', path, message });
}

export function rule(r: Report, code: string, path: string, ...args: (string | number)[]): void {
  const level = MESSAGES[code].level;
  (level === 'error' ? r.errors : r.warnings).push({ code, level, path, message: formatMessage(code, ...args) });
}

/** A misspelt field name is an error here: nothing else would report it. */
export function fieldRules(r: Report, value: unknown, path: string, allowed: string): void {
  if (r.newer || !isObject(value)) return;
  const known = allowed.split(' ');
  for (const key of Object.keys(value)) {
    if (!known.includes(key)) schema(r, join(path, key), `Unknown field "${key}" — use one of: ${known.join(', ')}`);
  }
}

export function documentRules(r: Report, doc: Record<string, any>, allowed: string): void {
  if (typeof doc.openset_version !== 'string' || !/^1\.[0-9]+$/.test(doc.openset_version)) {
    schema(r, 'openset_version', 'Document needs an "openset_version" such as "1.4"');
  }
  const extensible = allowed.endsWith(' x_extensions');
  const own = Object.fromEntries(Object.entries(doc).filter(([key]) => !(extensible && isExtensionField(key))));
  fieldRules(r, own, '', `openset_version type ${allowed}`);
  if (extensible && doc.x_extensions !== undefined && !(Array.isArray(doc.x_extensions) && doc.x_extensions.every((x: unknown) => typeof x === 'string'))) {
    schema(r, 'x_extensions', '"x_extensions" must be an array of strings');
  }
}

/** The items of an optional list field. A value that is not a list is an error, never an empty list. */
export function list(r: Report, parent: Record<string, any>, field: string, path: string): any[] {
  const value = parent[field];
  if (Array.isArray(value)) return value;
  if (value !== undefined) schema(r, join(path, field), `"${field}" must be an array`);
  return [];
}

export function stringRule(r: Report, value: unknown, path: string): void {
  if (value !== undefined && typeof value !== 'string') schema(r, path, `"${path.split('.').pop()}" must be a string`);
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/i;

export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** RFC 3339: a date, a time and a UTC offset. */
export function isDateTime(value: unknown): value is string {
  return typeof value === 'string' && isDate(DATE_TIME.exec(value)?.[1]);
}

/** Photos and videos of a workout execution or a nutrition execution. */
export function mediaRules(r: Report, parent: Record<string, any>, path: string): void {
  for (const [i, item] of list(r, parent, 'media', path).entries()) {
    const mediaPath = `${join(path, 'media')}[${i}]`;
    fieldRules(r, item, mediaPath, 'url type label');
    if (typeof item?.url !== 'string') schema(r, mediaPath, 'Media item is missing required field "url"');
    if (item?.type !== undefined && item.type !== 'photo' && item.type !== 'video') {
      schema(r, `${mediaPath}.type`, 'Media "type" must be photo or video');
    }
    stringRule(r, item?.label, `${mediaPath}.label`);
  }
}
