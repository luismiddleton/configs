import {defineConfig} from 'oxlint';
import node from './dist/oxlint/node.js';

export default defineConfig({
  extends: [node],
  ignorePatterns: ['tests/fixtures/**'],
});
