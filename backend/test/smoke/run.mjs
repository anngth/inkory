// Black-box API smoke tests against a running backend (and optionally the
// frontend's /api proxy). Usage:
//   npm run test:e2e                         # BASE=http://localhost:3000
//   BASE=http://localhost:5173/api npm run test:e2e
// The auth routes are rate limited (10/min/IP). The security suite needs a
// fresh budget, so the runner waits for the window before it unless the
// backend was started with a higher THROTTLE_AUTH_LIMIT and SMOKE_WAIT=0.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const dir = path.dirname(fileURLToPath(import.meta.url));
const wait = Number(process.env.SMOKE_WAIT ?? 61);
const suites = ['api.e2e.mjs', 'concurrency.e2e.mjs', 'security.e2e.mjs'];
let failed = 0;

for (const [i, suite] of suites.entries()) {
  if (suite === 'security.e2e.mjs' && i > 0 && wait > 0) {
    console.log(`\n… waiting ${wait}s for the auth rate-limit window`);
    await new Promise(r => setTimeout(r, wait * 1000));
  }
  console.log(`\n▶ ${suite} (BASE=${process.env.BASE || 'http://localhost:3000'})`);
  const r = spawnSync(process.execPath, [path.join(dir, suite)], { stdio: 'inherit', env: process.env });
  if (r.status !== 0) failed++;
}

console.log(failed ? `\n✖ ${failed} suite(s) failed` : '\n✔ all smoke suites passed');
process.exit(failed ? 1 : 0);
