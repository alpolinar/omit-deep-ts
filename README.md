# omit-deep-ts

Drop-in TypeScript replacement for [`omit-deep-lodash`](https://www.npmjs.com/package/omit-deep-lodash) with **zero dependencies**.

Recursively omit specified keys from objects, nested objects, and arrays of objects — fully typed and tree-shakeable.

## Installation

```bash
pnpm add omit-deep-ts
```

```bash
npm install omit-deep-ts
```

```bash
yarn add omit-deep-ts
```

## Usage

```ts
import { omitDeep } from "omit-deep-ts";

// Flat object
omitDeep({ a: 1, b: 2 }, "a");
// → { b: 2 }

// Nested objects
omitDeep({ a: 1, nested: { a: 2, b: 3 } }, "a");
// → { nested: { b: 3 } }

// Arrays of objects
omitDeep([{ a: 1, b: 2 }, { a: 3, b: 4 }], "a");
// → [{ b: 2 }, { b: 4 }]

// Multiple keys (array syntax)
omitDeep({ a: 1, b: 2, c: 3 }, ["a", "b"]);
// → { c: 3 }

// Readonly key tuples (e.g. `as const`)
const keys = ["a", "b"] as const;
omitDeep({ a: 1, b: 2, c: 3 }, keys);
// → { c: 3 }

// Multiple keys (variadic syntax — drop-in compatible with omit-deep-lodash)
omitDeep({ a: 1, b: 2, c: 3 }, "a", "b");
// → { c: 3 }
```

### Type Utilities

```ts
import { type DeepKeys, type OmitDeep, omitDeep } from "omit-deep-ts";

interface User {
  id: string;
  password: string;
  profile: {
    name: string;
    password: string;
  };
}

type UserKeys = DeepKeys<User>;
// → "id" | "password" | "profile" | "name"

type SafeUser = OmitDeep<User, "password">;
// → { id: string; profile: { name: string } }

declare const user: User;

// Annotate with OmitDeep<T, K> to get compile-time errors on omitted keys (no cast needed)
const safeUser: OmitDeep<User, "password"> = omitDeep(user, "password");
safeUser.password; // TS error: Property 'password' does not exist
```

## API

### `omitDeep<T>(input: T, props: KeySuggestion<T> | readonly KeySuggestion<T>[], ...rest: KeySuggestion<T>[]): T`

Recursively removes the specified keys from `input`. Uses `KeySuggestion<T>` to provide nested IDE key autocomplete while still accepting arbitrary `string` keys and preserving full `1.x` backwards compatibility.

| Parameter | Type | Description |
|-----------|------|-------------|
| `input` | `T` | The object, array, or value to process. |
| `props` | `KeySuggestion<T> \| readonly KeySuggestion<T>[]` | Key(s) to omit, with nested autocomplete derived from `DeepKeys<T>`. |
| `...rest` | `KeySuggestion<T>[]` | Additional keys (variadic syntax for drop-in compatibility). |

**Returns** a new deep copy of `input` with the specified keys removed. Primitives, `null`, `undefined`, functions, and non-plain built-in objects (e.g. `Date`, `RegExp`, `Map`, `Set`) are returned unchanged. Circular references are preserved safely without throwing.

> **Note:** In `1.x`, `omitDeep` intentionally returns `T` (rather than `OmitDeep<T, K>`) to preserve backwards compatibility for existing callers that assign the result back to `T`. If you want TypeScript to error when accessing omitted keys, annotate the result with `OmitDeep<T, K>` as shown in [Type Utilities](#type-utilities) — no type cast is needed.

### `OmitDeep<T, K extends PropertyKey>`

Recursively omits keys matching `K` from plain object types and array/tuple element types while leaving primitives, functions, constructors, `Date`, `RegExp`, `unknown`, and `never` intact. Preserves `readonly` and optional modifiers (including under `exactOptionalPropertyTypes`).

### `DeepKeys<T, D extends number = 8>`

Extracts a union of string keys found in `T`, recursing through nested objects, arrays, and tuples up to depth `D` (default `8`, supported range `0`–`11`). Out-of-range depths stop recursing cleanly to avoid excessive recursion on circular types.

### `KeySuggestion<T>`

`DeepKeys<T> | (string & Record<never, never>)` — powers IDE autocomplete for known nested keys while still allowing any `string`.

> See [docs/types.md](https://github.com/alpolinar/omit-deep-ts/blob/main/docs/types.md) for an in-depth breakdown of how these utility types and their internal helpers work.

## Features

- **Zero dependencies** — no lodash, no runtime bloat
- **TypeScript-first** — written in TypeScript with full type declarations, exported `OmitDeep`, `DeepKeys`, and `KeySuggestion` utility types, and nested IDE key autocomplete
- **Dual format** — ships both CommonJS (`.js`) and ESM (`.mjs`)
- **Source maps** included
- **Drop-in compatible** with `omit-deep-lodash` variadic API
- **Handles edge cases** — `null`, `undefined`, primitives, deeply nested and sparse arrays, circular references, `readonly` key arrays, and `"__proto__"` keys

## Development

### Prerequisites

- Node.js ≥ 24 (tested on Node 24 & 26)
- pnpm ≥ 12.0.0

> **Tip:** This project includes a [`mise.toml`](./mise.toml) — if you use [mise](https://mise.jdx.dev), the correct tool versions are installed automatically.

### Scripts

```bash
pnpm run build       # Build with tsup (CJS + ESM + .d.ts)
pnpm run dev         # Build in watch mode
pnpm run test        # Run runtime and type tests with Vitest
pnpm run test:types  # Run Vitest type-level tests only
pnpm run typecheck   # Type-check without emitting
pnpm run lint        # Lint with Biome
pnpm run format      # Format with Biome
pnpm run check       # Lint + format (auto-fix)
```

### Project Structure

```
omit-deep-ts/
├── docs/
│   └── types.md          # Type utilities reference
├── src/
│   ├── index.ts          # Barrel exports (entry point)
│   ├── omit-deep.ts      # Runtime implementation
│   └── types.ts          # Exported & internal utility types
├── test/
│   ├── index.test.ts     # Vitest runtime tests
│   └── index.test-d.ts   # Vitest type-level tests
├── dist/                  # Build output (CJS, ESM, .d.ts, sourcemaps)
├── tsup.config.ts         # tsup bundler config
├── vitest.config.ts       # Vitest config
├── tsconfig.json          # TypeScript config
├── biome.json             # Biome linter/formatter config
├── CHANGELOG.md           # Release history
└── package.json
```

## License

[MIT](./LICENSE) © [Al Polinar](https://github.com/alpolinar)
