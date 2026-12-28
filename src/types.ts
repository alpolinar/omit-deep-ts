type Primitive = string | number | boolean | bigint | symbol | null | undefined;
type AnyFunction = ((...args: never[]) => unknown) | (abstract new (...args: never[]) => unknown);
type NonTraversable = Primitive | AnyFunction | Date | RegExp;
type PrevDepth = {
  0: never;
  1: 0;
  2: 1;
  3: 2;
  4: 3;
  5: 4;
  6: 5;
  7: 6;
  8: 7;
  9: 8;
  10: 9;
  11: 10;
};
type NextDepth<D extends number> = D extends keyof PrevDepth ? PrevDepth[D] : never;

/**
 * Collects a union of all nested `string` property keys reachable in `T`
 * across plain objects, arrays, and tuples.
 *
 * Stops recursing after `D` levels (default `8`, supported range `0`–`11`)
 * so circular types terminate safely without hitting `TS2589`. Out-of-range
 * depths stop recursing (`never`).
 */
export type DeepKeys<T, D extends number = 8> = [D] extends [never]
  ? never
  : 0 extends 1 & T
    ? string
    : unknown extends T
      ? string
      : T extends NonTraversable
        ? never
        : T extends readonly (infer U)[]
          ? DeepKeys<U, NextDepth<D>>
          : { [K in keyof T & string]-?: K | DeepKeys<T[K], NextDepth<D>> }[keyof T & string];

/**
 * Suggests nested keys from `DeepKeys<T>` in editor autocomplete while still
 * accepting any arbitrary `string`.
 */
export type KeySuggestion<T> = DeepKeys<T> | (string & Record<never, never>);

/**
 * Recursively removes keys matching `K` (`PropertyKey`) from plain objects,
 * arrays, and tuples inside `T`.
 *
 * Preserves `readonly` and optional (`?`) modifiers (including under
 * `exactOptionalPropertyTypes`), keeps tuple positions intact, and leaves
 * primitives, functions, constructors, `Date`, `RegExp`, `unknown`, and
 * `never` unchanged.
 */
export type OmitDeep<T, K extends PropertyKey> = 0 extends 1 & T
  ? T
  : unknown extends T
    ? T
    : T extends NonTraversable
      ? T
      : T extends readonly unknown[]
        ? { [P in keyof T]: OmitDeep<T[P], K> }
        : { [P in keyof T as Exclude<P, K>]: OmitDeep<T[P], K> };
