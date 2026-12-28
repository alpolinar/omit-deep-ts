## Summary

<!-- Briefly describe what this PR changes and why. -->

## Related Issue

<!-- Link the issue this PR addresses (e.g., Closes #13, Fixes #13). -->

Closes #

## Type of Change

- [ ] Bug fix (non-breaking change)
- [ ] Feature / enhancement (non-breaking change)
- [ ] Breaking change (targets next major release)
- [ ] TypeScript types / type-level tests only
- [ ] Documentation / CI / tooling

## Key Changes

- <!-- Summarize notable runtime, type, test, or documentation changes. -->

## Verification Checklist

- [ ] `pnpm run lint` passes with zero Biome errors/warnings (and no lint/type suppressions in `src/`)
- [ ] `pnpm run typecheck` passes (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)
- [ ] `pnpm run test` passes (runtime tests in `test/index.test.ts` and type tests in `test/index.test-d.ts`)
- [ ] `pnpm run build` succeeds cleanly (CJS, ESM, `.d.ts`, `.d.mts`)
- [ ] `CHANGELOG.md` updated if bumping `package.json` version (validated by `.github/scripts/extract-changelog.mjs` in CI)
- [ ] `README.md` / `docs/types.md` updated if public API or exported types changed
- [ ] Zero runtime dependencies preserved
