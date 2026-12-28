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
2. Create a GitHub release with the new tag `v1.2.3` on `main`.

Publishing the release deploys the public site, and publishes the npm package and the Docker image.

The npm package needs this once:

1. Publish the first version by hand: `npm run build`, then `npm login` and
   `npm publish --access public` in `cli`.
2. In the package settings on npmjs.com, add a trusted publisher for this repository with the workflow
   `release.yml` and the environment `npm`, and allow `npm publish`.
3. Add the repository variable `NPM_TRUSTED_PUBLISHING` with the value `true`.
