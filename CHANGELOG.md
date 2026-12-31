# Changelog

All notable changes to this project are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2026-12-31

### Added

- The tokens used in a chat, below the message box, for providers that report them

### Fixed

- An error that a server sends with status 200 instead of a stream is now explained, not shown as an
  empty reply
- A reply stopped by the provider's content filter now says so
- The view no longer stops following a reply when its first words arrive
- The chat list no longer covers part of the chat for a moment when the window becomes narrow

## [0.2.0] - 2026-12-31

### Added

- A button and a shortcut (Alt+Shift+B) that hide the chat list and give its space to the chat
- The app as one HTML file that opens without a server or an installation, attached to each release
- The setup screen finds Ollama, LM Studio and vLLM on your computer and connects with one click. The
  public site only looks for them when you ask it to
- A short demo in the README
- Ways to support the project, in Settings, the README and `npm fund`

### Fixed

- Scrolling up while a reply arrives is no longer ignored in Safari

## [0.1.1] - 2026-12-29

### Changed

- The npm page now shows a screenshot, the features, the options and links to the guides

## [0.1.0] - 2026-12-29

### Added

- Chat with any OpenAI-compatible API, with setup for OpenRouter, Ollama, LM Studio and custom
  servers, and a connection test that explains problems in plain language
- Streaming replies that can be stopped and regenerated, and messages that can be edited and resent
- Markdown, tables, LaTeX, highlighted code with copy buttons, and a separate view for reasoning
- Chat history in the browser, with search, rename, delete, export and import
- Model picker, system prompt, temperature and max tokens for each chat
- Text attachments, and images for models that accept them
- Light and dark themes, a mobile layout, keyboard shortcuts, and animations that can be turned off
- API keys that are forgotten with the tab unless “Remember me” is on, and a button that deletes all
  data
- Three ways to run it: GitHub Pages, `npx own-chat` and a Docker image
- An optional demo Worker for free models, off by default
