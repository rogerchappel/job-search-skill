# Contributing

Thanks for helping improve this job-search skill. Keep changes focused on the
workflow, its documentation, or the synthetic fixtures. Never add real resumes,
contact details, recruiter messages, credentials, or other personal data.

## Local checks

Use Node.js 20 or later. The project has no runtime dependencies; on a fresh
checkout, run the same locked install used by CI, then the complete release
check:

```sh
npm ci
npm run release:check
```

`release:check` runs `npm run check`, the Node test suite (`npm test`), and the
package integrity smoke check (`npm run package:smoke`). The latter uses
`npm pack --dry-run`; it does not publish or create an archive. CI runs this
check with Node.js 20, 22, and 24.

## Contribution expectations

- Base changes on the current `main` branch and explain the user-facing reason.
- Keep examples synthetic and distinguish verified evidence from assumptions.
- Update relevant docs or tests when behavior or instructions change.
- Do not weaken validation, introduce unnecessary dependencies, or change the
  package's private status or publish it.
- Open a pull request for review; do not merge your own changes.
