# Own Chat

A chat app for any OpenAI-compatible API: OpenRouter, Ollama, LM Studio, DeepSeek, vLLM and others.
Bring your own key or server. There is no account and no tracking, and your chats stay in your
browser.

![A chat with a formula, a table and highlighted code](https://raw.githubusercontent.com/shahnawaz-pabon/own-chat/main/docs/images/chat-light.png)

## Quick start

You need [Node.js](https://nodejs.org) 20 or later.

```bash
npx own-chat --open
```

The app runs at <http://localhost:4141>, and only your computer can reach it. Choose a provider when
it first starts.

## Features

- Streaming replies that you can stop or regenerate, and messages that you can edit and resend
- Markdown, tables, LaTeX, highlighted code with copy buttons, and a separate view for reasoning
- Chat history with search, rename, delete, export and import
- Model picker, system prompt, temperature and max tokens for each chat
- Text attachments, and images for models that accept them
- Light and dark themes, a mobile layout and keyboard shortcuts

## Options

| Option                | What it does                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------- |
| `-p, --port <number>` | Port to use (default: 4141)                                                                 |
| `--host <address>`    | Address to listen on (default: 127.0.0.1). Use 0.0.0.0 to reach the app from other devices. |
| `-o, --open`          | Open the app in your browser                                                                |
| `-v, --version`       | Show the version                                                                            |
| `-h, --help`          | Show the help                                                                               |

Chats are stored per address, so use the same port each time.

## Privacy

Chats, settings and keys are stored in your browser, and your messages go directly to the provider
you choose. Keys are forgotten when you close the tab, unless you turn on **Remember me**.

## More

- [Set up a provider](https://github.com/shahnawaz-pabon/own-chat#set-up-a-provider)
- [Troubleshooting](https://github.com/shahnawaz-pabon/own-chat#troubleshooting)
- [Try it in the browser](https://shahnawaz-pabon.github.io/own-chat/) or
  [run it with Docker](https://github.com/shahnawaz-pabon/own-chat#with-docker)
- [Report a problem](https://github.com/shahnawaz-pabon/own-chat/issues)

## Support the project

Own Chat is free and open source, with no ads, no account and no tracking. I build and maintain it in
my own time. If it is useful to you, a coffee helps me keep fixing bugs, supporting new providers and
adding features.

[![Buy me a coffee](https://img.shields.io/badge/Buy_me_a_coffee-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://www.buymeacoffee.com/shahnawazhossan)
[![Support me on Ko-fi](https://img.shields.io/badge/Support_me_on_Ko--fi-FF6433?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/mdshahnawazhossan)

Not able to give money? These help just as much:

- [Star the repository](https://github.com/shahnawaz-pabon/own-chat) so that others can find it
- [Report a bug or suggest a feature](https://github.com/shahnawaz-pabon/own-chat/issues/new/choose)
- Tell a friend who runs their own models

## License

[MIT](https://github.com/shahnawaz-pabon/own-chat/blob/main/LICENSE)
