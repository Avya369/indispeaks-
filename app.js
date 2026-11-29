// IndiSpeaks UI. Plain DOM, no framework. One render() per state change.
// Screens: welcome, lang, assist (voice dashboard), check (SMS safety checker), history, about.

import { LANGUAGES, DEFAULT_LANG, HELPLINE } from './config.js';
import { t } from './i18n.js';
import { recognitionSupported, initVoices, findVoice, speak, cancelSpeech, createListener } from './speech.js';
import { backend, probeBackend, askBackend, analyzeBackend } from './api.js';
import { analyze } from './analyzer.js';
import { demoAnswer, QUESTIONS, SAMPLES } from './demo.js';
import { loadStore, getSavedLang, saveLang, getProfile, saveProfile, signOutProfile, getHistory, addHistory, clearHistory } from './store.js';
import { loc, CODE_TO_SCAM, SCAMS, TERMS, GOLDEN_RULES, STEPS, QUIZ } from './learn.js';

const appRoot = document.getElementById('app');

const state = {
  screen: 'splash',
  langFrom: 'login',
  lang: DEFAULT_LANG,
  // profile (local only, no password)
  name: '',
  signedIn: false,
  nameInput: '',
  // learn
  learnTab: 'scams',
  learnOpen: null,
  quizIndex: 0,
  quizPick: null,
  quizScore: 0,
  // assistant
  step: 'idle', // idle | listening | confirm | thinking | answer | error
  interim: '',
  raw: '',
  transcript: '',
  editText: '',
  editing: false,
  lowConf: false,
  question: '',
  answer: null,
  error: null,
  typed: '',
  // checker
  checkText: '',
  checkResult: null,
  checkListening: false,
  checkInterim: '',
  checkConfirm: false,
  checkError: null,
  checkBusy: false,
  // history
  confirmClear: false,
};

let listener = null;
let listenerSeq = 0;

// ---------- helpers ----------

const T = (key) => t(state.lang, key);
const curLang = () => LANGUAGES.find((l) => l.code === state.lang) || LANGUAGES[0];
const voiceAvailable = () => !!findVoice(curLang().speech);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICON = {
  mic: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/></svg>',
  speaker: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
  stop: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>',
  home: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-8Z"/></svg>',
  shield: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4.5 6v5.5c0 4.4 3 7.9 7.5 9.5 4.5-1.6 7.5-5.1 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>',
  clock: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  globe: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.5 5.4 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.4-3.5-8.5s1.1-6 3.5-8.5Z"/></svg>',
  warn: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 3 19.5h18L12 4Z"/><path d="M12 10v4.5M12 17.2v.1"/></svg>',
  ask: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.3 2.1c-.7.4-1.1.9-1.1 1.7M12 16.7v.1"/></svg>',
  info: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.1"/></svg>',
  chev: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  back: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  tick: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  book: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v15H6.5A1.5 1.5 0 0 0 5 20.5v-15Z"/><path d="M5 20.5A1.5 1.5 0 0 1 6.5 19H19M9 8.5h6"/></svg>',
  phone: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h3l1.5 4-2 1.3a10 10 0 0 0 4.2 4.2L15 11.5l4 1.5v3a2 2 0 0 1-2 2A13 13 0 0 1 5 6a2 2 0 0 1 2-2Z"/></svg>',
  user: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
};

const LOGO = '<svg class="logo" viewBox="0 0 64 64" role="img" aria-label="IndiSpeaks logo"><rect width="64" height="64" rx="16" class="logo-bg"/><path class="logo-bubble" d="M16 20a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H31l-9 8v-8a6 6 0 0 1-6-6V20Z"/><g class="logo-bars"><path d="M24 23v9M32 19v17M40 25v5"/></g></svg>';

const LEVEL_ICON = { risk: ICON.warn, verify: ICON.ask, none: ICON.info };

// ---------- speech output ----------

function speakText(text, rate) {
  if (!voiceAvailable()) return;
  speak(text, curLang().speech, { rate });
}

function todaysRule() {
  const day = Math.floor(Date.now() / 86400000);
  return loc(GOLDEN_RULES[day % GOLDEN_RULES.length], state.lang);
}

function textFor(what) {
  if (what === 'greeting') return T('greeting');
  if (what === 'tip') return todaysRule();
  if (what === 'rules') return GOLDEN_RULES.map((r) => loc(r, state.lang)).join(' ');
  if (what === 'steps') return STEPS.map((r) => loc(r, state.lang)).join(' ');
  if (what.startsWith('scam:')) {
    const s = SCAMS.find((x) => x.id === what.slice(5));
    return s ? loc(s.title, state.lang) + '. ' + loc(s.story, state.lang) + ' ' + loc(s.todo, state.lang) : '';
  }
  if (what === 'answer') return state.answer ? state.answer.text : '';
  if (what === 'check' && state.checkResult) {
    const lv = state.checkResult.level;
    return T(lv) + '. ' + T('next_' + lv);
  }
  return '';
}

// ---------- speech input ----------

function stopListener() {
  listenerSeq += 1;
  if (listener) { listener.abort(); listener = null; }
  state.checkListening = false;
  if (state.step === 'listening') state.step = 'idle';
}

const SPEECH_ERRORS = {
  'no-speech': 'noisy',
  'audio-capture': 'micBlocked',
  'not-allowed': 'micBlocked',
  'service-not-allowed': 'micBlocked',
  'language-not-supported': 'noLang',
  network: 'networkErr',
};

function showError(target, key, retry) {
  if (target === 'assist') {
    state.step = 'error';
    state.error = { key, retry: retry || null };
  } else {
    state.checkListening = false;
    state.checkError = key;
  }
  render();
}

function beginListening(target) {
  cancelSpeech();
  if (!recognitionSupported()) { showError(target, 'noMic'); return; }
  if (listener) listener.abort();
  const seq = ++listenerSeq;
  state.error = null;
  state.checkError = null;
  if (target === 'assist') {
    state.step = 'listening';
    state.interim = '';
  } else {
    state.checkListening = true;
    state.checkInterim = '';
    state.checkConfirm = false;
  }
  render();

  listener = createListener(curLang().speech, {
    onInterim: (text) => {
      if (seq !== listenerSeq) return;
      const el = document.getElementById(target === 'assist' ? 'interim' : 'check-interim');
      if (el) el.textContent = text;
    },
    onFinal: ({ text, confidence }) => {
      if (seq !== listenerSeq) return;
      handleHeard(target, text, confidence);
    },
    onError: (code) => {
      if (seq !== listenerSeq || code === 'aborted') return;
      const key = SPEECH_ERRORS[code] || 'noMic';
      showError(target, key, key === 'networkErr' || key === 'noisy' ? 'listen' : null);
    },
  });
  if (!listener) { showError(target, 'noMic'); return; }
  listener.start();
}

function handleHeard(target, text, confidence) {
  const tooShort = text.replace(/\s/g, '').length < 3;
  if (tooShort) { showError(target, 'unclear', 'listen'); return; }
  const lowConfidence = confidence > 0 && confidence < 0.5;
  if (target === 'assist') {
    // Always keep the original transcript so the person can correct it, never guess silently.
    state.raw = text;
    state.transcript = text;
    state.editing = false;
    state.lowConf = lowConfidence;
    state.step = 'confirm';
    render();
    speakText(T('confirmQ'));
  } else {
    state.checkText = (state.checkText ? state.checkText + ' ' : '') + text;
    state.checkListening = false;
    state.checkConfirm = true;
    render();
  }
}

// ---------- assistant ----------

function resetAssist() {
  Object.assign(state, {
    step: 'idle', interim: '', raw: '', transcript: '', editText: '', editing: false,
    lowConf: false, question: '', answer: null, error: null,
  });
}

async function getAnswer(text) {
  if (backend.online && backend.features.assist) {
    const res = await askBackend(text, state.lang);
    return { text: res.answer, topic: res.topic || null, source: 'server' };
  }
  return demoAnswer(text, state.lang);
}

async function submitQuestion(text) {
  const question = text.trim();
  if (!question) return;
  state.question = question;
  state.step = 'thinking';
  state.error = null;
  render();
  try {
    const answer = await getAnswer(question);
    state.answer = answer;
    state.step = 'answer';
    addHistory({ kind: 'ask', lang: state.lang, input: question, output: answer.text });
    render();
    if (state.screen === 'assist') speakText(answer.text);
  } catch (err) {
    // No answer was produced, and we do not pretend otherwise.
    state.step = 'error';
    state.error = { key: 'networkErr', retry: 'ask' };
    render();
  }
}

// ---------- message checker ----------

async function runCheck() {
  const text = state.checkText.trim();
  if (!text) return;
  state.checkBusy = true;
  state.checkError = null;
  state.checkConfirm = false;
  render();
  let result = null;
  try {
    if (backend.online && backend.features.analyze) {
      const res = await analyzeBackend(text, state.lang);
      result = { level: res.level, codes: res.codes || [], source: 'server' };
    } else {
      const local = analyze(text);
      result = { level: local.level, codes: local.codes, source: 'local' };
    }
    addHistory({ kind: 'check', lang: state.lang, input: text, output: t(state.lang, result.level) });
  } catch (err) {
    state.checkError = 'networkErr';
  }
  state.checkResult = result;
  state.checkBusy = false;
  render();
  if (result) speakText(textFor('check'));
}

// ---------- views ----------

function reportCard() {
  return `<section class="card report" aria-label="${esc(T('reportTitle'))}">
    <h3>${ICON.shield}<span>${esc(T('reportTitle'))}</span></h3>
    <p>${esc(T('reportText'))}</p>
    <div class="helpline">
      <a class="helpline-num" href="tel:${HELPLINE.phone}" lang="en">${HELPLINE.phone}</a>
      <a class="helpline-site" href="${HELPLINE.url}" target="_blank" rel="noopener noreferrer" lang="en">${HELPLINE.site}</a>
    </div>
  </section>`;
}

function playRow(what) {
  const ok = voiceAvailable();
  const dis = ok ? '' : ' disabled';
  return `<div class="audio-row">
    <button class="btn secondary" data-act="play" data-arg="${what}"${dis}>${ICON.speaker}<span>${esc(T('play'))}</span></button>
    <button class="btn secondary" data-act="slow" data-arg="${what}"${dis}><span>${esc(T('slow'))}</span></button>
    <button class="btn ghost" data-act="stopaudio">${ICON.stop}<span>${esc(T('stopAudio'))}</span></button>
  </div>${ok ? '' : `<p class="note">${esc(T('noVoice'))}</p>`}`;
}

function topbar(title, showLang) {
  const l = curLang();
  const langBtn = showLang
    ? `<button class="chip lang-chip" data-act="goto" data-arg="lang" aria-label="${esc(l.english)}">${ICON.globe}<span lang="${l.code}">${l.native}</span></button>`
    : '';
  return `<header class="topbar">${LOGO}<div class="topbar-title">${title}</div>${langBtn}</header>`;
}

function nav() {
  const items = [['assist', 'home', 'navHome'], ['check', 'shield', 'navCheck'], ['learn', 'book', 'navLearn'], ['history', 'clock', 'navHistory']];
  return `<nav class="bottom-nav" lang="${state.lang}">${items.map(([id, icon, key]) =>
    `<button data-act="goto" data-arg="${id}"${state.screen === id ? ' aria-current="page"' : ''}>${ICON[icon]}<span>${esc(T(key))}</span></button>`).join('')}</nav>`;
}

function viewSplash() {
  return `<button class="splash" data-act="splash-skip" lang="${state.lang}">
    <span class="splash-logo">${LOGO}</span>
    <span class="splash-name">IndiSpeaks</span>
    <span class="splash-tag" lang="en">Making Digital India Understandable</span>
    <span class="splash-langs" aria-hidden="true">${LANGUAGES.map((l) => `<span lang="${l.code}">${l.native}</span>`).join('')}</span>
    <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="splash-hint">${esc(T('splashHint'))}</span>
  </button>`;
}

function viewLogin() {
  const l = curLang();
  const langs = LANGUAGES.map((x) => {
    const sel = x.code === state.lang;
    return `<button type="button" role="radio" aria-checked="${sel}" class="lang-btn compact${sel ? ' sel' : ''}" data-act="setlang" data-arg="${x.code}">
      <span class="native" lang="${x.code}">${x.native}</span><span class="eng" lang="en">${x.english}</span></button>`;
  }).join('');
  return `<main class="screen login" lang="${l.code}">
    <div class="brand">${LOGO}<h1>IndiSpeaks</h1><p class="tagline" lang="en">Making Digital India Understandable</p></div>
    <form class="card login-card" id="login-form" autocomplete="off">
      <h2>${esc(T('loginTitle'))}</h2>
      <p class="label">${esc(T('chooseLang'))}</p>
      <div class="lang-grid" role="radiogroup" aria-label="${esc(T('chooseLang'))}">${langs}</div>
      <label class="label" for="name">${esc(T('nameLabel'))}</label>
      <input id="name" class="field" type="text" maxlength="40" value="${esc(state.nameInput)}" autocomplete="off" autocapitalize="words" enterkeyhint="go">
      <button class="btn primary xl" type="submit">${ICON.user}<span>${esc(T('signIn'))}</span></button>
      <button class="btn secondary xl" type="button" data-act="guest">${esc(T('guest'))}</button>
      <p class="note">${esc(T('loginNote'))}</p>
    </form>
    <p class="safety">${ICON.shield}<span>${esc(T('safety'))}</span></p>
    <button class="link" data-act="goto" data-arg="about" lang="en">About this prototype</button>
  </main>`;
}

function viewLang() {
  const cards = LANGUAGES.map((l) => {
    const sel = l.code === state.lang;
    return `<button role="radio" aria-checked="${sel}" class="lang-btn${sel ? ' sel' : ''}" data-act="setlang" data-arg="${l.code}">
      <span class="native" lang="${l.code}">${l.native}</span>
      <span class="eng" lang="en">${l.english}</span>
      ${sel ? `<span class="tick">${ICON.tick}</span>` : ''}
    </button>`;
  }).join('');
  return `<main class="screen" lang="${state.lang}">
    <header class="topbar"><button class="icon-btn" data-act="goto" data-arg="back" aria-label="${esc(T('back'))}">${ICON.back}</button><div class="topbar-title"><h1>${esc(T('chooseLang'))}</h1></div></header>
    <div class="lang-list" role="radiogroup" aria-label="${esc(T('chooseLang'))}">${cards}</div>
    ${voiceAvailable() ? '' : `<p class="note">${esc(T('noVoice'))}</p>`}
    <button class="btn primary xl" data-act="goto" data-arg="back">${esc(T('continue'))}</button>
  </main>`;
}

function stageHtml() {
  switch (state.step) {
    case 'listening':
      return `<button class="mic-btn live" data-act="mic" aria-label="${esc(T('stop'))}">${ICON.stop}</button>
        <p class="hint strong">${esc(T('listening'))}</p>
        <p class="interim" id="interim">${esc(state.interim)}</p>`;
    case 'confirm': {
      const changed = state.transcript !== state.raw;
      return `<article class="card confirm">
        ${state.lowConf ? `<p class="warn-line">${esc(T('unclear'))}</p>` : ''}
        <p class="label">${esc(T('heard'))}</p>
        ${state.editing
          ? `<textarea id="edit-text" class="field" rows="4">${esc(state.editText)}</textarea>
             <button class="btn primary xl" data-act="edit-save">${esc(T('useThis'))}</button>`
          : `<blockquote class="transcript">${esc(state.transcript)}</blockquote>
             ${changed ? `<p class="orig"><span>${esc(T('original'))}</span> ${esc(state.raw)}</p>` : ''}
             <p class="q">${esc(T('confirmQ'))}</p>
             <div class="stack">
               <button class="btn primary xl" data-act="confirm">${ICON.tick}<span>${esc(T('yes'))}</span></button>
               <div class="row2">
                 <button class="btn secondary" data-act="edit">${esc(T('edit'))}</button>
                 <button class="btn secondary" data-act="speak-again">${ICON.mic}<span>${esc(T('speakAgain'))}</span></button>
               </div>
             </div>`}
      </article>`;
    }
    case 'thinking':
      return `<div class="thinking"><span class="spinner" aria-hidden="true"></span><p>${esc(T('thinking'))}</p></div>`;
    case 'answer': {
      const a = state.answer;
      const srcLabel = a.source === 'demo' ? 'Sample answer (demo, not AI)' : 'Answer from server';
      const showReport = a.topic === 'kyc' || a.topic === 'report';
      return `<blockquote class="transcript muted">${esc(state.question)}</blockquote>
        <article class="card answer">
          <p class="answer-text">${esc(a.text)}</p>
          ${playRow('answer')}
          <p class="src" lang="en">${srcLabel}</p>
        </article>
        ${showReport ? reportCard() : ''}
        <div class="stack">
          <button class="btn primary xl" data-act="goto" data-arg="check">${ICON.shield}<span>${esc(T('checkMessage'))}</span></button>
          <button class="btn secondary xl" data-act="speak-again">${ICON.mic}<span>${esc(T('speakAgain'))}</span></button>
        </div>`;
    }
    case 'error': {
      const e = state.error;
      const micDown = e.key === 'noMic' || e.key === 'micBlocked' || e.key === 'noLang';
      const retryBtn = e.retry === 'ask'
        ? `<button class="btn primary xl" data-act="retry-ask">${esc(T('retry'))}</button>`
        : (!micDown ? `<button class="btn primary xl" data-act="speak-again">${ICON.mic}<span>${esc(T('speakAgain'))}</span></button>` : '');
      return `<article class="card error" role="alert">
        <p class="error-text">${esc(T(e.key))}</p>
        <div class="stack">${retryBtn}
          <button class="btn ${micDown ? 'primary xl' : 'secondary'}" data-act="focus-typed">${esc(T('typeInstead'))}</button>
        </div>
      </article>`;
    }
    default:
      return `<div class="bubble"><p>${esc(T('greeting'))}</p>${playRow('greeting')}</div>
        <button class="mic-btn" data-act="mic" aria-label="${esc(T('tapToSpeak'))}">${ICON.mic}</button>
        <p class="hint strong">${esc(T('tapToSpeak'))}</p>`;
  }
}

function viewAssist() {
  const l = curLang();
  const live = backend.online && backend.features.assist;
  const banner = live ? '' : `<button class="banner" data-act="goto" data-arg="about"><span class="tag" lang="en">DEMO</span><span>${esc(T('demoBanner'))}</span></button>`;
  const chips = state.step === 'idle'
    ? `<section class="chip-block"><p class="label">${esc(T('tryAsking'))}</p><div class="chips">${QUESTIONS.map((q, i) =>
      `<button class="chip" data-act="ask-chip" data-arg="${i}">${esc(q.short[l.code])}</button>`).join('')}</div></section>`
    : '';
  return `<main class="screen with-nav" lang="${l.code}">
    ${topbar('<span class="wordmark">IndiSpeaks</span>', true)}
    <p class="hello">${esc(T('hello'))}${state.name ? ', <strong>' + esc(state.name) + '</strong>' : ''}</p>
    ${banner}
    <section class="stage" aria-live="polite">${stageHtml()}</section>
    <form class="typed" id="typed-form">
      <label class="label" for="typed">${esc(T('typeInstead'))}</label>
      <div class="typed-row">
        <input id="typed" class="field" type="text" value="${esc(state.typed)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send">
        <button class="btn primary" type="submit">${esc(T('send'))}</button>
      </div>
    </form>
    ${chips}
    ${state.step === 'idle' ? homeExtras() : ''}
    <p class="safety small">${ICON.shield}<span>${esc(T('safety'))}</span></p>
    <button class="link" data-act="signout">${esc(T('signOut'))}</button>
  </main>${nav()}`;
}

function homeExtras() {
  const tiles = [
    ['goto', 'check', 'shield', 'navCheck'],
    ['learn-tab', 'scams', 'book', 'navLearn'],
    ['learn-tab', 'help', 'phone', 'tileHelp'],
  ].map(([act, arg, icon, key]) => `<button class="tile" data-act="${act}" data-arg="${arg}">${ICON[icon]}<span>${esc(T(key))}</span></button>`).join('');
  return `<section class="tiles" aria-label="${esc(T('navLearn'))}">${tiles}</section>
    <section class="card tip"><h3>${ICON.info}<span>${esc(T('tipTitle'))}</span></h3><p class="tip-text">${esc(todaysRule())}</p>
      <div class="audio-row"><button class="btn secondary" data-act="play" data-arg="tip"${voiceAvailable() ? '' : ' disabled'}>${ICON.speaker}<span>${esc(T('play'))}</span></button></div></section>`;
}

function learnMoreBtn(codes) {
  // Prefer the most specific scam type when several warning signs match.
  const order = ['authority', 'bill', 'loanjob', 'invest', 'kyc', 'qr', 'prize', 'payment', 'otp', 'support', 'app'];
  const code = order.find((c) => codes.includes(c));
  if (!code) return '';
  return `<button class="btn secondary" data-act="learn-open" data-arg="${CODE_TO_SCAM[code]}">${ICON.book}<span>${esc(T('learnMore'))}</span></button>`;
}

function resultHtml() {
  const r = state.checkResult;
  if (!r) return '';
  const lv = r.level;
  const reasons = r.codes.length
    ? `<h3>${esc(T('why'))}</h3><ul class="reasons">${r.codes.map((c) => `<li>${esc(T('r_' + c))}</li>`).join('')}</ul>`
    : `<p>${esc(T('noneNote'))}</p>`;
  return `<section class="result ${lv}" aria-live="polite">
      <div class="badge">${LEVEL_ICON[lv]}<h2>${esc(T(lv))}</h2></div>
      ${reasons}
      <h3>${esc(T('next'))}</h3>
      <p>${esc(T('next_' + lv))}</p>
      ${playRow('check')}
      <p class="limit">${esc(T('limit'))}</p>
      ${learnMoreBtn(r.codes)}
      <p class="src" lang="en">Source: ${r.source === 'server' ? 'server' : 'local keyword rules (prototype)'}</p>
    </section>${lv !== 'none' ? reportCard() : ''}`;
}

function viewCheck() {
  const canDictate = recognitionSupported();
  const listening = state.checkListening
    ? `<div class="card listen-box"><p class="hint strong">${esc(T('listening'))}</p><p class="interim" id="check-interim">${esc(state.checkInterim)}</p><button class="btn secondary" data-act="check-mic">${ICON.stop}<span>${esc(T('stop'))}</span></button></div>`
    : '';
  const err = state.checkError ? `<article class="card error" role="alert"><p class="error-text">${esc(T(state.checkError))}</p></article>` : '';
  const confirm = state.checkConfirm
    ? `<div class="card confirm"><p class="q">${esc(T('confirmQ'))}</p><div class="row2"><button class="btn primary" data-act="check-run">${esc(T('yes'))}</button><button class="btn secondary" data-act="check-mic">${esc(T('speakAgain'))}</button></div></div>`
    : '';
  return `<main class="screen with-nav" lang="${state.lang}">
    ${topbar(`<h1>${esc(T('checkerTitle'))}</h1>`, true)}
    <label class="label" for="check-text">${esc(T('pasteHere'))}</label>
    <textarea id="check-text" class="field big" rows="6" autocomplete="off" spellcheck="false">${esc(state.checkText)}</textarea>
    ${listening}${confirm}${err}
    <div class="row2">
      <button class="btn secondary xl" data-act="check-mic"${canDictate ? '' : ' disabled'}>${ICON.mic}<span>${esc(T('dictate'))}</span></button>
      <button class="btn primary xl" data-act="check-run"${state.checkBusy ? ' disabled' : ''}>${esc(T('analyze'))}</button>
    </div>
    ${canDictate ? '' : `<p class="note">${esc(T('noMic'))}</p>`}
    <section class="chip-block"><p class="label">${esc(T('sample'))}</p><div class="chips">${SAMPLES.map((s, i) =>
      `<button class="chip" lang="en" data-act="sample" data-arg="${i}">${s.label}</button>`).join('')}</div></section>
    ${resultHtml()}
    <p class="safety small">${ICON.shield}<span>${esc(T('safety'))}</span></p>
  </main>${nav()}`;
}

function learnTabs() {
  const tabs = [['scams', 'tabScams'], ['words', 'tabWords'], ['rules', 'tabRules'], ['quiz', 'tabQuiz'], ['help', 'tabHelp']];
  return `<div class="tabs" role="tablist" aria-label="${esc(T('learnTitle'))}">${tabs.map(([id, key]) =>
    `<button role="tab" class="tab" aria-selected="${state.learnTab === id}" data-act="learn-tab" data-arg="${id}">${esc(T(key))}</button>`).join('')}</div>`;
}

function listenBtn(what) {
  return `<button class="btn secondary" data-act="play" data-arg="${what}"${voiceAvailable() ? '' : ' disabled'}>${ICON.speaker}<span>${esc(T('play'))}</span></button>`;
}

function learnBody() {
  const lang = state.lang;
  switch (state.learnTab) {
    case 'words':
      return `<dl class="terms">${TERMS.map((x) => `<div class="term"><dt lang="en">${esc(x.term)}</dt><dd>${esc(loc(x.mean, lang))}</dd></div>`).join('')}</dl>`;
    case 'rules':
      return `<ul class="rules">${GOLDEN_RULES.map((r) => `<li>${ICON.tick}<span>${esc(loc(r, lang))}</span></li>`).join('')}</ul>
        <div class="audio-row">${listenBtn('rules')}</div>`;
    case 'help':
      return `<ol class="steps">${STEPS.map((r) => `<li>${esc(loc(r, lang))}</li>`).join('')}</ol>
        <div class="audio-row">${listenBtn('steps')}</div>${reportCard()}`;
    case 'quiz':
      return quizHtml();
    default:
      return `<ul class="learn-list">${SCAMS.map((x) => `<li><details class="hist learn" data-id="${x.id}"${state.learnOpen === x.id ? ' open' : ''}>
        <summary><span class="learn-ico">${ICON.warn}</span><span class="learn-title">${esc(loc(x.title, lang))}</span></summary>
        <div class="learn-body"><p>${esc(loc(x.story, lang))}</p>
          <p class="todo"><strong>${esc(T('whatToDo'))}:</strong> ${esc(loc(x.todo, lang))}</p>
          <div class="audio-row">${listenBtn('scam:' + x.id)}</div></div></details></li>`).join('')}</ul>`;
  }
}

function quizHtml() {
  const total = QUIZ.length;
  if (state.quizIndex >= total) {
    return `<article class="card"><h2>${esc(T('quizScore'))}: ${state.quizScore} / ${total}</h2>
      <button class="btn primary xl" data-act="quiz-again">${esc(T('quizAgain'))}</button></article>`;
  }
  const item = QUIZ[state.quizIndex];
  const answered = state.quizPick !== null;
  const right = answered && (state.quizPick === 'scam') === item.scam;
  let feedback = '';
  if (answered) {
    const codes = item.scam ? analyze(item.text).codes : [];
    const why = item.scam
      ? `<ul class="reasons">${codes.map((c) => `<li>${esc(T('r_' + c))}</li>`).join('')}</ul>`
      : `<p>${esc(T('quizOkWhy'))}</p>`;
    feedback = `<div class="result ${right ? 'none' : 'verify'}" aria-live="polite"><div class="badge">${right ? ICON.tick : ICON.warn}<h2>${esc(T(right ? 'quizRight' : 'quizWrong'))}</h2></div>
      <p><strong>${esc(T(item.scam ? 'quizScam' : 'quizOk'))}</strong></p>${why}
      <button class="btn primary xl" data-act="quiz-next">${esc(T('quizNext'))}</button></div>`;
  }
  return `<article class="card quiz">
    <p class="label">${esc(T('quizIntro'))} <span lang="en">(${state.quizIndex + 1} / ${total})</span></p>
    <blockquote class="sms" lang="en">${esc(item.text)}</blockquote>
    <div class="row2"><button class="btn secondary xl" data-act="quiz-pick" data-arg="scam"${answered ? ' disabled' : ''}>${ICON.warn}<span>${esc(T('quizScam'))}</span></button>
      <button class="btn secondary xl" data-act="quiz-pick" data-arg="ok"${answered ? ' disabled' : ''}>${ICON.tick}<span>${esc(T('quizOk'))}</span></button></div>
    ${feedback}</article>`;
}

function viewLearn() {
  return `<main class="screen with-nav" lang="${state.lang}">
    ${topbar(`<h1>${esc(T('learnTitle'))}</h1>`, true)}
    ${learnTabs()}
    ${learnBody()}
    <p class="limit">${esc(T('limit'))}</p>
  </main>${nav()}`;
}

function fmtTime(ts) {
  try { return new Date(ts).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
}

function viewHistory() {
  const items = getHistory();
  const list = items.length
    ? `<ul class="hist-list">${items.map((h) => {
      const l = LANGUAGES.find((x) => x.code === h.lang) || LANGUAGES[0];
      return `<li><details class="hist"><summary>
        <span class="hist-meta">${h.kind === 'check' ? ICON.shield : ICON.mic}<time>${esc(fmtTime(h.ts))}</time><span lang="${l.code}">${l.native}</span></span>
        <span class="hist-in" lang="${l.code}">${esc(h.input)}</span></summary>
        <p class="hist-out" lang="${l.code}">${esc(h.output)}</p></details></li>`;
    }).join('')}</ul>`
    : `<p class="empty">${esc(T('empty'))}</p>`;
  let clearBlock = '';
  if (items.length) {
    clearBlock = state.confirmClear
      ? `<div class="card"><p class="q">${esc(T('clearSure'))}</p><div class="row2"><button class="btn danger" data-act="clear-yes">${esc(T('clear'))}</button><button class="btn secondary" data-act="clear-no">${esc(T('cancel'))}</button></div></div>`
      : `<button class="btn secondary" data-act="clear-ask">${esc(T('clear'))}</button>`;
  }
  return `<main class="screen with-nav" lang="${state.lang}">
    ${topbar(`<h1>${esc(T('historyTitle'))}</h1>`, true)}
    <p class="note">${esc(T('historyNote'))}</p>
    ${list}${clearBlock}
  </main>${nav()}`;
}

function viewAbout() {
  const rows = LANGUAGES.map((l) => `<tr><td>${l.english} (${l.speech})</td><td>${findVoice(l.speech) ? 'voice found' : 'no voice installed'}</td></tr>`).join('');
  const features = backend.features;
  const serverLine = !backend.online
    ? 'Not connected (running in demo mode)'
    : `Connected. assist: ${features.assist ? 'on' : 'off'}, analyze: ${features.analyze ? 'on' : 'off'}, transcribe: ${features.transcribe ? 'on' : 'off'}, speak: ${features.speak ? 'on' : 'off'}`;
  return `<main class="screen about" lang="en">
    <header class="topbar"><button class="icon-btn" data-act="goto" data-arg="back" aria-label="Back">${ICON.back}</button><div class="topbar-title"><h1>About this prototype</h1></div></header>
    <section class="card"><h2>Works now</h2><ul>
      <li>Splash screen, then a sign-in screen where language and an optional name are chosen. Returning users go straight to Home.</li>
      <li>Learn section: 10 scam types, 10 banking words, 7 safety rules, steps to take after a scam and a 7-message practice quiz, each readable and playable in all four languages.</li>
      <li>Language choice (Odia, Hindi, Bengali, Telugu), saved on this device.</li>
      <li>Microphone capture with a confirmation step, manual correction and the original transcript kept, where the browser supports speech recognition.</li>
      <li>Spoken replies, only where this device has a voice for the chosen language.</li>
      <li>Text input at every step, and clear messages for noise, unclear speech, blocked microphone and lost connection.</li>
      <li>Official reporting guidance: bank, 1930, cybercrime.gov.in. The app never asks for OTP, PIN or passwords and never moves money.</li>
    </ul></section>
    <section class="card"><h2>Simulated (not AI)</h2><ul>
      <li>Sign-in is a profile saved on this phone only: a name and a language. There is no password, OTP or account, so it is not real authentication and nothing is checked on a server.</li>
      <li>The Learn text and quiz were written by an AI model from commonly published awareness guidance. They have not been reviewed by a financial-literacy or cyber-safety expert.</li>
      <li>Assistant answers are prewritten samples for four topics: KYC messages, OTP/PIN, UPI, and reporting fraud.</li>
      <li>The message checker is a keyword and pattern rule set covering 13 warning signs. It cannot confirm that a message is genuine or fake.</li>
    </ul></section>
    <section class="card"><h2>Still needs integration</h2><ul>
      <li>LLM answers: POST /api/v1/assist is a stub that returns 501.</li>
      <li>Server-side Indic speech recognition for accents and mixed-language speech: /api/v1/transcribe.</li>
      <li>Server-side text-to-speech for languages with no device voice: /api/v1/speak.</li>
      <li>A trained, evaluated scam classifier to replace the keyword rules.</li>
      <li>Review of every string by native speakers, and testing with real elderly and first-time users.</li>
      <li>Privacy, security and legal review before any pilot. Verify helpline details at launch.</li>
    </ul></section>
    <section class="card"><h2>This device, right now</h2>
      <table><tbody>
        <tr><td>Speech recognition API</td><td>${recognitionSupported() ? 'present (language support is only known when you try)' : 'not available'}</td></tr>
        ${rows}
        <tr><td>Backend</td><td>${serverLine}</td></tr>
      </tbody></table>
    </section>
  </main>`;
}

// ---------- render ----------

function render() {
  const active = document.activeElement;
  const focusId = active && active.id ? active.id : null;
  const selStart = active && typeof active.selectionStart === 'number' ? active.selectionStart : null;
  const views = { splash: viewSplash, login: viewLogin, lang: viewLang, assist: viewAssist, check: viewCheck, learn: viewLearn, history: viewHistory, about: viewAbout };
  appRoot.innerHTML = (views[state.screen] || viewLogin)();
  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) {
      el.focus();
      if (selStart !== null && typeof el.setSelectionRange === 'function') {
        try { el.setSelectionRange(selStart, selStart); } catch (e) { /* not a text field */ }
      }
    }
  }
}

function go(screen) {
  cancelSpeech();
  stopListener();
  if (screen === 'back') screen = state.langFrom === 'lang' ? 'login' : state.langFrom;
  if (screen === 'lang' || screen === 'about') state.langFrom = state.screen;
  state.screen = screen;
  state.confirmClear = false;
  render();
  window.scrollTo(0, 0);
}

function signIn(withName) {
  const name = withName ? state.nameInput : '';
  saveProfile(name);
  state.name = getProfile().name;
  state.signedIn = true;
  resetAssist();
  state.screen = 'assist';
  render();
  window.scrollTo(0, 0);
  speakText(T('greeting'));
}

let splashTimer = null;
function leaveSplash() {
  if (state.screen !== 'splash') return;
  clearTimeout(splashTimer);
  // Returning users skip sign-in. Everyone else sees it once.
  state.screen = state.signedIn ? 'assist' : 'login';
  render();
}

function handle(act, arg) {
  switch (act) {
    case 'splash-skip': leaveSplash(); break;
    case 'guest': signIn(false); break;
    case 'signout':
      signOutProfile();
      state.name = '';
      state.signedIn = false;
      state.nameInput = '';
      resetAssist();
      go('login');
      break;
    case 'learn-tab':
      state.learnTab = arg;
      if (state.screen !== 'learn') go('learn'); else render();
      break;
    case 'learn-open':
      state.learnTab = 'scams';
      state.learnOpen = arg;
      go('learn');
      break;
    case 'quiz-pick':
      if (state.quizPick === null) {
        state.quizPick = arg;
        if ((arg === 'scam') === QUIZ[state.quizIndex].scam) state.quizScore += 1;
        render();
      }
      break;
    case 'quiz-next': state.quizIndex += 1; state.quizPick = null; render(); break;
    case 'quiz-again': Object.assign(state, { quizIndex: 0, quizPick: null, quizScore: 0 }); render(); break;
    case 'goto': go(arg); break;
    case 'setlang':
      state.lang = arg;
      saveLang(arg);
      resetAssist();
      state.checkResult = null;
      render();
      break;
    case 'mic':
      if (state.step === 'listening') { if (listener) listener.stop(); } else beginListening('assist');
      break;
    case 'confirm': submitQuestion(state.transcript); break;
    case 'edit':
      state.editing = true;
      state.editText = state.transcript;
      render();
      { const el = document.getElementById('edit-text'); if (el) el.focus(); }
      break;
    case 'edit-save': {
      const text = (document.getElementById('edit-text') || {}).value || state.editText;
      if (text.trim()) state.transcript = text.trim();
      state.editing = false;
      render();
      break;
    }
    case 'speak-again':
      cancelSpeech();
      resetAssist();
      if (state.screen !== 'assist') state.screen = 'assist';
      beginListening('assist');
      break;
    case 'play': speakText(textFor(arg), 0.9); break;
    case 'slow': speakText(textFor(arg), 0.65); break;
    case 'stopaudio': cancelSpeech(); break;
    case 'ask-chip': submitQuestion(QUESTIONS[Number(arg)].text[state.lang]); break;
    case 'focus-typed': { const el = document.getElementById('typed'); if (el) el.focus(); break; }
    case 'retry-ask': submitQuestion(state.question); break;
    case 'check-mic':
      if (state.checkListening) { if (listener) listener.stop(); } else beginListening('check');
      break;
    case 'check-run': runCheck(); break;
    case 'sample':
      state.checkText = SAMPLES[Number(arg)].text;
      state.checkResult = null;
      state.checkConfirm = false;
      state.checkError = null;
      render();
      break;
    case 'clear-ask': state.confirmClear = true; render(); break;
    case 'clear-no': state.confirmClear = false; render(); break;
    case 'clear-yes': clearHistory(); state.confirmClear = false; render(); break;
    default: break;
  }
}

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-act]');
  if (!el || el.disabled) return;
  handle(el.dataset.act, el.dataset.arg);
});

document.addEventListener('toggle', (event) => {
  const el = event.target;
  if (el && el.classList && el.classList.contains('learn')) {
    if (el.open) state.learnOpen = el.dataset.id;
    else if (state.learnOpen === el.dataset.id) state.learnOpen = null;
  }
}, true);

document.addEventListener('input', (event) => {
  const id = event.target.id;
  if (id === 'typed') state.typed = event.target.value;
  else if (id === 'check-text') state.checkText = event.target.value;
  else if (id === 'edit-text') state.editText = event.target.value;
  else if (id === 'name') state.nameInput = event.target.value;
});

document.addEventListener('submit', (event) => {
  event.preventDefault();
  if (event.target.id === 'login-form') { signIn(true); return; }
  if (event.target.id === 'typed-form') {
    const text = state.typed;
    state.typed = '';
    submitQuestion(text);
  }
});

async function init() {
  loadStore();
  const saved = getSavedLang();
  if (saved && LANGUAGES.some((l) => l.code === saved)) state.lang = saved;
  const profile = getProfile();
  state.name = profile.name;
  state.signedIn = profile.signedIn;
  const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  splashTimer = setTimeout(leaveSplash, calm ? 1200 : 2600);
  initVoices(() => { if (state.step !== 'listening' && !state.checkListening) render(); });
  render();
  await probeBackend();
  render();
}

init();
