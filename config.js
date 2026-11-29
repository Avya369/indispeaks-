// IndiSpeaks configuration. Everything environment-specific lives here.

export const LANGUAGES = [
  { code: 'or', native: 'ଓଡ଼ିଆ', english: 'Odia', speech: 'or-IN' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', speech: 'hi-IN' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali', speech: 'bn-IN' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', speech: 'te-IN' },
];

// The walkthrough in the brief is Odia, so Odia is the first-run default.
export const DEFAULT_LANG = 'or';

export const CONFIG = {
  // '' means "no backend": the app runs on local demo answers and local rules.
  // index.html sets window.INDISPEAKS_API_BASE (same origin when served by FastAPI).
  API_BASE: (typeof window !== 'undefined' && window.INDISPEAKS_API_BASE) || '',
  API_TIMEOUT_MS: 15000,
  HEALTH_TIMEOUT_MS: 4000,
  HISTORY_LIMIT: 30,
  // Below this recognition confidence we ask the user to check the transcript.
  CONFIDENCE_MIN: 0.5,
  LISTEN_TIMEOUT_MS: 12000,
};

export const HELPLINE = { phone: '1930', site: 'cybercrime.gov.in', url: 'https://cybercrime.gov.in' };
