import {execFileSync} from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {afterAll, describe, expect, it} from 'vitest';

const repoRoot = resolve(import.meta.dirname, '..');
const oxlintBin = resolve(repoRoot, 'node_modules/.bin/oxlint');
const oxfmtBin = resolve(repoRoot, 'node_modules/.bin/oxfmt');
const tscBin = resolve(repoRoot, 'node_modules/.bin/tsc');

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function runBin(
  bin: string,
  args: string[],
  cwd: string,
): {status: number; stdout: string; stderr: string} {
  try {
    const stdout = execFileSync(bin, args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return {status: 0, stdout, stderr: ''};
  } catch (err: unknown) {
    const e = err as {status?: number; stdout?: string; stderr?: string};
    return {
      status: e.status ?? 1,
      stdout: e.stdout ?? '',
      stderr: e.stderr ?? '',
    };
  }
}

function setupFixtureSandbox(fixtureFiles: string[]): string {
  const dir = makeTempDir('luism-configs-fixture-');
  mkdirSync(join(dir, 'node_modules', '@types'), {recursive: true});
  for (const dep of ['oxlint', 'oxlint-tsgolint', 'oxfmt', 'typescript']) {
    symlinkSync(
      resolve(repoRoot, 'node_modules', dep),
      join(dir, 'node_modules', dep),
    );
  }
  symlinkSync(
    resolve(repoRoot, 'node_modules', '@types', 'node'),
    join(dir, 'node_modules', '@types', 'node'),
  );

  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({name: 'fixture-sandbox', type: 'module'}, null, 2),
  );
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify(
      {
        extends: resolve(repoRoot, 'tsconfig/node.json'),
        compilerOptions: {noEmit: true},
        include: ['src/**/*.ts'],
      },
      null,
      2,
    ),
  );
  writeFileSync(
    join(dir, 'oxlint.config.ts'),
    `import {defineConfig} from 'oxlint';\nimport node from '${resolve(repoRoot, 'dist/oxlint/node.js')}';\nexport default defineConfig({extends: [node]});\n`,
  );
  writeFileSync(
    join(dir, 'oxfmt.config.ts'),
    `import {defineConfig} from 'oxfmt';\nimport base from '${resolve(repoRoot, 'dist/oxfmt/index.js')}';\nexport default defineConfig({...base});\n`,
  );

  mkdirSync(join(dir, 'src'), {recursive: true});
  for (const file of fixtureFiles) {
    cpSync(resolve(repoRoot, 'tests/fixtures', file), join(dir, 'src', file));
  }
  return dir;
}

afterAll(() => {
  for (const dir of tempDirs) {
    rmSync(dir, {recursive: true, force: true});
  }
});

describe('@luism/configs exports and gts parity', () => {
  it('exports built oxlint, oxlint/node, and oxfmt modules', async () => {
    const oxlintBase = (await import('../dist/oxlint/index.js')).default;
    const oxlintNode = (await import('../dist/oxlint/node.js')).default;
    const oxfmtBase = (await import('../dist/oxfmt/index.js')).default;

    expect(oxlintBase.options?.typeAware).toBe(true);
    expect(oxlintBase.rules?.eqeqeq).toBe('error');
    expect(oxlintBase.rules?.['no-undef']).toBe('error');
    expect(oxlintBase.rules?.['no-unassigned-vars']).toBe('error');
    expect(oxlintNode.env?.node).toBe(true);
    expect(oxlintNode.plugins).toContain('node');
    expect(oxlintNode.rules?.['node/no-path-concat']).toBe('error');
    expect(oxlintNode.extends).toHaveLength(1);

    expect(oxfmtBase.printWidth).toBe(80);
    expect(oxfmtBase.useTabs).toBe(false);
    expect(oxfmtBase.bracketSpacing).toBe(false);
    expect(oxfmtBase.singleQuote).toBe(true);
    expect(oxfmtBase.trailingComma).toBe('all');
    expect(oxfmtBase.arrowParens).toBe('avoid');
    expect(oxfmtBase.endOfLine).toBe('lf');
    expect(oxfmtBase.insertFinalNewline).toBe(true);
    expect(oxfmtBase.sortPackageJson).toBe(false);
  });

  it('passes oxlint --type-aware on valid gts-style fixture', () => {
    const dir = setupFixtureSandbox(['valid.ts']);
    const res = runBin(oxlintBin, ['--type-aware', 'src/valid.ts'], dir);
    expect(res.status, res.stdout + res.stderr).toBe(0);
    expect(res.stdout + res.stderr).toContain('ban-ts-comment');
  });

  it('catches floating promises via oxlint --type-aware', () => {
    const dir = setupFixtureSandbox(['invalid-lint.ts']);
    const res = runBin(oxlintBin, ['--type-aware', 'src/invalid-lint.ts'], dir);
    expect(res.status).not.toBe(0);
    expect(res.stdout + res.stderr).toContain('no-floating-promises');
  });

  it('catches core gts ESLint and TypeScript rule violations', () => {
    const dir = setupFixtureSandbox(['invalid-rules.ts']);
    const res = runBin(
      oxlintBin,
      ['--type-aware', 'src/invalid-rules.ts'],
      dir,
    );
    const output = res.stdout + res.stderr;
    expect(res.status).not.toBe(0);
    expect(output).toContain('eqeqeq');
    expect(output).toContain('no-var');
    expect(output).toContain('prefer-arrow-callback');
    expect(output).toContain('no-explicit-any');
    expect(output).toContain('no-restricted-properties');
  });

  it('matches gts formatting rules in oxfmt --check', () => {
    const validDir = setupFixtureSandbox(['valid.ts']);
    const passRes = runBin(oxfmtBin, ['--check', 'src/valid.ts'], validDir);
    expect(passRes.status, passRes.stdout + passRes.stderr).toBe(0);

    const invalidDir = setupFixtureSandbox(['invalid-format.ts']);
    const failRes = runBin(
      oxfmtBin,
      ['--check', 'src/invalid-format.ts'],
      invalidDir,
    );
    expect(failRes.status).not.toBe(0);
  });

  it('enforces node rules, JS no-undef, and preserves package.json key order', () => {
    const dir = setupFixtureSandbox([]);
    writeFileSync(
      join(dir, 'src/node-bad.js'),
      'const p = __dirname + "/foo";\nconsole.log(undeclaredVar, p);\n',
    );
    const lintRes = runBin(oxlintBin, ['src/node-bad.js'], dir);
    const output = lintRes.stdout + lintRes.stderr;
    expect(lintRes.status).not.toBe(0);
    expect(output).toContain('no-path-concat');
    expect(output).toContain('no-undef');

    // package.json key order should not be reordered (sortPackageJson: false)
    writeFileSync(
      join(dir, 'package.json'),
      '{\n  "version": "1.0.0",\n  "name": "unsorted-pkg"\n}\n',
    );
    const fmtPkgRes = runBin(oxfmtBin, ['--check', 'package.json'], dir);
    expect(fmtPkgRes.status, fmtPkgRes.stdout + fmtPkgRes.stderr).toBe(0);
  });

  it('supports consuming packed @luism/configs exports in an isolated project', () => {
    const packDir = makeTempDir('luism-configs-pack-');
    const consumerDir = makeTempDir('luism-configs-consumer-');

    const packRes = runBin(
      'pnpm',
      ['pack', '--pack-destination', packDir],
      repoRoot,
    );
    expect(packRes.status, packRes.stdout + packRes.stderr).toBe(0);
    const tgzName = packRes.stdout.trim().split('\n').pop()!;

    const pkgDir = join(consumerDir, 'node_modules', '@luism', 'configs');
    mkdirSync(pkgDir, {recursive: true});
    execFileSync('tar', [
      '-xzf',
      tgzName,
      '-C',
      pkgDir,
      '--strip-components=1',
    ]);

    mkdirSync(join(consumerDir, 'node_modules', '@types'), {recursive: true});
    for (const dep of ['oxlint', 'oxlint-tsgolint', 'oxfmt', 'typescript']) {
      symlinkSync(
        resolve(repoRoot, 'node_modules', dep),
        join(consumerDir, 'node_modules', dep),
      );
    }
    symlinkSync(
      resolve(repoRoot, 'node_modules', '@types', 'node'),
      join(consumerDir, 'node_modules', '@types', 'node'),
    );

    writeFileSync(
      join(consumerDir, 'package.json'),
      JSON.stringify({name: 'consumer-smoke', type: 'module'}, null, 2),
    );
    writeFileSync(
      join(consumerDir, 'oxlint.config.ts'),
      "import {defineConfig} from 'oxlint';\nimport node from '@luism/configs/oxlint/node';\nexport default defineConfig({extends: [node], ignorePatterns: node.ignorePatterns});\n",
    );
    writeFileSync(
      join(consumerDir, 'oxfmt.config.ts'),
      "import {defineConfig} from 'oxfmt';\nimport base from '@luism/configs/oxfmt';\nexport default defineConfig({...base});\n",
    );
    writeFileSync(
      join(consumerDir, 'tsconfig.json'),
      JSON.stringify(
        {
          extends: '@luism/configs/tsconfig/node',
          compilerOptions: {noEmit: true},
          include: ['src/**/*.ts', 'oxlint.config.ts', 'oxfmt.config.ts'],
        },
        null,
        2,
      ),
    );

    mkdirSync(join(consumerDir, 'src'), {recursive: true});
    cpSync(
      resolve(repoRoot, 'tests/fixtures/valid.ts'),
      join(consumerDir, 'src/valid.ts'),
    );
    writeFileSync(
      join(consumerDir, 'src/node-check.ts'),
      'export function getNodeVersion(): string {\n  return process.version;\n}\n',
    );

    const tscRes = runBin(tscBin, ['--noEmit'], consumerDir);
    expect(tscRes.status, tscRes.stdout + tscRes.stderr).toBe(0);

    const lintRes = runBin(oxlintBin, ['--type-aware'], consumerDir);
    expect(lintRes.status, lintRes.stdout + lintRes.stderr).toBe(0);

    const fmtRes = runBin(oxfmtBin, ['--check', 'src'], consumerDir);
    expect(fmtRes.status, fmtRes.stdout + fmtRes.stderr).toBe(0);

    // Verify invalid-lint fails in consumer too
    cpSync(
      resolve(repoRoot, 'tests/fixtures/invalid-lint.ts'),
      join(consumerDir, 'src/invalid-lint.ts'),
    );
    const badLint = runBin(oxlintBin, ['--type-aware'], consumerDir);
    expect(badLint.status).not.toBe(0);
    expect(badLint.stdout + badLint.stderr).toContain('no-floating-promises');

    // Verify tsconfig/bundler preset resolves cleanly
    const bundlerConfig = JSON.parse(
      readFileSync(join(pkgDir, 'tsconfig', 'bundler.json'), 'utf8'),
    );
    expect(bundlerConfig.compilerOptions.moduleResolution).toBe('bundler');
  });
});
