# job-search-skill

A reusable, evidence-backed workflow for researching roles, assessing fit, and
preparing job-search materials. It helps an assistant produce useful drafts
without inventing candidate facts or taking external actions on the user's
behalf.

## Prerequisites

- Node.js 20 or later for repository validation and packaging checks.
- Git if cloning the repository.
- No runtime dependencies or separate installation step are needed to use the
  workflow instructions.

## Usage

This repository is the source for a lightweight skill, not a hosted service or
published npm package. To use it with an agent that supports skill instructions,
copy `SKILL.md` and the associated files (`fixtures/` and `docs/`) into that
agent's skill directory, following the agent's local skill setup convention.
There is no registry installation command.

Load [`SKILL.md`](SKILL.md), then provide the target role and relevant
constraints (such as location, seniority, and preferences) along with the
resume, profile, or notes you want considered. Ask for a role comparison, fit
assessment, application-material draft, or follow-up plan. The workflow keeps
user evidence distinct from assumptions and open questions. It does not apply
to jobs, contact recruiters, or submit personal data.

For a structured role assessment, use the
[role-fit brief template](docs/role-fit-brief-template.md). The repository also
contains synthetic resume and job-posting fixtures for a safe example; see the
worked example in `SKILL.md`.

## Release check

For a fresh checkout, install the locked development dependencies and run the
full local check:

```sh
npm ci
npm run release:check
```

The release check runs validation, tests, and a package-integrity dry run. It
does not publish or release anything. The npm package is intentionally private;
this repository has no supported registry installation path.

## Limitations

Treat resumes, contact details, compensation, and other candidate materials as
sensitive. Do not commit real candidate data to this repository. Refresh job
postings and company details before relying on them, and require human review
before sending outreach or submitting applications. The workflow is advisory;
it is not a job-board scraper or application-submission tool.

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for contribution and check guidance.
