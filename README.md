# @luism/configs

Shared configurations for TypeScript tooling, including `gts`-parity **Oxlint**, **Oxfmt**, and **TypeScript (`tsconfig`)** presets, alongside Prettier, Vitest, and rslib configurations.

## Table of Contents

- [Purpose](#purpose)
- [Available Entrypoints](#available-entrypoints)
- [Usage (Oxlint, Oxfmt & TypeScript)](#usage-oxlint-oxfmt--typescript)
- [Other Tooling](#other-tooling)
- [Author](#author)
- [License](#license)

## Purpose

- Replace `gts` (ESLint + Prettier) with fast, native Oxc (`oxlint` + `oxfmt`) presets while preserving Google TypeScript Style (`gts`) rule and formatting semantics.
- Centralize and share configuration files across repositories with zero custom CLI wrapper—all linting, fixing, and formatting run directly via `oxlint` and `oxfmt`.

## Available Entrypoints

| Tool               | Import / Extends Path             | Description                                                                                                                            |
| ------------------ | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Oxlint (Base)      | `@luism/configs/oxlint`           | `gts@7.0.0`-parity ESLint + TypeScript ruleset (`typeAware: true`)                                                                     |
| Oxlint (Node)      | `@luism/configs/oxlint/node`      | Base preset + `node` environment globals                                                                                               |
| Oxfmt              | `@luism/configs/oxfmt`            | `gts` Prettier preset (`bracketSpacing: false`, `singleQuote: true`, `trailingComma: "all"`, `arrowParens: "avoid"`, `printWidth: 80`) |
| TSConfig (Base)    | `@luism/configs/tsconfig`         | `gts/tsconfig-google.json` baseline                                                                                                    |
| TSConfig (Bundler) | `@luism/configs/tsconfig/bundler` | Extends base with `ESNext` + `bundler` resolution + DOM libs                                                                           |
| TSConfig (Node)    | `@luism/configs/tsconfig/node`    | Extends base with `NodeNext` module & resolution                                                                                       |
| Prettier           | `@luism/configs/prettier`         | Legacy Prettier config                                                                                                                 |
| Vitest             | `@luism/configs/vitest`           | Shared Vitest config                                                                                                                   |
| rslib              | `@luism/configs/rslib`            | Shared rslib build config                                                                                                              |

## Usage (Oxlint, Oxfmt & TypeScript)

1. Install `@luism/configs` and the Oxc peer dependencies in your repository:

   ```sh
   pnpm add -D @luism/configs oxlint oxlint-tsgolint oxfmt typescript
   ```

2. Create `oxlint.config.ts`:

   ```ts
   import {defineConfig} from 'oxlint';
   import node from '@luism/configs/oxlint/node';

   export default defineConfig({
     extends: [node],
     // Oxlint does not inherit ignorePatterns via extends; reuse node.ignorePatterns
     // (in addition to .gitignore) to skip dist/node_modules if needed.
     ignorePatterns: node.ignorePatterns,
   });
   ```

3. Create `oxfmt.config.ts`:

   ```ts
   import {defineConfig} from 'oxfmt';
   import oxfmtConfig from '@luism/configs/oxfmt';

   export default defineConfig({
     ...oxfmtConfig,
   });
   ```

4. Extend `@luism/configs/tsconfig` (or `/bundler` or `/node`) in `tsconfig.json`:

   ```json
   {
     "extends": "@luism/configs/tsconfig/node"
   }
   ```

5. Add scripts to `package.json`:

   ```json
   {
     "scripts": {
       "lint": "oxlint --type-aware",
       "lint:fix": "oxlint --type-aware --fix",
       "format": "oxfmt --write",
       "format:check": "oxfmt --check",
       "typecheck": "tsc --noEmit"
     }
   }
   ```

## Other Tooling

Legacy presets are also available at:

- `@luism/configs/prettier`
- `@luism/configs/vitest`
- `@luism/configs/rslib`

## Author

Luis Middleton

## License

MIT
