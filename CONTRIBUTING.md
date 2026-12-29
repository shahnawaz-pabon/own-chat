# Contributing

Thank you for helping. For anything larger than a small fix, please open an issue first, so we can
agree on the approach before you spend time on it.

## Set up

You need Node.js 24.

```bash
npm install
npm ci --prefix worker           # types for the demo Worker, needed for linting
npx playwright install chromium  # browser for the end-to-end tests
npm run dev
```

## Checks

A commit hook formats and lints the files you changed. CI runs all of these:

| Command                                                            | What it checks                                     |
| ------------------------------------------------------------------ | -------------------------------------------------- |
| `npm run lint`                                                     | Oxlint, with type information                      |
| `npm run typecheck`                                                | TypeScript                                         |
| `npm run format:check`                                             | Prettier                                           |
| `npm test`                                                         | Unit tests, including the demo Worker              |
| `npm run build`                                                    | The static export and its Content Security Policy  |
| `npm run test:e2e -- --project=chromium`                           | End-to-end tests with a mocked API (build first)   |
| `npm run lighthouse`                                               | Performance and accessibility scores (build first) |
| `npm run test:package`                                             | The npm package, installed and run (build first)   |
| `docker build -t own-chat:test . && tests/docker.sh own-chat:test` | The Docker image                                   |

No test needs an API key.

## Pull requests

- Create one branch per issue, such as `feat/12-streaming` or `fix/18-mobile-menu`.
- Keep each pull request to one topic, and add `Closes #<number>`.
- Use [Conventional Commits](https://www.conventionalcommits.org), such as
  `fix: keep the draft when a message fails`.
- Add tests for changes in behavior, and screenshots for changes people can see.
- List changes that users notice under “Unreleased” in [CHANGELOG.md](CHANGELOG.md).

## Guidelines

- The app is a static export, so it cannot use API routes or server actions.
- Provider code belongs in `src/lib/providers`. See [docs/providers.md](docs/providers.md).
- Everything must work with a keyboard and a screen reader, and meet WCAG 2.2 AA.
- Do not add requests to third parties, or log keys or messages.

## Releases (maintainers)

1. On a branch, run `npm run release:prepare 1.2.3`, then open and merge a pull request.
2. Check that npm trusts the release workflow (see below).
3. Create a GitHub release with the new tag on `main`:
   `gh release create v1.2.3 --target main --title v1.2.3 --generate-notes`.
4. Watch the release workflow with `gh run watch`, then check npm with
   `npm view own-chat dist-tags` and `npx own-chat@latest --version`.

Publishing the release deploys the public site, and publishes the npm package and the Docker image.
A version on npm cannot be replaced, so fix mistakes with a new version.

### Let the workflow publish to npm

This is needed once. In the [package settings](https://www.npmjs.com/package/own-chat/access) on
npmjs.com, add a trusted publisher for GitHub Actions:

| Field          | Value             |
| -------------- | ----------------- |
| Owner          | `shahnawaz-pabon` |
| Repository     | `own-chat`        |
| Workflow       | `release.yml`     |
| Environment    | `npm`             |
| Allowed action | `npm publish`     |

Add it just before a release, because npm removes a new trusted publisher that has not published
within 2 days. The npm job only runs while the repository variable `NPM_TRUSTED_PUBLISHING` is
`true`.

### Publish to npm by hand

Use this if the workflow cannot publish. You need access to the package on npm, and two-factor
authentication.

1. On the commit of the release, run `npm ci` and `npm run build` in the repository root, without
   `BASE_PATH`.
2. Run `npm run test:package`.
3. In `cli`, run `npm login`, then `npm publish --access public --dry-run` to check the contents.
4. Run `npm publish --access public`. Add `--tag next` for a pre-release.

### If npm shows version 0.0.0-stage

`0.0.0-stage` is npm's placeholder for a new package whose first version is waiting for approval.
Approve that version under **Staged Packages** on npmjs.com, or with npm 11.15 or later:

```bash
npm stage list own-chat
npm stage approve <stage-id>
```
