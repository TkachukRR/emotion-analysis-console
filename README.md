# AI Real-Time Emotions Analysis Console (UI)

![Console preview](docs/preview.png)

Front-end of a console for real-time emotion analysis during a conversation with an AI therapist. The page shows the user's live camera and microphone input next to panels with facial, voice and text emotion scores, personality and character profiles, and the AI therapist's communication model.

I built this front-end. Later an acquaintance connected it to voice and video emotion-recognition models. This repository contains the UI only: the camera and microphone streams are live, while the emotion scores, profiles and conversation are a scripted sample session, marked "Sample data" on the page.

**Live demo:** https://tkachukrr.github.io/emotion-analysis-console/ (camera and microphone are optional and start only from a button)

## Features

- **Sample session**: the conversation plays line by line, and after each line of the patient the facial, voice and text scores, the AI therapist's state model and the state corner of the chart change. Pause, Continue and Restart are always at hand; with `prefers-reduced-motion` it starts only from the button.
- **State emotions are calculated**, not stored: each one is the median of its facial, voice and text score.
- **Camera and microphone on request**: nothing starts until you press "Turn on camera and microphone"; the streams stay in the browser and "Turn off" stops them.
- **Live camera preview** via `navigator.mediaDevices.getUserMedia({ video: true })`. Without a camera, or when access is denied, the box says so instead of staying empty; the same goes for the microphone.
- **Live voice waveform**: the microphone stream goes through the Web Audio API (`AnalyserNode`) and is drawn on a `<canvas>` with `requestAnimationFrame`.
- **Clear scores**: a "Sample data" label, a percentage on every bar and a legend; colour marks the two highest scores of a list (green for the patient, red for the AI therapist).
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

## Run locally

No build step. Serve the folder with any static server (camera and microphone need `localhost` or HTTPS):

```bash
npx serve .      # or: python3 -m http.server
```

Open the printed URL; camera and microphone are optional.

## Code map

- `index.html`: the page, holding the last step of the sample session, so it is complete without JavaScript
- `styles.css`: layout, panels, motion
- `js/sample-session.js`: the scripted lines and scores
- `js/playback.js`: play, pause, restart and updating the panels
- `js/correlation.js`: the correlation chart
- `js/media.js`: camera and microphone

## Quality checks

`.github/workflows/quality.yml` runs on every pull request and push to `main`: a gitleaks secret scan, Lighthouse CI (3 runs, accessibility at least 0.95, best practices and SEO at least 0.9) and pa11y-ci (WCAG 2.2 AA with axe and HTML_CodeSniffer). Headless Chrome has no camera or microphone, so pa11y also presses the start button and checks the "unavailable" messages, and it checks the page while the sample session plays.

## Architecture decisions

- [0001 Headings hold only their titles](docs/adr/0001-headings-hold-only-titles.md)

## License

[MIT](LICENSE)
