# Security

## Report a vulnerability

Please do not open a public issue.
[Report it privately](https://github.com/shahnawaz-pabon/own-chat/security/advisories/new) instead,
with the steps to reproduce it and what an attacker could do.

Only the latest release receives security fixes.

## What the app protects against

- Model output is treated as untrusted. HTML in replies is not rendered, and remote images are not
  loaded.
- A Content Security Policy allows only the app's own scripts to run.
- API keys are sent only to the address of their connection, and are forgotten with the tab unless
  “Remember me” is on.

## Known limits

- Remembered keys are stored unencrypted in the browser. Anyone with access to your browser profile,
  and some browser extensions, can read them.
- Sites under the same `github.io` address share browser storage with the public site.
- GitHub Pages cannot send security headers, so only the npm and Docker versions stop other sites from
  framing the app.
- The policy allows connections to any address, because you can choose any server.
