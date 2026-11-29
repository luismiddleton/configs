# Implementation Plan: `gts`-Parity Oxlint, Oxfmt & TypeScript Configs in `@luism/configs`

**Tracking Issue**: [luismiddleton/configs#2](https://github.com/luismiddleton/configs/issues/2)  
**Target Repository**: [`luismiddleton/configs`](https://github.com/luismiddleton/configs) (`/Users/luismiddleton/code/configs`)

---

## Goal Description

Add shareable, `gts@7.0.0`-parity **Oxlint**, **Oxfmt**, and **TypeScript (`tsconfig`)** configurations to `@luism/configs`, relying directly on the Oxc toolchain (`oxlint`, `oxlint-tsgolint`, `oxfmt`) for linting, type-aware analysis, formatting, and `--fix`—with **no custom CLI wrapper**.

---

## Finalized Design Decisions

1. **Repository & Package**: House all configs in `@luism/configs` (`luismiddleton/configs`, cloned at `/Users/luismiddleton/code/configs`).
2. **Formatting Defaults**: Match `gts/.prettierrc.json` (`bracketSpacing: false`, `singleQuote: true`, `trailingComma: "all"`, `arrowParens: "avoid"`, `printWidth: 80`, `tabWidth: 2`, `semi: true`).
3. **Exported Presets**:
   - **Oxlint**: Base `./oxlint` (`gts` parity + `typeAware: true`) and `./oxlint/node` (Node environment/globals preset).
   - **Oxfmt**: `./oxfmt` (`gts` formatting parity + default ignore patterns).
   - **TypeScript**: `./tsconfig` (mirrors `gts/tsconfig-google.json`), `./tsconfig/bundler` (`ESNext` + `bundler` module resolution), and `./tsconfig/node` (`NodeNext`).
4. **Build & Peer Dependency Fixes**:
   - Enable `dts: true` in `rslib.config.ts` and `"types"` conditions in `package.json` `exports`.
   - Mark all tool `peerDependencies` (`@rslib/core`, `prettier`, `vitest`, `oxlint`, `oxlint-tsgolint`, `oxfmt`) as `"optional": true` via `peerDependenciesMeta`.
   - Run `pnpm build` inside `ci:publish` so `dist/` is always generated before Changesets publishes.

---

## Architecture & Rule Mapping

```mermaid
flowchart LR
    Pkg["@luism/configs"]
    Pkg --> OxlintBase["./oxlint -> dist/oxlint/index.mjs"]
    Pkg --> OxlintNode["./oxlint/node -> dist/oxlint/node.mjs"]
    Pkg --> Oxfmt["./oxfmt -> dist/oxfmt/index.mjs"]
    Pkg --> TsBase["./tsconfig -> tsconfig/base.json"]
    Pkg --> TsBundler["./tsconfig/bundler -> tsconfig/bundler.json"]
    Pkg --> TsNode["./tsconfig/node -> tsconfig/node.json"]

    Consumer["Consumer Repository"]
    OxlintBase -->|"oxlint.config.ts: extends"| CLI1["oxlint --type-aware / --fix"]
    Oxfmt -->|'oxfmt.config.ts: ...oxfmt'| CLI2["oxfmt --check / --write"]
    TsBundler -->|'tsconfig.json: extends'| CLI3["tsc --noEmit"]
```

### Why Type-Only Imports + `oxlint.config.ts` / `oxfmt.config.ts`

- Oxlint's `.oxlintrc.json` cannot resolve npm package names in `"extends"`, and Oxfmt's `.oxfmtrc.json` has no `"extends"` keyword.
- Exporting plain objects typed with `import type { OxlintConfig } from 'oxlint'` and `import type { OxfmtConfig } from 'oxfmt'` (matching `src/prettier/index.ts`) ensures zero runtime coupling to `oxlint`/`oxfmt` inside `@luism/configs` while giving consumers full TypeScript type checking in `oxlint.config.ts` and `oxfmt.config.ts`.

### `gts@7.0.0` -> Oxlint & Oxfmt Parity Matrix

| Source (`gts@7.0.0`)                                                                                                                                                                                                                                                         | Target in `@luism/configs`                                         | Notes                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `eslint.configs.recommended`, `block-scoped-var`, `eqeqeq`, `no-var`, `prefer-const`, `prefer-arrow-callback`, `no-restricted-properties` (`describe.only`, `it.only`)                                                                                                       | `eslint/*` rules in `src/oxlint/index.ts`                          | Native Oxlint rules                                                                        |
| `tseslint.configs.recommended`, `@typescript-eslint/ban-ts-comment` (`warn`), `gts` explicit `off` overrides (`no-non-null-assertion`, `no-empty-function`, `no-require-imports`, `no-empty-object-type`, `explicit-function-return-type`, `explicit-module-boundary-types`) | `typescript/*` rules in `src/oxlint/index.ts`                      | Full rule list verified via `@oxlint/migrate --type-aware --details` during implementation |
| `@typescript-eslint/no-floating-promises` (`error`)                                                                                                                                                                                                                          | `typescript/no-floating-promises` + `options: { typeAware: true }` | Uses `oxlint-tsgolint` in consumer repos                                                   |
| `prettier/prettier`, `eslint-config-prettier`, `eol-last`, `no-trailing-spaces`, `quotes`                                                                                                                                                                                    | Handled by Oxfmt (`src/oxfmt/index.ts`)                            | Eliminates ESLint/Prettier overlap                                                         |
| `gts/.prettierrc.json` (`bracketSpacing: false`, `singleQuote: true`, `trailingComma: "all"`, `arrowParens: "avoid"`)                                                                                                                                                        | `src/oxfmt/index.ts`                                               | Explicitly sets `printWidth: 80` (Oxfmt defaults to `100`)                                 |
| `gts/tsconfig-google.json`                                                                                                                                                                                                                                                   | `tsconfig/base.json` (+ `bundler.json`, `node.json`)               | Consumed via `"extends": "@luism/configs/tsconfig*"`                                       |

---

## Proposed Changes

### 1. Build, Type Declarations & Package Metadata

#### [MODIFY] rslib.config.ts

Enable `.d.ts` emission on the ESM build and align target syntax (`node 20` / `node 18`):

```ts
import {defineConfig} from '@rslib/core';

export default defineConfig({
  source: {
    entry: {
      index: ['./src/**'],
    },
  },
  lib: [
    {
      format: 'esm',
      syntax: ['node 18'],
      bundle: false,
      dts: true,
    },
    {
      format: 'cjs',
      syntax: ['node 18'],
      bundle: false,
    },
  ],
});
```

#### [MODIFY] package.json

- Add `"files": ["dist", "tsconfig"]`.
- Update `"exports"` with `"types"` conditions for existing (`./prettier`, `./rslib`, `./vitest`) and new (`./oxlint`, `./oxlint/node`, `./oxfmt`, `./tsconfig`, `./tsconfig/bundler`, `./tsconfig/node`) entrypoints:
  ```json
  "exports": {
    "./oxlint": {
      "types": "./dist/oxlint/index.d.ts",
      "import": "./dist/oxlint/index.mjs",
      "require": "./dist/oxlint/index.cjs"
    },
    "./oxlint/node": {
      "types": "./dist/oxlint/node.d.ts",
      "import": "./dist/oxlint/node.mjs",
      "require": "./dist/oxlint/node.cjs"
    },
    "./oxfmt": {
      "types": "./dist/oxfmt/index.d.ts",
      "import": "./dist/oxfmt/index.mjs",
      "require": "./dist/oxfmt/index.cjs"
    },
    "./tsconfig": "./tsconfig/base.json",
    "./tsconfig/bundler": "./tsconfig/bundler.json",
    "./tsconfig/node": "./tsconfig/node.json",
    "./prettier": {
      "types": "./dist/prettier/index.d.ts",
      "import": "./dist/prettier/index.mjs",
      "require": "./dist/prettier/index.cjs"
    },
    "./rslib": {
      "types": "./dist/rslib/index.d.ts",
      "import": "./dist/rslib/index.mjs",
      "require": "./dist/rslib/index.cjs"
    },
    "./vitest": {
      "types": "./dist/vitest/index.d.ts",
      "import": "./dist/vitest/index.mjs",
      "require": "./dist/vitest/index.cjs"
    }
  }
  ```
- Add `oxfmt`, `oxlint`, `oxlint-tsgolint` (and `vitest`) to `devDependencies`.
- Add `oxfmt`, `oxlint`, `oxlint-tsgolint` to `peerDependencies` and add `peerDependenciesMeta` marking all tool peers (`@rslib/core`, `prettier`, `vitest`, `oxlint`, `oxlint-tsgolint`, `oxfmt`) as `"optional": true`.
- Update `"scripts"`:
  ```json
  "scripts": {
    "build": "rslib build",
    "lint": "oxlint --type-aware",
    "lint:fix": "oxlint --type-aware --fix",
    "format": "oxfmt --write",
    "format:check": "oxfmt --check",
    "test": "vitest run",
    "changeset": "changeset",
    "ci:publish": "pnpm build && pnpm publish -r --access=public"
  }
  ```

---

### 2. Oxlint Presets

#### [NEW] src/oxlint/index.ts

```ts
import type {OxlintConfig} from 'oxlint';

const config = {
  plugins: ['eslint', 'typescript'],
  options: {
    typeAware: true,
  },
  ignorePatterns: [
    '**/dist/**',
    '**/node_modules/**',
    'build/**',
    'coverage/**',
  ],
  rules: {
    'eslint/block-scoped-var': 'error',
    'eslint/eqeqeq': 'error',
    'eslint/no-var': 'error',
    'eslint/prefer-const': 'error',
    'eslint/prefer-arrow-callback': 'error',
    'eslint/no-restricted-properties': [
      'error',
      {object: 'describe', property: 'only'},
      {object: 'it', property: 'only'},
    ],
    'typescript/ban-ts-comment': 'warn',
    'typescript/no-floating-promises': 'error',
    'typescript/no-non-null-assertion': 'off',
    'typescript/no-empty-function': 'off',
    'typescript/no-require-imports': 'off',
    'typescript/no-empty-object-type': 'off',
    'typescript/explicit-function-return-type': 'off',
    'typescript/explicit-module-boundary-types': 'off',
    'eslint/no-use-before-define': 'off',
    'eslint/no-dupe-class-members': 'off',
    'eslint/require-atomic-updates': 'off',
  },
} satisfies OxlintConfig;

export default config;
```

_(Run `pnpm dlx @oxlint/migrate --type-aware --details` against `gts` config during implementation to verify no rules from `eslint.configs.recommended` or `tseslint.configs.recommended` are missed.)_

#### [NEW] src/oxlint/node.ts

```ts
import type {OxlintConfig} from 'oxlint';
import base from './index.js';

const config = {
  extends: [base],
  env: {
    node: true,
  },
} satisfies OxlintConfig;

export default config;
```

---

### 3. Oxfmt Preset (`gts` Parity)

#### [NEW] src/oxfmt/index.ts

```ts
import type {OxfmtConfig} from 'oxfmt';

const config = {
  printWidth: 80,
  tabWidth: 2,
  semi: true,
  singleQuote: true,
  trailingComma: 'all',
  arrowParens: 'avoid',
  bracketSpacing: false,
  ignorePatterns: [
    'package-lock.json',
    'pnpm-lock.yaml',
    'yarn.lock',
    '**/dist/**',
    '**/node_modules/**',
    '**/storybook-static/**',
  ],
} satisfies OxfmtConfig;

export default config;
```

---

### 4. TypeScript Presets

#### [NEW] tsconfig/base.json

Mirrors `gts/tsconfig-google.json`:

```json
{
  "compilerOptions": {
    "allowUnreachableCode": false,
    "allowUnusedLabels": false,
    "composite": true,
    "forceConsistentCasingInFileNames": true,
    "lib": ["ES2023"],
    "module": "commonjs",
    "noEmitOnError": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitReturns": true,
    "pretty": true,
    "sourceMap": true,
    "stripInternal": true,
    "strict": true,
    "target": "ES2022"
  },
  "exclude": ["node_modules"]
}
```

#### [NEW] tsconfig/bundler.json

```json
{
  "extends": "./base.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

#### [NEW] tsconfig/node.json

```json
{
  "extends": "./base.json",
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2023"],
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

---

### 5. Self-Dogfooding, Tests, CI & Documentation

#### [NEW] tsconfig.json, oxlint.config.ts, oxfmt.config.ts

Dogfood `@luism/configs`'s own presets inside the repository (`tsconfig.json` extending `./tsconfig/node.json`, `oxlint.config.ts` extending `./src/oxlint/node.ts`, `oxfmt.config.ts` spreading `./src/oxfmt/index.ts`).

#### [NEW] tests/oxlint.test.ts, tests/oxfmt.test.ts, tests/tsconfig.test.ts & fixtures/

Automated Vitest integration suite verifying built `dist/` outputs and `tsconfig/*.json` presets.

#### [NEW] .github/workflows/ci.yml

Run `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm lint`, `pnpm format:check`, and `pnpm test` on pull requests and pushes to `main`.

#### [MODIFY] README.md

Update table of contents and usage guide with `@luism/configs/oxlint`, `@luism/configs/oxlint/node`, `@luism/configs/oxfmt`, `@luism/configs/tsconfig*`, required peer dependencies, and consumer `package.json` scripts.

#### [NEW] .changeset/<change>.md

Changeset entry to bump and publish the new exports.

---

### Consumer Repository Adoption Example (Zero Custom CLI)

```json
{
  "scripts": {
    "lint": "oxlint --type-aware",
    "lint:fix": "oxlint --type-aware --fix",
    "format": "oxfmt --write",
    "format:check": "oxfmt --check",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@luism/configs": "^0.1.0",
    "oxfmt": "^...",
    "oxlint": "^...",
    "oxlint-tsgolint": "^...",
    "typescript": "^5.9.0"
  }
}
```

```ts
// oxlint.config.ts
import {defineConfig} from 'oxlint';
import node from '@luism/configs/oxlint/node';

export default defineConfig({
  extends: [node],
});
```

```ts
// oxfmt.config.ts
import {defineConfig} from 'oxfmt';
import oxfmtConfig from '@luism/configs/oxfmt';

export default defineConfig({
  ...oxfmtConfig,
});
```

```json
// tsconfig.json
{
  "extends": "@luism/configs/tsconfig/node"
}
```

---

## Verification Plan

### Automated Tests

1. **Build & Declarations**:
   - `pnpm build` -> verify `.mjs`, `.cjs`, and `.d.ts` files exist in `dist/oxlint/`, `dist/oxfmt/`, `dist/prettier/`, `dist/rslib/`, `dist/vitest/`.
2. **Self-Dogfooding**:
   - `pnpm run lint` (`oxlint --type-aware`)
   - `pnpm run format:check` (`oxfmt --check`)
3. **Rule & Formatting Parity Suite (`pnpm test`)**:
   - Run `oxlint --type-aware` against fixtures confirming failure on:
     - Unawaited promises (`typescript/no-floating-promises`)
     - `==` / `!=` (`eslint/eqeqeq`)
     - `var` (`eslint/no-var`)
     - `describe.only` / `it.only` (`eslint/no-restricted-properties`)
     - Function expression callbacks (`eslint/prefer-arrow-callback`)
   - Confirm pass on `gts`-permitted patterns (`!`, empty functions, `ban-ts-comment` warning only).
   - Run `oxfmt --check` against `gts`-formatted fixtures (`bracketSpacing: false`, `trailingComma: "all"`, `arrowParens: "avoid"`, `singleQuote: true`, `printWidth: 80`).
4. **Consumer `pnpm pack` Smoke Test**:
   - Pack `@luism/configs`, install into an isolated temp consumer repo with `oxlint`, `oxlint-tsgolint`, `oxfmt`, and `typescript`, and verify `oxlint --type-aware`, `oxfmt --check`, and `tsc --noEmit` succeed on valid files and fail on violations.

### Manual Verification

- Open the temp consumer project in VS Code with the Oxc extension enabled to confirm `oxlint.config.ts` and `oxfmt.config.ts` auto-resolve diagnostics and format-on-save cleanly.
