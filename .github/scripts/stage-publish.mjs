import {execSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const pkg = JSON.parse(
  readFileSync(new URL('../../package.json', import.meta.url), 'utf8'),
);
const spec = `${pkg.name}@${pkg.version}`;

let liveVersion = '';
try {
  liveVersion = execSync(`npm view ${JSON.stringify(spec)} version`, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
} catch {
  // Package or version is not yet published on npm
}

if (liveVersion === pkg.version) {
  console.log(
    `${spec} is already published on npm; skipping npm stage publish.`,
  );
  process.exit(0);
}

execSync('pnpm build && npm stage publish', {stdio: 'inherit'});
