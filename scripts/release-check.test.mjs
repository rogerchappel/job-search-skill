import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const smoke = new URL('./package-smoke.mjs', import.meta.url);

function run(command, args, options = {}) {
  return spawnSync(command, args, { cwd: fileURLToPath(root), encoding: 'utf8', ...options });
}

test('package smoke requires the full published skill, documentation, and sample fixture set', () => {
  const source = readFileSync(smoke, 'utf8');
  const required = [
    'SKILL.md', 'README.md', 'LICENSE', 'SECURITY.md', 'CHANGELOG.md',
    'scripts/validate.mjs', 'scripts/package-smoke.mjs',
    'fixtures/sample-resume.md', 'fixtures/sample-job-posting.md',
    'docs/role-fit-brief-template.md'
  ];
  const declared = [...source.matchAll(/^\s*'([^']+)'[,]?\s*$/gm)].map((match) => match[1]);
  for (const file of required) assert.ok(declared.includes(file), `package smoke must require ${file}`);
});

test('release:check runs validation, tests, and package smoke without reinstalling dependencies', () => {
  const script = packageJson.scripts['release:check'];
  assert.equal(script, 'npm run check && npm test && npm run package:smoke');
  assert.doesNotMatch(script, /npm ci/);

  const result = run('npm', ['run', 'release:check']);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /> job-search-skill@[^\n]+ check/);
  assert.match(result.stdout, /> job-search-skill@[^\n]+ test/);
  assert.match(result.stdout, /> job-search-skill@[^\n]+ package:smoke/);
  assert.match(result.stdout, /job-search-skill package smoke ok/);
});

test('CI installs locked dependencies once before running release:check', () => {
  const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  assert.equal((workflow.match(/^\s+run: npm ci\s*$/gm) ?? []).length, 1);
  assert.equal((workflow.match(/^\s+run: npm run release:check\s*$/gm) ?? []).length, 1);
});

// Keep the smoke manifest tied to the actual npm pack dry-run, not only its source declarations.
test('package smoke passes against npm pack dry-run', () => {
  const result = run(process.execPath, [fileURLToPath(smoke)]);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /Verified \d+ generated package entries/);
});
