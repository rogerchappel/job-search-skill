import assert from 'node:assert/strict';
import { chmodSync, cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const validator = path.join(root, 'scripts', 'validate.mjs');
const artifacts = [
  ['node_modules/probe.txt', 'node_modules/probe.txt'],
  ['coverage/probe.txt', 'coverage/probe.txt'],
  ['dist/probe.txt', 'dist/probe.txt'],
  ['debug.log', 'debug.log'],
  ['debug.log.old', 'debug.log.old'],
  ['logs/debug.log.1', 'logs/debug.log.1'],
  ['.DS_Store', '.DS_Store']
];

function fixture() {
  const directory = mkdtempSync(path.join(tmpdir(), 'job-search-validate-'));
  for (const entry of ['README.md', 'SKILL.md', 'LICENSE', 'SECURITY.md', 'CHANGELOG.md', 'package.json', '.gitignore', 'fixtures', 'docs', 'scripts']) {
    cpSync(path.join(root, entry), path.join(directory, entry), { recursive: true });
  }
  const git = (args) => spawnSync('git', args, { cwd: directory, encoding: 'utf8' });
  assert.equal(git(['init', '--quiet']).status, 0);
  assert.equal(git(['add', '.']).status, 0);
  return directory;
}

test('accepts synthetic fixture labels regardless of case', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const resume = path.join(directory, 'fixtures', 'sample-resume.md');
  const posting = path.join(directory, 'fixtures', 'sample-job-posting.md');
  const resumeText = readFileSync(resume, 'utf8');
  const postingText = readFileSync(posting, 'utf8');
  writeFileSync(resume, resumeText.replace(/synthetic/gi, 'SYNTHETIC'));
  writeFileSync(posting, postingText.replace(/synthetic/gi, 'sYnThEtIc'));

  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

test('rejects fixtures without a synthetic label', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  for (const name of ['sample-resume.md', 'sample-job-posting.md']) {
    const target = path.join(directory, 'fixtures', name);
    const text = readFileSync(target, 'utf8');
    writeFileSync(target, text.replace(/synthetic/gi, 'example'));
  }
  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /fixtures must be clearly marked synthetic/);
});

test('skips git artifact inventory outside a worktree while retaining artifact checks', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  rmSync(path.join(directory, '.git'), { recursive: true, force: true });
  writeFileSync(path.join(directory, 'debug.log'), 'local artifact\n');

  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Not inside a git work tree; skipping artifact hygiene check\./);
  assert.match(result.stdout, /job-search-skill release checks passed/);
});

test('rejects a role-fit brief template missing a required section', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const template = path.join(directory, 'docs', 'role-fit-brief-template.md');
  const text = readFileSync(template, 'utf8');
  writeFileSync(template, text.replace('## Evidence Match\n', ''));

  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /^- docs\/role-fit-brief-template\.md missing ## Evidence Match$/m);
});

test('accepts a clean isolated checkout', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

test('documented fresh-checkout setup passes the release check', { skip: process.env.JOB_SEARCH_SETUP_INTEGRATION !== '1' || process.env.JOB_SEARCH_SETUP_CHILD === '1' }, (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));

  const install = spawnSync('npm', ['ci'], { cwd: directory, encoding: 'utf8' });
  assert.equal(install.status, 0, install.stderr);
  const release = spawnSync('npm', ['run', 'release:check'], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, JOB_SEARCH_SETUP_CHILD: '1' }
  });
  assert.equal(release.status, 0, release.stderr);
});

test('rejects duplicate scripts.test keys instead of silently accepting JSON last-wins behavior', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const packagePath = path.join(directory, 'package.json');
  const packageText = readFileSync(packagePath, 'utf8');
  writeFileSync(packagePath, packageText.replace('\"test\": \"node --test scripts/validate.test.mjs scripts/release-check.test.mjs scripts/duplicate-scripts.test.mjs\",', '\"test\": \"node --test scripts/validate.test.mjs\",\n    \"test\": \"node --test scripts/validate.test.mjs scripts/release-check.test.mjs scripts/duplicate-scripts.test.mjs\",'));

  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /^- package\.json contains duplicate script keys: test$/m);
});

test('rejects an unclosed scripts object with a clear validation error', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const packagePath = path.join(directory, 'package.json');
  const packageText = readFileSync(packagePath, 'utf8');
  const scriptsStart = packageText.indexOf('  "scripts": {');
  const scriptsEnd = packageText.indexOf('  },', scriptsStart);
  writeFileSync(packagePath, `${packageText.slice(0, scriptsStart)}  "scripts": {\n${packageText.slice(scriptsStart + 16, scriptsEnd)}`);

  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /^- package\.json contains an unclosed scripts object$/m);
  assert.doesNotMatch(result.stderr, /SyntaxError|JSON\.parse/);
});

test('reports malformed package.json without a stack trace', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  writeFileSync(path.join(directory, 'package.json'), '{ malformed json');

  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /^- package\.json contains invalid JSON$/m);
  assert.doesNotMatch(result.stderr, /(?:SyntaxError|JSON\.parse|validate\.mjs:\d+)/);
});

test('reports a missing required job-posting fixture without a stack trace', (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  unlinkSync(path.join(directory, 'fixtures', 'sample-job-posting.md'));

  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /^- fixtures\/sample-job-posting\.md is missing or unreadable$/m);
  assert.doesNotMatch(result.stderr, /(?:Error: ENOENT|node:fs|validate\.mjs:\d+)/);
});

const requiredFiles = [
  'README.md',
  'package.json',
  'SKILL.md',
  'LICENSE',
  'SECURITY.md',
  'CHANGELOG.md',
  'fixtures/sample-resume.md',
  'fixtures/sample-job-posting.md',
  'docs/role-fit-brief-template.md'
];

for (const requiredFile of requiredFiles) {
  test(`reports missing required file ${requiredFile} without a stack trace`, (t) => {
    const directory = fixture();
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    unlinkSync(path.join(directory, requiredFile));

    const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, new RegExp(`^- ${requiredFile.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} is missing or unreadable$`, 'm'));
    assert.doesNotMatch(result.stderr, /(?:Error: ENOENT|node:fs|validate\.mjs:\d+)/);
  });
}

test('reports an unreadable required input without a stack trace', { skip: process.getuid?.() === 0 }, (t) => {
  const directory = fixture();
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  chmodSync(path.join(directory, 'README.md'), 0o000);

  const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /^- README\.md is missing or unreadable$/m);
  assert.doesNotMatch(result.stderr, /(?:Error: EACCES|node:fs|validate\.mjs:\d+)/);
});

for (const args of [
  ['ls-files', '-z', '--cached'],
  ['ls-files', '-z', '--others', '--exclude-standard'],
  ['ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--', '.']
]) {
  test(`reports failed git ${args.slice(1).join(' ')} inventory without a stack trace`, (t) => {
    const directory = fixture();
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const git = path.join(directory, '.git');
    rmSync(git, { recursive: true, force: true });
    mkdirSync(path.join(git, 'refs'), { recursive: true });
    mkdirSync(path.join(git, 'objects'), { recursive: true });
    writeFileSync(path.join(git, 'HEAD'), 'ref: refs/heads/main\n');
    writeFileSync(path.join(git, 'config'), '[core]\n\trepositoryformatversion = 0\n\tbare = false\n');
    writeFileSync(path.join(git, 'index'), 'not a git index');

    const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /^- git ls-files failed; install-artifact hygiene cannot be verified$/m);
    assert.doesNotMatch(result.stderr, /(?:Error:|node:child_process|validate\.mjs:\d+)/);
  });
}

for (const [artifact, expected] of artifacts) {
  test(`rejects ignored artifact ${artifact}`, (t) => {
    const directory = fixture();
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const target = path.join(directory, artifact);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, 'probe\n');

    const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /prohibited local artifacts are present/);
    assert.match(result.stderr, new RegExp(expected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  });
}

for (const state of ['tracked', 'staged']) {
  test(`rejects a prohibited ${state} artifact`, (t) => {
    const directory = fixture();
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    writeFileSync(path.join(directory, 'debug.log'), 'probe\n');

    const git = spawnSync('git', ['add', '--force', 'debug.log'], { cwd: directory, encoding: 'utf8' });
    assert.equal(git.status, 0, git.stderr);
    if (state === 'tracked') {
      const commit = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '--quiet', '-m', 'fixture'], {
        cwd: directory,
        encoding: 'utf8'
      });
      assert.equal(commit.status, 0, commit.stderr);
    }

    const result = spawnSync(process.execPath, [validator], { cwd: directory, encoding: 'utf8' });
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /prohibited local artifacts are present: debug\.log/);
  });
}

test('detects duplicate script keys despite nested JSON values and ignores nested duplicate names', async () => {
  const { duplicateScriptKeys } = await import('./duplicate-scripts.mjs');
  const nested = '{"metadata":{"test":"one","test":"two"},"scripts":{"test":"node test", "build":"node build"}}';
  assert.deepEqual(duplicateScriptKeys(nested), []);
  const duplicate = '{"scripts":{"test":"node test","options":{"test":"nested"},"test":"other"}}';
  assert.deepEqual(duplicateScriptKeys(duplicate), ['test']);
});
