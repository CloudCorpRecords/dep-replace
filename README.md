# dep-replace

**Your dependency list is carrying fossils.** dep-replace scans `package.json` against a curated rule table of e18e-style replacements: ponyfills that outlived native support (`object-assign`, `array-includes`, `es6-promise`), deprecated heavyweights (`request`, `moment`), and packages whose job the runtime now does itself (`uuid` → `crypto.randomUUID()`, `mkdirp` → `fs.mkdir` recursive, `rimraf` → `fs.rm`).

Zero dependencies. Advisory only: it never edits your files.

```bash
npx -y @reneturcios/dep-replace
```

## Quickstart

```bash
# scan the current project
npx -y @reneturcios/dep-replace

# scan another project, JSON for agents and CI
npx -y @reneturcios/dep-replace ./my-app --json

# fail CI when anything replaceable is found
npx -y @reneturcios/dep-replace --strict
```

Example output:

```
dep-replace: /home/you/my-app/package.json
  41 dependencies scanned, 3 with a known lighter replacement.
  moment (dependencies, ^2.29.0) [modern, high confidence]
    -> dayjs, date-fns, or the Temporal API
    moment is in maintenance mode and mutates dates; dayjs is ~2kB with the same API shape, and Temporal is now built into runtimes.
  uuid (dependencies, ^9.0.0) [native, high confidence]
    -> crypto.randomUUID()
    randomUUID is built into Node and every browser; the uuid package is only needed for non-v4 variants.
```

Every rule carries a confidence level. High means the swap is mechanical for most codebases; medium means read the reason first (the lodash and axios rules tell you when to keep the original). The rule table lives in one readable file and cites the native feature that replaced each package.

## Why

The average npm install drags in dozens of transitive packages, and a meaningful share of them are ponyfills for features that shipped natively years ago. They cost install time, audit surface and bundle size, and they never get removed because nobody re-reads the list. dep-replace is the re-read, as a command.

## Part of a suite

- [lockfile-explain](https://www.npmjs.com/package/@reneturcios/lockfile-explain) — what is actually inside your package-lock, in plain language.
- [slopcheck](https://www.npmjs.com/package/@reneturcios/slopcheck) — check a package name for slopsquatting risk before you install it.
- [env-doctor](https://www.npmjs.com/package/@reneturcios/env-doctor) — audit `.env` against `.env.example` and your code.

## License

MIT © Rene Turcios
