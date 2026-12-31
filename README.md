# Own Chat

**A simple chat app for any OpenAI-compatible model, local or hosted, with no account, no tracking and
no server that stores your chats.**

It works with OpenRouter, Ollama, LM Studio, DeepSeek, vLLM and others. Bring your own key or server.
Your chats stay in your browser.

**[Open the app](https://shahnawaz-pabon.github.io/own-chat/)** · **[Support the project ☕](#support-the-project)**

![Own Chat finds Ollama, connects with one click and streams a reply with code](docs/images/demo.gif)

![A chat with a formula, a table and highlighted code](docs/images/chat-light.png)

<details>
<summary>More screenshots</summary>

|                Dark theme                |                  First start                  |
| :--------------------------------------: | :-------------------------------------------: |
| ![Dark theme](docs/images/chat-dark.png) | ![Choosing a provider](docs/images/setup.png) |

![The chat list is hidden](docs/images/sidebar-hidden.png)

<img src="docs/images/mobile.png" alt="Own Chat on a phone" width="300">

</details>

## Features

- Streaming replies that you can stop or regenerate, and messages that you can edit and resend
- Markdown, tables, LaTeX, highlighted code with copy buttons, and a separate view for reasoning
- Chat history with search, rename, delete, export and import, in a sidebar that you can hide
- One-click setup for Ollama, LM Studio and vLLM when they run on your computer
- Model picker, system prompt, temperature and max tokens for each chat
- Token usage for each chat, when the provider reports it. Stopped replies are usually not counted
- Text attachments, and images for models that accept them
- Light and dark themes, a mobile layout and keyboard shortcuts (Alt+Shift+H lists them)
- Errors explained in plain language, with the fix where there is one

## Quick start

### In the browser

Open <https://shahnawaz-pabon.github.io/own-chat/> and choose a provider. For models on your own
computer, one of the next two ways is usually easier.

### With npx

You need [Node.js](https://nodejs.org) 20 or later.

```bash
npx own-chat --open
```

The app runs at <http://localhost:4141>, and only your computer can reach it. See
`npx own-chat --help` for the options.

### With Docker

```bash
docker run -d --name own-chat -p 127.0.0.1:4141:8080 ghcr.io/shahnawaz-pabon/own-chat
```

Then open <http://localhost:4141>. Or use [docker-compose.yml](docker-compose.yml), which can also
start Ollama:

```bash
docker compose --profile ollama up -d
docker compose exec ollama ollama pull llama3.2
```

To serve the app from a sub-path, build the image yourself with
`docker build --build-arg BASE_PATH=/chat -t own-chat .`

### As one file

[Download the app as one file](https://github.com/shahnawaz-pabon/own-chat/releases/latest/download/own-chat.html)
and open it in your browser. There is nothing to install, and the app itself works offline. You only
need a connection for models that run elsewhere.

- **Ollama** does not accept pages opened from a file, so use npx or Docker for it. LM Studio works
  with **CORS** turned on.
- Some browsers let other HTML files on your computer read what this one stores. Leave **Remember
  me** off if you open files that you do not trust.

## Set up a provider

Choose a provider when the app first starts, or later under **Settings → Connections**. **Test
connection** tells you what is wrong if it does not work.

| Provider      | What you need                                                                                       |
| ------------- | --------------------------------------------------------------------------------------------------- |
| OpenRouter    | An [API key](https://openrouter.ai/settings/keys)                                                   |
| Ollama        | Ollama running, with at least one model (`ollama pull llama3.2`)                                    |
| LM Studio     | The local server running, with **CORS** turned on under **Developer → Server Settings**             |
| DeepSeek      | **Custom server** with the address `https://api.deepseek.com` and your API key                      |
| vLLM          | **Custom server** with an address such as `http://localhost:8000/v1`, started with the option below |
| Anything else | **Custom server** with its OpenAI-compatible address, which often ends in `/v1`                     |

Your browser talks to the provider directly, so the provider must allow the address you open the app
from (this is called CORS):

- **Ollama** allows apps on `localhost` already. For the public site, start it with
  `OLLAMA_ORIGINS=https://shahnawaz-pabon.github.io ollama serve`.
- **vLLM** needs `--allowed-origins '["http://localhost:4141"]'`, or the address you use.

## Troubleshooting

| Problem                                        | What to do                                                                                                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| “…is running, but it does not allow this site” | Allow the app's address in the server's CORS settings, as described above.                                                                                   |
| “Your browser blocked an insecure address”     | The public site uses HTTPS and cannot reach plain `http://` servers elsewhere. Use an `https://` address, or run the app with npx or Docker.                 |
| The public site cannot reach a local model     | Allow local network access if the browser asks. Some browsers block it completely. If so, run the app with npx or Docker.                                    |
| “You have reached a rate limit”                | OpenRouter's free models allow 20 requests a minute, and 50 a day until you have bought $10 of credit. They are also often busy, so try another model.       |
| My chats are gone                              | Browsers store them per address, so `localhost:4141` and `127.0.0.1:4141` are separate. Use the same address each time, and export chats that matter to you. |
| The app asks for my key again                  | Keys are forgotten when you close the tab. Turn on **Remember me** for that connection to keep it.                                                           |

## Privacy

- **Chats and settings** are stored in your browser. The app has no server that receives them.
- **Keys** are kept until you close the tab. With **Remember me**, they are stored unencrypted in this
  browser until you delete them.
- **Your messages** go to the provider you choose, whose privacy policy applies.
- **Free models may log your messages or train on them.** Do not send them anything private. For
  OpenRouter, you can restrict this in your [privacy settings](https://openrouter.ai/settings/privacy).
- **The public site** is hosted by GitHub, which can see your IP address. All sites under
  `shahnawaz-pabon.github.io` share the same browser storage, so use npx or Docker if you want a
  remembered key to be kept separate.
- **No analytics, cookies or third-party files** are used.
- **Delete all my data** in Settings removes everything the app has stored in your browser.

## Demo Worker (optional)

[`worker/`](worker/README.md) contains a Cloudflare Worker that lets visitors try free OpenRouter
models without a key. It is off by default. Its guide covers deployment, limits and what it cannot
protect against.

## Support the project

Own Chat is free and open source, with no ads, no account and no tracking. I build and maintain it in
my own time. If it is useful to you, a coffee helps me keep fixing bugs, supporting new providers and
adding features.

[![Support me on Ko-fi](https://img.shields.io/badge/Support_me_on_Ko--fi-FF6433?style=for-the-badge&logo=kofi&logoColor=white)](https://ko-fi.com/mdshahnawazhossan)

Not able to give money? These help just as much:

- [Star the repository](https://github.com/shahnawaz-pabon/own-chat) so that others can find it
- [Report a bug or suggest a feature](https://github.com/shahnawaz-pabon/own-chat/issues/new/choose)
- Tell a friend who runs their own models

## Development

You need Node.js 24.

```bash
npm install
npm run dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the checks and conventions, and
[docs/providers.md](docs/providers.md) to add a provider.

## Releases

See the [changelog](CHANGELOG.md) for what is new in each version.

The rest is for maintainers. The site, the Docker image and the single file are published
automatically, and the npm package by hand.

1. On a branch, run `npm run release:prepare 1.2.3`, then open and merge a pull request.
2. Create the GitHub release. This deploys the public site, publishes the Docker image and attaches
   the single file:

   ```bash
   gh release create v1.2.3 --target main --title v1.2.3 --generate-notes
   ```

3. Publish the npm package from the same commit. You need Node.js 24, access to the package on npm
   and two-factor authentication:

   ```bash
   git fetch --tags && git switch --detach v1.2.3
   npm ci
   npm run build
   npm run test:package
   cd cli
   npm login
   npm publish --access public
   ```

   For a pre-release, add `--tag next` to the last command.

4. Check the result with `npm view own-chat dist-tags`, then return to your branch with
   `git switch main`.

A version on npm cannot be replaced, so fix mistakes with a new version. If npm shows a new version as
staged, approve it under **Staged Packages** on npmjs.com.

### GitHub topics

Topics help people find the repository. Set them once, under **About** on the repository page or with:

```bash
gh repo edit shahnawaz-pabon/own-chat --add-topic ollama,openrouter,llm,chat-ui,self-hosted,openai-compatible,privacy
```

## License

[MIT](LICENSE)
