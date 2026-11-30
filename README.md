# IndiSpeaks: Making Digital India Understandable

Mobile-first, voice-first prototype for understanding digital banking, UPI and scam messages in Odia, Hindi, Bengali and Telugu.

## Run it

```
docker compose up --build
```

Then open http://localhost:8000

No API keys or environment variables are needed (see `.env.example`).

Tests: `node run.mjs`. Rebuild single file: `python3 bundle.py`.

Use Chrome on Android for the best chance of speech recognition. Speech support for Odia, Bengali and Telugu varies by browser and device, so the app checks and falls back to text.

## Structure

    indispeaks.html  the app (single bundled file served at /)
    config.js        languages, limits, helpline
    i18n.js          UI strings (4 languages)
    speech.js        speech recognition + text-to-speech, with availability checks
    api.js           FastAPI client + backend feature discovery
    analyzer.js      keyword-rule message checker, 13 warning signs (NOT AI)
    learn.js         awareness content: scams, words, rules, steps, quiz
    strings-more.js  extra UI strings (splash, sign-in, Learn)
    rules.py         the same rules in Python (tests fail if they differ)
    demo.js          prewritten sample answers (NOT AI)
    store.js         local-only language + history
    app.js           screens and interaction
    main.py          FastAPI app (API + serves the frontend)

## What is real, simulated, and missing

| Area | Status |
|---|---|
| Splash, sign-in (optional name + language), returning-user skip | Works. **Local profile only**: no password, OTP or server account, so it is not real authentication |
| Learn: 10 scam types, banking words, safety rules, steps after a scam, practice quiz, listen buttons | Works. **Content is AI written and needs expert and native-speaker review** |
| Language choice, screens, history (local only) | Works |
| Microphone capture, transcript confirmation, edit, keep original | Works where the browser has speech recognition |
| Spoken replies | Works only where the device has a voice for that language; otherwise says so |
| Error states: noise, unclear speech, blocked mic, no connection | Works |
| Fraud reporting guidance (bank, 1930, cybercrime.gov.in) | Works (verify details before launch) |
| Assistant answers | **Simulated**: 4 prewritten topics, labelled DEMO |
| Message checker | **Rule-based keywords**, labelled; never claims a message is genuine or fake |
| LLM answers (`POST /api/v1/assist`) | **Not integrated** (returns 501) |
| Indic ASR with accents and code-mixing (`/api/v1/transcribe`) | **Not integrated** (returns 501) |
| Server TTS for languages without device voices (`/api/v1/speak`) | **Not integrated** (returns 501) |
| Trained scam classifier | **Not integrated** |
| Native-speaker review of all strings | **Needed** (strings were machine written) |
| Testing with real elderly / first-time users, privacy and legal review | **Needed** |

## Safety rules built in

- Never asks for OTP, UPI PIN, passwords or CVV. Never executes transactions or opens links.
- Sign-in is optional and local: only a name and language are kept on the device, and "Continue as guest" needs nothing. No password, OTP, phone number or other personal data is collected. History stays on the device and can be cleared.
- Failed requests show a retry option; no answer is invented.

## Integration checklist

1. Implement `assist` with an LLM; keep the rules in the TODO comment in `main.py`, then set `FEATURES["assist"] = True`.
2. Add Indic ASR behind `/api/v1/transcribe`; record audio in the frontend and send it from `speech.js`.
3. Add TTS behind `/api/v1/speak` for languages without device voices.
3b. If real accounts are needed later, use a proper provider. Do not build password, OTP or PIN entry into this app.
4. Replace keyword rules with an evaluated classifier; keep `analyzer.js` and `rules.py` consistent meanwhile.
5. Add rate limiting and make sure request bodies are never logged.
