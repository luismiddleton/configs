import type {OxlintConfig} from 'oxlint';
import base from './index.js';

const config: OxlintConfig = {
  extends: [base],
  plugins: ['eslint', 'typescript', 'node'],
  ignorePatterns: base.ignorePatterns,
  env: {
    ...base.env,
    node: true,
  },
  rules: {
    'node/no-exports-assign': 'error',
    'node/no-new-require': 'error',
    'node/no-path-concat': 'error',
  },
};

export default config;
