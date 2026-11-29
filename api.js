// Client for the FastAPI backend (backend/main.py).
// With no backend, nothing here makes a network call and the app stays in demo mode.
// A failed request is surfaced as NetworkError. It is never replaced by an invented answer.

import { CONFIG } from './config.js';

export class NetworkError extends Error {}

// What the connected server says it can do. Everything is false until /api/health answers.
export const backend = {
  online: false,
  features: { assist: false, analyze: false, transcribe: false, speak: false },
};

async function request(path, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(CONFIG.API_BASE + path, { ...options, signal: controller.signal });
    if (!res.ok) throw new NetworkError('HTTP ' + res.status);
    return await res.json();
  } catch (err) {
    throw err instanceof NetworkError ? err : new NetworkError(err && err.message ? err.message : 'network');
  } finally {
    clearTimeout(timer);
  }
}

function postJson(path, body) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }, CONFIG.API_TIMEOUT_MS);
}

export async function probeBackend() {
  if (!CONFIG.API_BASE) return backend;
  try {
    const health = await request('/api/health', { method: 'GET' }, CONFIG.HEALTH_TIMEOUT_MS);
    backend.online = !!health.ok;
    Object.assign(backend.features, health.features || {});
  } catch (e) {
    backend.online = false;
  }
  return backend;
}

// POST /api/v1/assist   { text, language } -> { answer, topic?, engine }
export function askBackend(text, language) { return postJson('/api/v1/assist', { text, language }); }

// POST /api/v1/analyze  { text, language } -> { level, codes, engine }
export function analyzeBackend(text, language) { return postJson('/api/v1/analyze', { text, language }); }

// Not wired yet (see README "Integration checklist"):
//   POST /api/v1/transcribe  audio -> { text, confidence, language }
//   POST /api/v1/speak       { text, language } -> audio
