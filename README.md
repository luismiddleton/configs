# @luism/configs

Shared `gts`-parity presets for Oxlint, Oxfmt, and TypeScript, plus Prettier, Vitest, and rslib.

## Install

```sh
pnpm add -D @luism/configs oxlint oxlint-tsgolint oxfmt typescript
```

## Presets

- `@luism/configs/oxlint` (`/node` for Node globals)
- `@luism/configs/oxfmt`
- `@luism/configs/tsconfig` (`/node`, `/bundler`)
- `@luism/configs/prettier`, `/vitest`, `/rslib`

## Usage

`oxlint.config.ts`:

```ts
import {defineConfig} from 'oxlint';
import node from '@luism/configs/oxlint/node';

export default defineConfig({
  extends: [node],
  ignorePatterns: node.ignorePatterns,
});
```

`oxfmt.config.ts`:

```ts
import {defineConfig} from 'oxfmt';
import oxfmtConfig from '@luism/configs/oxfmt';

export default defineConfig({...oxfmtConfig});
```

`tsconfig.json`:

```json
{"extends": "@luism/configs/tsconfig/node"}
```
