// Browser speech: recognition (Web Speech API) and spoken replies (speechSynthesis).
// Both are optional. Callers must check availability and fall back to text.
// Production plan: replace with server-side Indic ASR/TTS (see api.js, "transcribe" / "speak").

import { CONFIG } from './config.js';

const Recognition = typeof window !== 'undefined'
  ? (window.SpeechRecognition || window.webkitSpeechRecognition || null)
  : null;

export function recognitionSupported() { return !!Recognition; }

export function ttsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

let voices = [];
function refreshVoices() {
  if (ttsSupported()) voices = window.speechSynthesis.getVoices() || [];
}

export function initVoices(onChange) {
  if (!ttsSupported()) return;
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', () => { refreshVoices(); if (onChange) onChange(); });
  } catch (e) { /* older engines */ }
}

// Returns the installed voice for a locale such as "or-IN", or null. We never speak
// Indic text with a voice for a different language, because the result is unintelligible.
export function findVoice(locale) {
  const want = locale.toLowerCase().replace('_', '-');
  const base = want.split('-')[0];
  const norm = (v) => v.lang.toLowerCase().replace('_', '-');
  return voices.find((v) => norm(v) === want) || voices.find((v) => norm(v).split('-')[0] === base) || null;
}

export function speak(text, locale, opts = {}) {
  if (!ttsSupported()) return { ok: false, reason: 'unsupported' };
  const voice = findVoice(locale);
  if (!voice) return { ok: false, reason: 'no-voice' };
  cancelSpeech();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = opts.rate || 0.9;
  const done = () => { if (opts.onEnd) opts.onEnd(); };
  utterance.onend = done;
  utterance.onerror = done;
  window.speechSynthesis.speak(utterance);
  return { ok: true };
}

export function cancelSpeech() {
  if (ttsSupported()) window.speechSynthesis.cancel();
}

// Creates a one-shot listener. handlers: onInterim(text), onFinal({text, confidence}), onError(code).
// Exactly one of onFinal / onError is called per start().
export function createListener(locale, handlers) {
  if (!Recognition) return null;
  const rec = new Recognition();
  rec.lang = locale;
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  let finalText = '';
  let confidence = 0;
  let failed = false;
  let timer = null;

  rec.onstart = () => {
    timer = setTimeout(() => { try { rec.stop(); } catch (e) { /* already stopped */ } }, CONFIG.LISTEN_TIMEOUT_MS);
  };
  rec.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) {
        finalText += result[0].transcript;
        confidence = result[0].confidence || confidence;
      } else {
        interim += result[0].transcript;
      }
    }
    if (handlers.onInterim) handlers.onInterim((finalText + interim).trim());
  };
  rec.onerror = (event) => {
    failed = true;
    clearTimeout(timer);
    handlers.onError(event.error || 'unknown');
  };
  rec.onend = () => {
    clearTimeout(timer);
    if (failed) return;
    const text = finalText.trim();
    if (text) handlers.onFinal({ text, confidence });
    else handlers.onError('no-speech');
  };

  return {
    start() { try { rec.start(); } catch (e) { failed = true; handlers.onError('start-failed'); } },
    stop() { try { rec.stop(); } catch (e) { /* ignore */ } },
    abort() { failed = true; clearTimeout(timer); try { rec.abort(); } catch (e) { /* ignore */ } },
  };
}
