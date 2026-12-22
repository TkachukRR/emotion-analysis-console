# Emotion analysis API

A small Cloudflare Worker between the page and the models on [Workers AI](https://developers.cloudflare.com/workers-ai/). The models are reached through a binding, so there is no API key in the page, in this repository or in the Worker's settings.

| Step | Model | Input |
|---|---|---|
| Speech to text | `whisper-large-v3-turbo` | the recording |
| Scores for face, voice, text and the therapist's manner | `clef-omni` | the recording, the conversation and, if sent, the picture |
| The therapist's reply | `gemma-4-26b-a4b-it` | the conversation |

## Routes

- `GET /status`: 200 while today's allowance lasts, otherwise 503.
- `POST /analyse`: `{ image?, audio?, text?, language?, history? }` with a JPEG and a WAV as data URLs; a recording or a text is required. `language` (`en`, `pl` or `uk`) is the language spoken so far. The speech model recognises the language itself; a doubtful switch, or a guess outside the three, is heard again in the likely language. Answers `{ words, language, languageSure, reply, facial, voice, text, therapist }`. The scores are whole percents, and `facial` or `voice` is `null` when there was nothing to judge.

Errors are `{ error }`: 400 `bad-request`, 403 `forbidden-origin`, 413 `too-large`, 422 `no-speech`, 429 `too-many-requests`, 503 `daily-limit` or `model-unavailable`.

## Limits

- 15 answers a minute from one IP address (approximate, counted per Cloudflare location).
- 8,000 neurons (Cloudflare's unit of AI work) a day for the whole site, counted in a Durable Object with a rounded-up estimate per answer: 20 for a text, 40 with voice, 15 more with a picture. The page scores faces itself and sends a picture only when it cannot, so that is about 200 spoken phrases or 400 written answers. It stays under the free plan's 10,000.
- Only the published page's origin is served. This stops other websites, not scripts; the daily budget covers those.

Recordings, pictures and conversations are not stored or logged by the Worker.

## Run

```bash
npm test         # no packages to install
npm run dev      # http://localhost:8787, calls the real models: needs a Cloudflare login
npm run deploy
```

The Worker's settings are in `wrangler.jsonc` in the repository root. Cloudflare is connected to the repository and deploys every push to `main`.
