# AI Real-Time Emotions Analysis Console

![Console preview](docs/preview.png)

Front-end of a console for real-time emotion analysis during a conversation with an AI therapist. The page shows the user's live camera and microphone input next to panels with facial, voice and text emotion scores, personality and character profiles, and the AI therapist's communication model.

You talk or write; AI models score the face, the voice and the words, and HelenAI replies. When the AI service is unavailable, the page says so and offers a scripted demo, marked "Sample data".

I first built this as a front-end only, and later an acquaintance connected it to voice and video emotion-recognition models of their own. The AI in this repository is a separate, newer part. The trait, personality and character panels are always sample content.

**Live demo:** https://tkachukrr.github.io/emotion-analysis-console/ (camera and microphone are optional and start only from a button)

## What is real and what is sample

| Panel | Live session | Demo |
|---|---|---|
| Facial emotions | scored in your browser | sample |
| Voice and text emotions, transcript, HelenAI's replies, State Therapist model | AI models on Cloudflare Workers AI | sample |
| State emotions (median) | calculated from the three above | calculated |
| Trait emotions, Personality Profile, Character, Core Therapist model | sample | sample |

The scores are the models' guesses, not a diagnosis.

## Features

- **Live AI, hands-free**: press "Start live session" once and talk. After a second of silence the phrase goes to a small proxy ([api/](api/README.md)) and on to models on Cloudflare Workers AI. Without a camera or microphone those panels stay empty instead of showing invented numbers.
- **The face is scored in the browser**, about once a second, with [face-api](vendor/face-api/README.md); the camera's pictures stay on the device. If the library cannot run there, one picture goes to the AI with each phrase instead. "Attention" is how straight the face is turned to the camera.
- **Three languages**: the interface and the demo in English, Polish or Ukrainian. In a live session the AI recognises which of the three you speak and HelenAI answers in it, whatever the interface language.
- **Silence is not analysed**: the page measures the room's noise and sends only what stands out from it for long enough to be speech. It also stops listening while its tab is in the background.
- **Limits**: a live session lasts up to 10 minutes, with a countdown; then the camera and microphone turn off and the demo starts. The proxy accepts 15 answers a minute per visitor and keeps a daily budget for the whole site, below the free plan's allowance.
- **Fallback**: if the service is down or the daily limit is used up, the page shows "Service unavailable" and a "Run demo" button. If the limit runs out during a conversation, the demo takes over by itself.
- **Demo session**: the conversation plays line by line, and after each line of the patient the facial, voice and text scores, the AI therapist's state model and the state corner of the chart change. Pause, Continue and Restart are always at hand.
- **Changes are easy to see**: when a score changes, the previous one stays under the new one and fades within four seconds, on the bars and on the chart. Not with "reduce motion" on.
- **State emotions are calculated**, not stored: each one is the median of the facial, voice and text scores available.
- **Camera and microphone on request**: nothing starts and nothing leaves the browser until you press the start button or "Send", and "Turn off" stops the streams.
- **Live camera preview** via `navigator.mediaDevices.getUserMedia({ video: true })`. Without a camera, or when access is denied, the box says so instead of staying empty; the same goes for the microphone.
- **Live voice waveform**: the microphone stream goes through the Web Audio API (`AnalyserNode`) and is drawn on a `<canvas>` with `requestAnimationFrame`.
- **Clear scores**: "Live AI" and "Sample data" labels, a percentage on every bar and a legend; colour marks the two highest scores of a list (green for the patient, red for the AI therapist).
- **Emotion panels** with progress bars: facial, voice and text state emotions, state emotions (median) and trait emotions.
- **Personality Profile** and **Character** panels.
- **Emotions & Traits Correlation** chart drawn on `<canvas>`.
- **Core / State Therapist AI Model** panels with Big Five traits.
- **Chat transcript** panel (text expressions).
- **Responsive layout**: one column on a phone, two on a tablet, three on a laptop or wider screen, with no sideways scrolling from 320 px.

## Problems and solutions

In December 2026 the page was audited with Lighthouse and pa11y (WCAG 2.2 AA). These problems were fixed:

| Problem | Solution |
|---|---|
| Each panel's whole content (video, waveform, chat transcript) sat inside its `<h2>`, so a screen reader read the transcript as one long heading. | The `h2` holds only the panel title; the content follows it. The text style it used to inherit is set on the section, so the page looks the same ([ADR 0001](docs/adr/0001-headings-hold-only-titles.md)). |
| Green emotion labels had 1.9:1 contrast on the grey background, red therapist labels 3.8:1. | Darker shades of the same hues for text (`#007405`, `#007600`, `#AD4328`), 4.6:1 or more; the bars keep the bright colours. |
| Without a camera or microphone (or with access denied) the boxes stayed empty and the only trace was a console error. | A short message in the box says the device is unavailable and what to do. |
| 40% of the text was 10 px (Lighthouse "legible font sizes"). | 12 px. |
| No meta description, a missing favicon (404), canvases and the scrollable transcript without names or keyboard access. | Meta description, an inline SVG favicon, `role="img"` with labels on the canvases, a focusable and labelled transcript. |
| No checks at all. | `quality.yml`: gitleaks, Lighthouse and pa11y on every pull request. |

Lighthouse: accessibility 0.89 → 1.00, best practices 0.93 → 1.00, SEO 0.90 → 1.00, performance 0.99; pa11y 0 errors.

## Tech stack

- HTML5, CSS3 (nested CSS, Google Fonts: Rubik)
- Vanilla JavaScript, ES modules: MediaDevices API, Web Audio API, Canvas 2D
- Face: [@vladmandic/face-api](https://www.npmjs.com/package/@vladmandic/face-api) 1.7.15 (MIT), copied to `vendor/` and loaded only when a live session starts
- Back end: a Cloudflare Worker with Workers AI (`clef-omni`, `whisper-large-v3-turbo`, `gemma-4-26b-a4b-it`)

## Run locally

No build step. Serve the folder with any static server (camera and microphone need `localhost` or HTTPS):

```bash
npx serve .      # or: python3 -m http.server
```

Open the printed URL; camera and microphone are optional. On `localhost` the page expects the proxy at `http://localhost:8787` (`npm run dev` in `api/`, page on port 8080); without it you see the "Service unavailable" state.

`npm ci` installs the development tools, ESLint and Prettier: `npm run lint`, `npm run format`. `npm test` runs the unit tests of the page and the proxy with Node's own test runner.

## Code map

- `index.html`: the page, holding the last step of the sample session, so it is complete without JavaScript; a test compares it with `js/sample-session.js`
- `styles.css`: layout, panels, motion
- `js/sample-session.js`: the scripted lines and scores
- `js/main.js`: chooses between the live AI and the demo
- `js/live.js`: the live conversation on the page
- `js/conversation.js`, `js/service.js`: the queue of answers with their history, and calls to the proxy
- `js/live-session.js`, `js/countdown.js`: what runs while the camera or the microphone is on, and its time limit
- `js/face.js`: face scores in the browser
- `js/listener.js`, `js/speech-detector.js`, `js/capture-worklet.js`, `js/wav.js`: finding phrases in the microphone's sound and turning them into WAV
- `js/playback.js`: the demo: play, pause, restart
- `js/panels.js`, `js/scores.js`: the transcript and score panels, and what is calculated for them
- `api/`: the proxy
- `js/i18n.js`, `js/i18n/`: the language switch and the translations; the English text is the key
- `js/correlation.js`: the correlation chart; its state corner follows the strongest emotion, the other three belong to sample panels
- `js/motion.js`: how the previous scores fade
- `js/media.js`, `js/waveform.js`: camera and microphone, and the drawn sound

## Quality checks

`.github/workflows/quality.yml` runs on every pull request and push to `main`: ESLint, Prettier, the unit tests of the proxy and the page, a gitleaks secret scan, Lighthouse CI (3 runs, accessibility at least 0.95, best practices and SEO at least 0.9) and pa11y-ci (WCAG 2.2 AA with axe and HTML_CodeSniffer). Headless Chrome has no camera or microphone, so pa11y also presses the start button and checks the "unavailable" messages, and it checks the page while the sample session plays.

## Architecture decisions

- [0001 Headings hold only their titles](docs/adr/0001-headings-hold-only-titles.md)

## License

[MIT](LICENSE)
