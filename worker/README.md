# Demo Worker

A Cloudflare Worker that forwards chats to free OpenRouter models with your key, so visitors can try
the app without one. The app does not offer it unless you turn it on.

## Deploy

1. Create a **separate** [OpenRouter key](https://openrouter.ai/settings/keys) for the demo, with a
   low credit limit.
2. In [`wrangler.jsonc`](wrangler.jsonc), set `ALLOWED_ORIGINS` to the address of your site, without a
   path.
3. Deploy the Worker, then add the key. Wrangler asks for it, so it is never stored in a file:

   ```bash
   cd worker
   npm ci
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put OPENROUTER_API_KEY
   ```

4. In the GitHub repository, open **Settings → Secrets and variables → Actions → Variables** and add
   `DEMO_URL` with the Worker's address and `/v1`, such as
   `https://own-chat-demo.<your-subdomain>.workers.dev/v1`.
5. The next release offers the demo. For a build of your own, set `NEXT_PUBLIC_DEMO_URL` instead.

To turn it off, delete `DEMO_URL` and release again. To stop it at once, run `npx wrangler delete`.

## Limits

| Limit                                    | Default | Setting          |
| ---------------------------------------- | ------- | ---------------- |
| Messages per minute for one IP address   | 5       | `ratelimits`     |
| Messages per day for everyone together   | 45      | `DAILY_LIMIT`    |
| Tokens in a reply                        | 1024    | `MAX_TOKENS`     |
| Size of a request, with the earlier chat | 32 KB   | `MAX_BODY_BYTES` |

Only models whose name ends in `:free` are accepted, and OpenRouter is asked to refuse anything that
has a price. Keep `DAILY_LIMIT` below the daily limit of your OpenRouter account.

## What to know

- The origin check stops other websites, but a program can fake the origin. The daily limit and the
  key's credit limit are what protect your account.
- The limit per IP address is approximate, because Cloudflare counts it separately in each location.
- The Worker does not log messages. OpenRouter and the model's provider may store them or train on
  them, and the app tells visitors so.

## Run it locally

```bash
echo 'OPENROUTER_API_KEY=<your key>' > .dev.vars   # ignored by Git
npx wrangler dev --var ALLOWED_ORIGINS:http://localhost:3000
```

Then, in the repository root, run
`NEXT_PUBLIC_DEMO_URL=http://localhost:8787/v1 npm run dev`.
