# job-search-skill

Reusable agent instructions for running a focused, evidence-backed job search.

## Prerequisites

- Node.js 20 or later (for validation and packaging checks).
- Git, if you are cloning the repository or validating a checkout.
- No runtime dependencies or install step are required.

This repository is a lightweight skill package, not an application. Its value is
the workflow text an agent can load when helping a job seeker research roles,
adapt application materials, and track follow-up without inventing facts.

## Package and publication status

This repository is a public source for a reusable job-search assistant skill.
The `package.json` metadata and `files` allowlist define what the local archive
check would contain, but the npm package is intentionally marked
`"private": true` in [`package.json`](package.json). It is not publishable to the npm registry, and
`npm run package:smoke` runs `npm pack --dry-run` and checks the expected
archive contents on a fresh checkout. It is only a local packaging-integrity
check—not a publication or release step. The smoke test creates no distributable
archive because it uses npm’s dry-run mode. Consumers should copy the skill
files from this repository; there is currently no supported registry
installation path. Do not remove the
private flag unless registry publication has been explicitly approved and the
package's distribution and privacy implications have been reviewed.

## Usage

Use this repo as the public source for a job-search assistant skill. A typical
consumer should be able to copy the workflow into an agent skill directory,
customize the target-role inputs, and run the release check before sharing
changes:

```sh
npm run release:check
```

Example requests:

```text
Use the job-search skill to compare these three roles against my resume.
Use the job-search skill to draft a recruiter follow-up based only on my notes.
Use the job-search skill to build a weekly application tracker from these links.
```

When using the skill, provide the target role, resume or profile source, location
constraints, seniority, salary constraints when relevant, and any companies or
industries to avoid.

## Fixture-backed role fit

Run a safe role-fit exercise against the synthetic fixtures:

```sh
cat fixtures/sample-resume.md
cat fixtures/sample-job-posting.md
```

Use `docs/role-fit-brief-template.md` to keep requirement matches, gaps,
tailoring notes, and open questions separate.

### End-to-end example

Ask the skill to review the included synthetic candidate notes against the
synthetic posting. For example:

```text
Using fixtures/sample-resume.md and fixtures/sample-job-posting.md, complete
docs/role-fit-brief-template.md for the Customer Success Operations Associate
role. Use only evidence in the files, label unsupported requirements as gaps,
and leave unknown details as open questions.
```

Expected output: a completed brief that connects dashboard and CRM-reporting
experience to the posting, identifies the posting's two-year experience
requirement as unverified (the fixture gives no duration), notes Salesforce as
similar-CRM evidence rather than claiming Salesforce specifically, and leaves
company/source date and any missing experience details open. The brief should
not invent an overall qualification, dates, or metrics. This is an instruction
for a human/agent to perform; no script submits an application or contacts an
employer.

## Workflow

1. Confirm the search target and constraints.
2. Extract evidence from user-provided materials before drafting.
3. Separate verified facts from assumptions and open questions.
4. Produce a role-fit summary, application checklist, and follow-up plan.
5. Keep sensitive personal data out of public artifacts unless the user asks for
   a specific shareable version.

## Limitations

- The workflow is advisory and must not invent employment history, credentials,
  references, salary claims, work authorization, referrals, or application status.
- User-supplied resumes, contact details, and application materials are
  sensitive and should not be committed to this repository.
- Job listings and company details change frequently; refresh source material
  before preparing final outreach or application copy.
- The skill does not apply to jobs, contact recruiters, or submit personal data
  on its own.
- This repository does not include a runnable job-board scraper, resume
  rewriter, or application-submission agent.

## Release check

```sh
npm run release:check
```

The check verifies that the README keeps usage, limitations, and release-check
sections visible, package metadata points to this public repository, synthetic
fixtures are present, and `npm pack --dry-run` includes the expected skill,
fixture, docs, and support files. It also inspects tracked, staged, untracked,
and ignored files and fails whenever prohibited local artifacts (`node_modules/`,
`package-lock.json`, `coverage/`, `dist/`, files containing a `.log` suffix
(including rotated names such as `debug.log.1`), or `.DS_Store`) exist. The package has no runtime dependencies; the committed lockfile makes CI's
`npm ci` reproducible. Run the check directly from a fresh checkout when no
install is needed, or run `npm ci` first to match CI's clean-install path.

## Release Checklist

- Keep examples based on synthetic job posts and candidate notes.
- Document every external action as a human-approved step.
- Run `npm run release:check` before opening a release-readiness PR.
- Review `npm run package:smoke` output for local package integrity. The package
  is marked private on npm; do not publish it. `package:smoke` is strictly a
  local dry-run check and does not publish or create a tarball.

## Safety Notes

Do not store private resumes, recruiter messages, job-board credentials, or live
candidate contact details in this repository. Any workflow built here should
produce reviewable drafts and require human approval before sending messages,
submitting applications, or saving data to third-party services.

## Repository Status

Early public skill package. The first workflow lives in [SKILL.md](SKILL.md),
with synthetic role-fit fixtures under `fixtures/`.
