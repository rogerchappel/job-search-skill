import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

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

const requiredReadmePhrases = [
  '# job-search-skill',
  '## Usage',
  '## Limitations',
  '## Release check'
];

// Local artifacts that must never be present; matches .gitignore exactly.
const prohibitedArtifactPatterns = [
  /(^|\/)node_modules(\/|$)/,
  /(^|\/)package-lock\.json$/,
  /(^|\/)coverage(\/|$)/,
  /(^|\/)dist(\/|$)/,
  /\.log(?:\.|$)/,
  /(^|\/)\.DS_Store$/
];

const errors = [];

function readRequiredFile(path) {
  try {
    const content = fs.readFileSync(path, 'utf8');
    if (content.length === 0) {
      errors.push(`${path} is missing or empty`);
      return null;
    }
    return content;
  } catch {
    errors.push(`${path} is missing or unreadable`);
    return null;
  }
}

const contentInputs = new Set([
  'README.md',
  'package.json',
  'fixtures/sample-resume.md',
  'fixtures/sample-job-posting.md'
]);
const contents = new Map();

for (const path of requiredFiles) {
  if (contentInputs.has(path)) {
    contents.set(path, readRequiredFile(path));
    continue;
  }
  try {
    if (fs.statSync(path).size === 0) errors.push(`${path} is missing or empty`);
  } catch {
    errors.push(`${path} is missing or unreadable`);
  }
}

const readme = contents.get('README.md');
if (readme !== null) {
  for (const phrase of requiredReadmePhrases) {
    if (!readme.includes(phrase)) errors.push(`README.md missing ${phrase}`);
  }
}

const fixtureParts = [contents.get('fixtures/sample-resume.md'), contents.get('fixtures/sample-job-posting.md')];
const fixtureText = fixtureParts.every((content) => content !== null) ? fixtureParts.join('\n') : null;

if (fixtureText !== null && !fixtureText.toLowerCase().includes('synthetic')) {
  errors.push('fixtures must be clearly marked synthetic');
}
let pkg = null;
const packageText = contents.get('package.json');
if (packageText !== null) {
  try {
    // JSON.parse silently accepts duplicate keys; detect them before parsing so
    // npm's effective scripts cannot differ from what reviewers see in source.
    const scriptsStart = packageText.indexOf('\"scripts\"');
    const scriptsOpen = scriptsStart < 0 ? -1 : packageText.indexOf('{', scriptsStart);
    if (scriptsOpen >= 0) {
      const scriptsClose = packageText.indexOf('}', scriptsOpen);
      const scriptsText = packageText.slice(scriptsOpen + 1, scriptsClose);
      const keys = [...scriptsText.matchAll(/^\s*"((?:\\.|[^"\\])*)"\s*:/gm)].map((match) => match[1]);
      const duplicates = keys.filter((key, index) => keys.indexOf(key) !== index);
      if (duplicates.length) errors.push(`package.json contains duplicate script keys: ${[...new Set(duplicates)].join(', ')}`);
    }
    pkg = JSON.parse(packageText);
  } catch {
    errors.push('package.json contains invalid JSON');
  }
}
if (pkg !== null) {
  if (pkg.private !== true) errors.push('package.json must stay private until publish intent is explicit');
  if (pkg.repository?.url !== 'git+https://github.com/rogerchappel/job-search-skill.git') {
    errors.push('package.json repository URL is incorrect');
  }
  if (!pkg.scripts?.['release:check']) errors.push('package.json missing release:check script');
  if (!pkg.scripts?.['package:smoke']) errors.push('package.json missing package:smoke script');
}

const inWorkTree = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { encoding: 'utf8' });
if (inWorkTree.status === 0 && String(inWorkTree.stdout || '').trim() === 'true') {
  const inventories = [
    ['--cached'],
    ['--others', '--exclude-standard'],
    ['--others', '--ignored', '--exclude-standard', '--', '.']
  ].map((args) => spawnSync('git', ['ls-files', '-z', ...args], { encoding: 'utf8' }));
  if (inventories.some((result) => result.status !== 0)) {
    errors.push('git ls-files failed; install-artifact hygiene cannot be verified');
  } else {
    const prohibitedArtifacts = [...new Set(inventories.flatMap((result) => String(result.stdout || '').split('\0')))]
      .filter(Boolean)
      .filter((path) => prohibitedArtifactPatterns.some((pattern) => pattern.test(path)))
      .sort();
    if (prohibitedArtifacts.length) {
      errors.push(`prohibited local artifacts are present: ${prohibitedArtifacts.join(', ')}`);
    }
  }
} else {
  console.log('Not inside a git work tree; skipping artifact hygiene check.');
}

if (errors.length) {
  console.error(errors.map((error) => `- ${error}`).join('\n'));
  process.exit(1);
}

console.log('job-search-skill release checks passed');
