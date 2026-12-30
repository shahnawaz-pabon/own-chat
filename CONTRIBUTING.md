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
| `npm run build:single`                                             | The app as one HTML file                           |
| `npm run test:e2e -- --project=chromium`                           | End-to-end tests with a mocked API (build both)    |
| `npm run lighthouse`                                               | Performance and accessibility scores (build first) |
| `npm run test:package`                                             | The npm package, installed and run (build first)   |
| `docker build -t own-chat:test . && tests/docker.sh own-chat:test` | The Docker image                                   |

No test needs an API key.

If a change alters what the demo in the README shows, build the app and run `npm run demo:record`. It
needs `ffmpeg`, and plays a scripted reply, so no model has to run.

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

## Releases

Maintainers can follow the steps under [Releases](README.md#releases) in the README.
