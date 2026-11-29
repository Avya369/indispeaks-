// Local-only storage: language choice, optional display name and conversation history.
// Nothing here leaves the device. Storage can be unavailable (private mode), so
// everything is kept in memory first and persisted on a best-effort basis.
// This is a convenience profile, NOT authentication: there is no password, OTP or account.

import { CONFIG } from './config.js';

const STORE_KEY = 'indispeaks.v1';
let memory = { lang: null, history: [], name: '', signedIn: false };

function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(memory)); } catch (e) { /* storage unavailable */ }
}

export function loadStore() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      memory = {
        lang: saved.lang || null,
        history: Array.isArray(saved.history) ? saved.history : [],
        name: typeof saved.name === 'string' ? saved.name : '',
        signedIn: !!saved.signedIn,
      };
    }
  } catch (e) { /* ignore */ }
  return memory;
}

export function getSavedLang() { return memory.lang; }

export function saveLang(code) { memory.lang = code; persist(); }

export function getProfile() { return { name: memory.name, signedIn: memory.signedIn }; }

// name may be empty for a guest.
export function saveProfile(name) { memory.name = String(name || '').trim().slice(0, 40); memory.signedIn = true; persist(); }

export function signOutProfile() { memory.name = ''; memory.signedIn = false; persist(); }

export function getHistory() { return memory.history; }

// entry: { kind: 'ask' | 'check', lang, input, output }
export function addHistory(entry) {
  memory.history.unshift({ id: Date.now() + Math.random(), ts: Date.now(), ...entry });
  memory.history = memory.history.slice(0, CONFIG.HISTORY_LIMIT);
  persist();
}

export function clearHistory() { memory.history = []; persist(); }
