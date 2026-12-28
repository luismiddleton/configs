# Semantic Versioning & Changeset Workflow

This document defines the semantic versioning standards, Changeset workflows, and release automation for `@luism/configs`.

---

## 1. When a Changeset is Required

We use **[Changesets](https://github.com/changesets/changesets)** to manage version bumps, changelog generation, and automated releases.

### A Changeset IS Required For:

- **Rule & Preset Fixes**: Any fix to `oxlint`, `oxfmt`, `tsconfig`, `prettier`, `vitest`, or `rslib` presets.
- **New Presets & Exports**: New subpath exports, rule additions, or configuration options.
- **Breaking Changes**: Removing or renaming subpath exports, enabling stricter lint/compiler rules that break compliant consumers, or raising minimum `peerDependencies` versions.
- **Package Metadata & Types**: Alterations to exported TypeScript types, `exports`, or `peerDependencies` that impact consumers.

### A Changeset is NOT Required (Optional) For:

- Pure documentation updates (e.g., changes to `README.md`, `docs/`, `AGENTS.md`).
- Internal test suite or fixture updates that do not alter distributed presets.
- Internal refactoring without behavioral changes.
- CI/CD workflow updates or repository-only dev tooling changes (unless a package release is desired).

---

## 2. SemVer Bump Classifications

`@luism/configs` adheres strictly to [Semantic Versioning 2.0.0](https://semver.org/). When creating a changeset, select the appropriate bump type based on consumer impact:

| Bump Type   | Impact Level                 | Description & Examples                                                                                                                                                                                                                                                                    |
| :---------- | :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`major`** | Breaking Changes             | - Removing or renaming subpath exports (`./oxlint`, `./oxfmt`, `./tsconfig/*`, etc.).<br>- Enabling stricter `oxlint` rules or `tsconfig` flags that break previously compliant consumers.<br>- Raising minimum `peerDependencies` major versions or dropping supported Node.js versions. |
| **`minor`** | Backward-Compatible Features | - Introducing new subpath exports or tool presets.<br>- Adding opt-in configuration helpers or backward-compatible preset options.<br>- Relaxing overly strict rules without breaking existing consumers.                                                                                 |
| **`patch`** | Backward-Compatible Fixes    | - Fixing preset rule bugs, `ignorePatterns`, or formatting defaults.<br>- Fixing exported TypeScript declaration issues.<br>- Internal build or packaging adjustments without breaking consumer usage.                                                                                    |

---

## 3. Creating and Managing Changesets

### Generating a New Changeset

Run the following interactive CLI command:

```bash
pnpm changeset
```

1. **Select Package**: Choose `@luism/configs`.
2. **Select Bump Type**: Choose `patch`, `minor`, or `major` based on the classification matrix above.
3. **Provide Summary**: Enter a clear, concise description written from the perspective of package consumers.

### Changeset Writing Conventions

- **Clear Consumer Focus**: Explain _what_ changed and _why_ it matters to the developer consuming the presets.
- **Include Migration Notes for Breaking Changes**: If introducing a breaking change or stricter rule, explain what consumers need to update.
- **Refer to Related Issues**: Include issue or PR numbers if applicable (e.g., `Fixes #12`).

_Example changeset summary:_

```markdown
---
'@luism/configs': patch
---

Include `node` environment globals in the `@luism/configs/oxlint/node` preset.
```

### Checking Changeset Status

To verify pending changesets and anticipated version bumps before committing:

```bash
pnpm changeset status
```

---

## 4. Release Automation & CI Lifecycle

Releases are automated via GitHub Actions in [`.github/workflows/release.yml`](../.github/workflows/release.yml):

```mermaid
flowchart TD
    PR["Pull Request with Changeset"] --> Merge["Merge to main"]
    Merge --> StageCheck["stage-check: Build, Check, Test, Dry-Run"]
    StageCheck --> ReleaseAction["Changesets Action in CI"]
    ReleaseAction --> CheckPR{"Open Release PR exists?"}
    CheckPR -- No --> OpenPR["Create 'chore: update versions' PR"]
    CheckPR -- Yes --> UpdatePR["Update pending release PR with changelog & bump"]
    OpenPR --> MaintainerMerge["Maintainer merges Release PR"]
    UpdatePR --> MaintainerMerge
    MaintainerMerge --> PublishStep["Build and run npm stage publish (OIDC provenance)"]
    PublishStep --> Finalize["Manual finalize-release: Verify npm, tag vX.Y.Z, create GitHub Release"]
```

1. **Pre-flight Validation (`stage-check`)**: Every PR and push to `main` runs `pnpm build`, `pnpm check && pnpm test`, and `pnpm publish --dry-run --no-git-checks`.
2. **Continuous Aggregation (`publish`)**: When PRs with changesets merge to `main`, `changesets/action@v1` runs `pnpm ci:version` (`changeset version`) to open or update the `chore: update versions` PR.
3. **Staged npm Publishing (`publish`)**: When the release PR merges to `main`, `changesets/action@v1` runs `pnpm ci:publish` ([`.github/scripts/stage-publish.mjs`](../.github/scripts/stage-publish.mjs)) to build and execute `npm stage publish` with npm OIDC trusted publishing and provenance.
4. **Tag & GitHub Release (`finalize-release`)**: After approving the staged npm release, manually trigger the `finalize-release` workflow on `main` to verify the version is live on npm, push `v<version>` via `pnpm changeset tag`, and create the GitHub Release.
