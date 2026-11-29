import type {OxfmtConfig} from 'oxfmt';

const config: OxfmtConfig = {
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
};

export default config;
