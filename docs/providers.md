# Adding a provider

All provider code lives in `src/lib/providers`.

## The API is OpenAI-compatible

Add an entry to `PRESETS` in `src/lib/providers/presets.ts` and its ID to `PRESET_IDS`. The setup
screen and connection settings pick it up from there.

## The API is different

1. Create a file next to `openai-compatible.ts` that implements `ProviderAdapter` from `types.ts`:
   - `listModels` returns the models a user can choose from. Set `images` only when the API says
     whether a model accepts them.
   - `streamChat` yields text and reasoning as they arrive, and stops when `signal` is aborted.
     Yield `usage` too when the API reports tokens.
2. Throw `ApiError` when the server answers with a failure. Let network errors from `fetch` through
   unchanged, because the app works out their cause later.
3. Use the adapter in a preset.
4. Add tests beside `tests/unit/openai-compatible.test.ts`.

The API must allow requests from browsers (CORS), because the app has no server of its own.
