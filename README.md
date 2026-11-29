# IndiSpeaks: Making Digital India Understandable

Mobile-first, voice-first prototype for understanding digital banking, UPI and scam messages in Odia, Hindi, Bengali and Telugu.

## Run it

Frontend only (demo mode, no backend):

    cd frontend && python3 -m http.server 8080     # open http://localhost:8080
    # or open dist/indispeaks.html directly (single file, built by tools/bundle.py)

With the FastAPI backend (serves the frontend from the same origin):

    pip install fastapi uvicorn
    uvicorn backend.main:app --reload              # http://localhost:8000

Tests: `node tests/run.mjs`. Rebuild single file: `python3 tools/bundle.py`.

Use Chrome on Android for the best chance of speech recognition. Speech support for Odia, Bengali and Telugu varies by browser and device, so the app checks and falls back to text.

## Structure

    frontend/js/config.js    languages, limits, helpline
    frontend/js/i18n.js      UI strings (4 languages)
    frontend/js/speech.js    speech recognition + text-to-speech, with availability checks
    frontend/js/api.js       FastAPI client + backend feature discovery
    frontend/js/analyzer.js  keyword-rule message checker, 13 warning signs (NOT AI)
    frontend/js/learn.js     awareness content: scams, words, rules, steps, quiz
    frontend/js/strings-more.js  extra UI strings (splash, sign-in, Learn)
    backend/rules.py         the same rules in Python (tests fail if they differ)
    frontend/js/demo.js      prewritten sample answers (NOT AI)
    frontend/js/store.js     local-only language + history
    frontend/js/app.js       screens and interaction
    backend/main.py          FastAPI stub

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

1. Implement `assist` with an LLM; keep the rules in the TODO comment in `backend/main.py`, then set `FEATURES["assist"] = True`.
2. Add Indic ASR behind `/api/v1/transcribe`; record audio in the frontend and send it from `speech.js`.
3. Add TTS behind `/api/v1/speak` for languages without device voices.
3b. If real accounts are needed later, use a proper provider. Do not build password, OTP or PIN entry into this app.
4. Replace keyword rules with an evaluated classifier; keep `analyzer.js` and `backend/rules.py` consistent meanwhile.
5. Add rate limiting and make sure request bodies are never logged.
