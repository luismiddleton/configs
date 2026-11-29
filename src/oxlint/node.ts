import type {OxlintConfig} from 'oxlint';
import base from './index.js';

const config: OxlintConfig = {
  extends: [base],
  ignorePatterns: base.ignorePatterns,
  env: {
    node: true,
  },
};

export default config;
