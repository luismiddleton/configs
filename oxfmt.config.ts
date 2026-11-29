import {defineConfig} from 'oxfmt';
import base from './dist/oxfmt/index.js';

export default defineConfig({
  ...base,
  ignorePatterns: [...(base.ignorePatterns ?? []), 'tests/fixtures/**'],
});
