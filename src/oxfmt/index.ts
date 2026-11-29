import type {OxfmtConfig} from 'oxfmt';

const config: OxfmtConfig = {
  printWidth: 80,
  tabWidth: 2,
  useTabs: false,
  semi: true,
  singleQuote: true,
  trailingComma: 'all',
  arrowParens: 'avoid',
  bracketSpacing: false,
  endOfLine: 'lf',
  insertFinalNewline: true,
  sortPackageJson: false,
  ignorePatterns: [
    'package-lock.json',
    'pnpm-lock.yaml',
    'yarn.lock',
    'bun.lock',
    'bun.lockb',
    '**/dist/**',
    '**/node_modules/**',
    '**/storybook-static/**',
  ],
};

export default config;
