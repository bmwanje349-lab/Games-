# Focus — AI-powered productivity workspace

Focus is a mobile-first productivity app with a Pomodoro timer, task list, local progress analytics, Persona AI coaching and real-time AI voice calls.

## Project layout

- `public/index.html` — responsive app UI and browser-side interactions.
- `public/manifest.webmanifest`, `public/sw.js`, `public/icon.svg` — installable PWA shell and app icon.
- `server.js` — Express API; keeps the provider key on the server.
- `.env.example` — environment variable template.

## Run locally

Requires Node.js 20 or newer.

```sh
npm install
cp .env.example .env
# Add your API key to .env. Never put it in index.html.
npm run dev
``

Open http://localhost:3000.

## AI features

- Persona chat uses the OpenAI Responses API through `POST /api/assistant`.
- AI Call requests a short-lived Realtime client secret from `POST /api/realtime/session`, then establishes browser audio over WebRTC.
- The long-lived API key remains on the server. The browser only receives an expiring client secret.
- Set `OPENAI_TEXT_MODEL` and `OPENAI_REALTIME_MODEL` to models enabled for your API project.
- API usage is billed separately by the provider. Apply project-level budgets and monitor usage before inviting users.

## Privacy and current scope

Tasks, timer history and preferences are stored locally in the browser. The server receives only the task/context fields needed for a request. Chat history is sent with each Persona turn to provide conversational continuity; this starter does not persist chat on the server. Microphone access begins only after the user presses Start call.

This is an early product foundation, not a production subscription service. Before public paid launch, add authentication, per-user database storage, account deletion/export, consent and privacy flows, robust abuse prevention, observability, billing/webhook verification, terms and privacy policy, and deployment behind HTTPS. Do not collect card details directly; use a hosted checkout provider.

## Deployment notes

Deploy the Node server to a trusted HTTPS host, configure the environment variables there, and serve the app and API from the same origin. Browser voice calling requires a secure context (HTTPS, or localhost during development). The static frontend can be hosted separately only if the API origin and CORS policy are configured deliberately.

## References

- [OpenAI Responses API](https://developers.openai.com/api/docs/guides/text)
- [Realtime API guide](https://developers.openai.com/api/docs/guides/realtime)
- [Realtime WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc)
