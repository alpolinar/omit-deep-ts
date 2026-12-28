# Types

The utility types for `omit-deep-ts` live in [`src/types.ts`](../src/types.ts) and are re-exported from [`src/index.ts`](../src/index.ts).

## Exported types

### `OmitDeep<T, K>`

Builds a copy of type `T` with every key matching `K` removed at the top level and inside nested objects and arrays.

```ts
import type { OmitDeep } from "omit-deep-ts";

interface User {
  id: number;
  password: string;
  profile: {
    name: string;
    password: string;
  };
}

type PublicUser = OmitDeep<User, "password">;
// { id: number; profile: { name: string } }
```

```ts
export type OmitDeep<T, K extends PropertyKey> = 0 extends 1 & T
  ? T
  : unknown extends T
    ? T
    : T extends NonTraversable
      ? T
      : T extends readonly unknown[]
        ? { [P in keyof T]: OmitDeep<T[P], K> }
        : { [P in keyof T as Exclude<P, K>]: OmitDeep<T[P], K> };
```

Each branch handles one category of input:

- `0 extends 1 & T` detects `any` without writing the word `any` and returns it unchanged.
- `unknown extends T` leaves `unknown` alone instead of turning it into `{}`.
- `T extends NonTraversable` skips primitives, functions, constructors, `Date`, and `RegExp`, and handles unions like `User | null | undefined` one member at a time so `null` and `undefined` remain intact.
- `T extends readonly unknown[]` walks through mutable arrays, `readonly` arrays, and tuples while keeping `readonly` flags, tuple length, and item order.
- The final object branch drops keys matching `K` via `Exclude<P, K>` and recurses into the remaining property values. It keeps `readonly` and optional (`?`) modifiers exact, so under `exactOptionalPropertyTypes` a field like `note?: string` does not widen to `note?: string | undefined`.

Self-referencing interfaces also work without hitting recursion errors:

```ts
interface Node {
  a: number;
  name: string;
  next?: Node;
}

type CleanNode = OmitDeep<Node, "a">;
// { name: string; next?: OmitDeep<Node, "a"> }
```

### `DeepKeys<T, D = 8>`

`DeepKeys` gathers a union of string property names found inside `T`, recursing through nested objects, arrays, and tuples up to `D` levels deep (default `8`, supported range `0` through `11`).

```ts
import type { DeepKeys } from "omit-deep-ts";

interface User {
  id: string;
  profile: {
    name: string;
    tags: Array<{ label: string }>;
  };
}

type UserKeys = DeepKeys<User>;
// "id" | "profile" | "name" | "tags" | "label"
```

```ts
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
          : {
              [K in keyof T & string]-?: K | DeepKeys<T[K], NextDepth<D>>;
            }[keyof T & string];
```

A few details worth noting:

- `[D] extends [never]` is the stop condition. Wrapping `D` in brackets stops TypeScript from distributing the check over `never`, so it returns `never` explicitly when the depth runs out.
- `any` and `unknown` fall back to `string` instead of narrowing away valid keys.
- Arrays, `readonly` arrays, and tuples unwrap to their element type `U` and decrement the depth with `NextDepth<D>`.
- On objects, `keyof T & string` filters out numeric and symbol keys, `-?` keeps `undefined` from leaking into the union for optional properties, and indexing by `[keyof T & string]` flattens everything into one union.

Passing `0` stops after the top-level keys of an object, and self-referencing interfaces terminate cleanly once the depth limit is reached:

```ts
interface Folder {
  name: string;
  child?: Folder;
}

type FolderKeys = DeepKeys<Folder>;
// "name" | "child"

type TopLevel = DeepKeys<{ id: number; profile: { name: string } }, 0>;
// "id" | "profile"
```

### `KeySuggestion<T>`

```ts
export type KeySuggestion<T> = DeepKeys<T> | (string & Record<never, never>);
```

`KeySuggestion` lets editors suggest known nested keys while still accepting any string. Writing `DeepKeys<T> | string` would collapse the union down to plain `string` and lose autocomplete. Intersecting `string` with `Record<never, never>` avoids that collapse and satisfies Biome's `noBannedTypes` rule, which rejects bare `{}`.

## How `omitDeep` uses these types

In [`src/omit-deep.ts`](../src/omit-deep.ts), the public overload is:

```ts
export function omitDeep<T>(
  input: T,
  props: KeySuggestion<T> | readonly KeySuggestion<T>[],
  ...rest: KeySuggestion<T>[]
): T;
```

Callers get nested key autocomplete when passing literals, and still keep full `1.x` compatibility because any string is accepted and the return type stays `T`. Changing the return type to `OmitDeep<T, K>` would break existing code that passes dynamic `string[]` keys or wraps `omitDeep` in a generic helper returning `T`.

If you want a narrowed result type for known literal keys, annotate the result with `OmitDeep`:

```ts
import { omitDeep, type OmitDeep } from "omit-deep-ts";

const safeUser: OmitDeep<User, "password"> = omitDeep(user, "password");
```

## Internal helpers

These types stay private inside [`src/types.ts`](../src/types.ts) and are not part of the public API.

`Primitive` covers scalar and nullish values where traversal stops:

```ts
type Primitive = string | number | boolean | bigint | symbol | null | undefined;
```

`AnyFunction` matches callable functions and class constructors (including abstract classes) without using `any` or the `Function` type:

```ts
type AnyFunction =
  | ((...args: never[]) => unknown)
  | (abstract new (...args: never[]) => unknown);
```

`NonTraversable` combines everything that should be left alone during recursion:

```ts
type NonTraversable = Primitive | AnyFunction | Date | RegExp;
```

Without this guard, TypeScript would inspect prototype methods on `Date`, `RegExp`, and functions. That would add names like `"toISOString"` or `"exec"` to `DeepKeys` and turn a `Date` into a mapped plain object in `OmitDeep`.

`PrevDepth` and `NextDepth` handle depth countdown for `DeepKeys`, since TypeScript cannot subtract numbers directly at the type level:

```ts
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
type NextDepth<D extends number> = D extends keyof PrevDepth
  ? PrevDepth[D]
  : never;
```

Valid depths `0` through `11` step down by one. Anything outside that range (like `12`, `-1`, or wide `number`) falls back to `never` and stops recursing instead of producing `undefined` or hitting `TS2589`.

## Constraints

- The types focus on plain objects and arrays rather than extra specialized built-ins like `WeakMap` or `ArrayBufferView`, keeping the declarations small and fast to check.
- `src/` has zero `any`, zero `as` type assertions, and zero lint or compiler suppressions under Biome's recommended rules and strict TypeScript flags (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`).
- Published declarations (`dist/index.d.ts` and `dist/index.d.mts`) compile with `lib: ["ES2017"]`, `types: []`, and `skipLibCheck: false`, so they do not leak DOM or `@types/node` globals.
- Existing `1.x` call sites continue to compile without changes.
