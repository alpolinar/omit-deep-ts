# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.0] - 2026-12-28

### Added

- Exported `OmitDeep<T, K>`, `DeepKeys<T, D = 8>`, and `KeySuggestion<T>` utility types (defined in `src/types.ts` and re-exported from `src/index.ts`) with JSDoc comments in emitted declarations for recursive key omission, nested key extraction, and IDE key autocomplete; out-of-range `DeepKeys` depths clamp cleanly to `never` ([#7](https://github.com/alpolinar/omit-deep-ts/issues/7)).
- Added `"./package.json": "./package.json"` subpath export in `package.json` ([#7](https://github.com/alpolinar/omit-deep-ts/issues/7)).
- Added `docs/types.md` documenting the internal helper types, exported utility types, and `1.x` signature design ([#7](https://github.com/alpolinar/omit-deep-ts/issues/7)).
- Enabled Vitest typechecking for `test/**/*.test-d.ts`, added the `pnpm run test:types` script, and added `test/index.test-d.ts` covering `OmitDeep`, `DeepKeys`, `KeySuggestion`, and `1.x` call compatibility ([#7](https://github.com/alpolinar/omit-deep-ts/issues/7)).

### Changed

- Refactored `src/index.ts` into a pure barrel export file (`src/omit-deep.ts` for runtime logic, `src/types.ts` for types), updating `omitDeep`'s public overload to accept `KeySuggestion<T>` for nested IDE key autocomplete while preserving the `1.x` return type `T` and leaving runtime behavior untouched ([#7](https://github.com/alpolinar/omit-deep-ts/issues/7)).
- Updated `README.md` with exported type utility documentation, usage examples, a link to `docs/types.md`, `test:types` script, and updated project structure for `1.2.0` ([#7](https://github.com/alpolinar/omit-deep-ts/issues/7)).

## [1.1.0] - 2026-12-23

### Added

- Widened `props` parameter type from `string | string[]` to `string | readonly string[]` ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).
- Expanded test suite to 28 tests covering immutability, top-level `null`, built-in non-plain objects and functions, 1.x class-instance compatibility, `readonly` prop arrays, mixed array and variadic arguments, empty/non-existent/duplicate props, direct/indirect/mutual circular references, shared non-cyclic references (DAGs), sparse array holes vs. explicit `undefined`, skipped getters on omitted keys, `Object.create(null)`, `Object.prototype` key names, nested arrays of arrays, and own `"__proto__"` properties ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).

### Changed

- Replaced `nativeOmit`, `delete`, and `Object.entries` with a single-pass `Set<string>` lookup and `Object.keys`, skipping omitted keys before accessing or recursing into them ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).
- Refactored internal implementation into focused module-level helpers (`isPlainObject`, `toPropsSet`, `setProperty`, `omitValue`) with a public generic overload and `unknown` implementation signature, removing the `as T` cast and redundant checks (`isNil`, `obj === undefined`, duplicate `Array.isArray`) ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).
- Updated `README.md` usage examples, API documentation, features list, and project structure for `1.1.0` ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).

### Fixed

- Flattened mixed array and variadic arguments (e.g., `omitDeep(obj, ["a"], "b")`) so `...rest` is no longer silently dropped ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).
- Handled circular references safely using an active-stack `WeakMap` (deleting entries on unwind so shared non-cyclic references still produce independent clones) ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).
- Preserved sparse array holes when cloning arrays ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).
- Guarded own `"__proto__"` property writes with `Object.defineProperty` so prototype setters are not invoked ([#2](https://github.com/alpolinar/omit-deep-ts/issues/2)).

## [1.0.0]

### Added

- Initial release of `omit-deep-ts`: zero-dependency, dual CJS/ESM TypeScript drop-in replacement for `omit-deep-lodash`.
