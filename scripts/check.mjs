// pnpm check: types, lint and unit tests at the same time. Quiet when green, only the failing output when red.
import { exec } from 'node:child_process';

const run = (name) =>
  new Promise((resolve) => {
    exec(`pnpm -s ${name}`, { maxBuffer: 1e8, env: { ...process.env, NO_COLOR: '1' } }, (error, out, err) => {
      console.log(`${error ? 'FAILED' : 'ok    '} ${name}`);
      resolve(error ? `\n--- ${name}\n${(out + err).trim().split('\n').slice(0, 80).join('\n')}` : '');
    });
  });

const failures = (await Promise.all(['typecheck', 'lint', 'test'].map(run))).join('');
if (failures) {
  console.error(failures);
  process.exit(1);
}
