import type { KeySuggestion } from "./types";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Object.prototype.toString.call(value) === "[object Object]";
}

function toPropsSet(props: string | readonly string[], rest: string[]): Set<string> {
  if (typeof props === "string") return new Set<string>([props, ...rest]);
  return new Set<string>(Array.isArray(props) ? [...props, ...rest] : rest);
}

function setProperty(target: Record<string, unknown>, key: string, value: unknown): void {
  if (key === "__proto__") {
    Object.defineProperty(target, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  } else {
    target[key] = value;
  }
}

function omitValue(
  value: unknown,
  propsSet: Set<string>,
  active: WeakMap<object, unknown>,
): unknown {
  if (typeof value !== "object" || value === null) return value;

  const existing = active.get(value);
  if (existing !== undefined) return existing;

  if (Array.isArray(value)) {
    const result: unknown[] = new Array(value.length);
    active.set(value, result);
    for (let i = 0; i < value.length; i++) {
      if (i in value) result[i] = omitValue(value[i], propsSet, active);
    }
    active.delete(value);
    return result;
  }

  if (!isPlainObject(value)) return value;

  const result: Record<string, unknown> = {};
  active.set(value, result);
  for (const key of Object.keys(value)) {
    if (!propsSet.has(key)) {
      setProperty(result, key, omitValue(value[key], propsSet, active));
    }
  }
  active.delete(value);
  return result;
}

/**
 * Returns a new deep copy of `input` with the specified keys removed from
 * plain objects and arrays at every nesting level without mutating `input`.
 *
 * Primitives, `null`, `undefined`, functions, and non-plain built-in objects
 * (`Date`, `RegExp`, `Map`, `Set`) are returned unchanged. Circular
 * references are preserved safely without throwing.
 *
 * @param input - The object, array, or value to copy and filter.
 * @param props - A key or readonly array of keys to omit, with nested autocomplete from `DeepKeys<T>`.
 * @param rest - Additional keys to omit as separate arguments (`omit-deep-lodash` compatibility).
 * @returns A deep copy typed as `T` to preserve `1.x` backwards compatibility.
 */
export function omitDeep<T>(
  input: T,
  props: KeySuggestion<T> | readonly KeySuggestion<T>[],
  ...rest: KeySuggestion<T>[]
): T;
export function omitDeep(
  input: unknown,
  props: string | readonly string[],
  ...rest: string[]
): unknown {
  if (!Array.isArray(input) && !isPlainObject(input)) return input;
  return omitValue(input, toPropsSet(props, rest), new WeakMap());
}
