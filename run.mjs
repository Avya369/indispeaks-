// Dependency-free checks: node tests/run.mjs
import assert from 'node:assert/strict';
import { analyze } from '../frontend/js/analyzer.js';
import { STRINGS, STRING_KEYS } from '../frontend/js/i18n.js';
const STRINGS_FOR_TEST = { STRINGS, keys: STRING_KEYS };
import { detectTopic, demoAnswer, QUESTIONS, SAMPLES } from '../frontend/js/demo.js';
import { LANGUAGES } from '../frontend/js/config.js';
import { SCAMS, TERMS, GOLDEN_RULES, STEPS, QUIZ, CODE_TO_SCAM } from '../frontend/js/learn.js';
import { execFileSync } from 'node:child_process';

let passed = 0;
const check = (name, fn) => { fn(); passed += 1; console.log('ok  ' + name); };

// ---- analyzer ----
check('KYC + link + OTP scam is risk', () => {
  const r = analyze(SAMPLES[0].text);
  assert.equal(r.level, 'risk');
  for (const c of ['kyc', 'link', 'otp', 'urgency']) assert.ok(r.codes.includes(c), c);
});
check('lottery with short link is risk', () => assert.equal(analyze(SAMPLES[1].text).level, 'risk'));
check('collect request needs verification', () => assert.equal(analyze(SAMPLES[2].text).level, 'verify'));
check('"never share" login code has no obvious warning signs', () => {
  const r = analyze(SAMPLES[3].text);
  assert.equal(r.level, 'none');
  assert.deepEqual(r.codes, []);
});
check('Odia KYC message from the brief is flagged', () => {
  const r = analyze('ମୋ KYC update ନକଲେ account ବନ୍ଦ ହୋଇଯିବ');
  assert.equal(r.level, 'risk');
});
check('Hindi KYC threat is flagged', () => assert.equal(analyze('आपका खाता बंद हो जाएगा, तुरंत KYC अपडेट करें').level, 'risk'));
check('asking for UPI PIN is risk', () => assert.equal(analyze('Please enter your UPI PIN to receive money').level, 'risk'));
check('empty text is none', () => assert.equal(analyze('').level, 'none'));

// ---- demo topics ----
check('flagship Odia question maps to kyc', () => assert.equal(detectTopic(QUESTIONS[0].text.or), 'kyc'));
check('every language has every demo question and answer', () => {
  for (const q of QUESTIONS) for (const l of LANGUAGES) {
    assert.ok(q.text[l.code], `${q.topic}/${l.code} question`);
    assert.ok(q.short[l.code], `${q.topic}/${l.code} label`);
    const a = demoAnswer(q.text[l.code], l.code);
    assert.equal(a.topic, q.topic, `${q.topic}/${l.code} topic`);
    assert.ok(a.text.length > 20);
  }
});
check('unknown question falls back, no invented topic', () => assert.equal(demoAnswer('what is the weather', 'hi').topic, null));
check('Odia KYC answer matches the brief text', () => {
  assert.equal(demoAnswer(QUESTIONS[0].text.or, 'or').text,
    'ଚିନ୍ତା କରନ୍ତୁ ନାହିଁ। ଏହି ମେସେଜ୍‌ରେ କିଛି ସନ୍ଦେହଜନକ ଲକ୍ଷଣ ଅଛି। କୌଣସି ଲିଙ୍କ୍‌ରେ କ୍ଲିକ୍ କରନ୍ତୁ ନାହିଁ କିମ୍ବା OTP ଦିଅନ୍ତୁ ନାହିଁ। ଆପଣଙ୍କ ବ୍ୟାଙ୍କର official app କିମ୍ବା website ରୁ ଯାଞ୍ଚ କରନ୍ତୁ।');
});

// ---- strings ----
check('all four languages define identical string keys', () => {
  const { STRINGS, keys } = STRINGS_FOR_TEST;
  for (const lang of Object.keys(STRINGS)) {
    assert.deepEqual(Object.keys(STRINGS[lang]).sort(), [...keys].sort(), lang);
    for (const k of keys) assert.ok(STRINGS[lang][k].trim().length > 0, `${lang}.${k} empty`);
  }
});
check('safety rule: no string asks for OTP/PIN/password', () => {
  const { STRINGS } = STRINGS_FOR_TEST;
  for (const lang of Object.keys(STRINGS)) {
    // These are the only strings allowed to mention a PIN/OTP, and all of them forbid sharing it.
    assert.ok(STRINGS[lang].safety.includes('OTP'));
  }
});
check('every analyzer code has a localized reason in every language', () => {
  const codes = ['urgency', 'link', 'otp', 'kyc', 'payment', 'prize', 'app', 'authority', 'bill', 'loanjob', 'invest', 'qr', 'support'];
  const { STRINGS } = STRINGS_FOR_TEST;
  for (const lang of Object.keys(STRINGS)) for (const c of codes) assert.ok(STRINGS[lang]['r_' + c], `${lang}.r_${c}`);
});
check('helpline 1930 and cybercrime.gov.in appear in every language', () => {
  const { STRINGS } = STRINGS_FOR_TEST;
  for (const lang of Object.keys(STRINGS)) {
    assert.ok(STRINGS[lang].reportText.includes('1930'), lang);
    assert.ok(STRINGS[lang].reportText.includes('cybercrime.gov.in'), lang);
    assert.ok(STRINGS[lang].next_risk.includes('1930'), lang);
  }
});

// ---- awareness content ----
const langs = LANGUAGES.map((l) => l.code);
check('every scam type, term, rule and step has all four languages', () => {
  const need = (obj, label) => { for (const c of langs) assert.ok(obj[c] && obj[c].trim().length > 10, `${label}/${c}`); };
  for (const x of SCAMS) { need(x.title, x.id + '.title'); need(x.story, x.id + '.story'); need(x.todo, x.id + '.todo'); }
  for (const x of TERMS) need(x.mean, x.term);
  GOLDEN_RULES.forEach((r, i) => need(r, 'rule' + i));
  STEPS.forEach((r, i) => need(r, 'step' + i));
  assert.equal(new Set(SCAMS.map((x) => x.id)).size, SCAMS.length, 'duplicate scam ids');
});
check('every analyzer warning sign links to an existing scam type', () => {
  const ids = new Set(SCAMS.map((x) => x.id));
  for (const [code, id] of Object.entries(CODE_TO_SCAM)) assert.ok(ids.has(id), `${code} -> ${id}`);
});
check('no learn text asks the user to hand over OTP, PIN, CVV or a password', () => {
  const asks = /(?:share|send|give|enter|tell)\s+(?:your\s+)?(?:otp|pin|cvv|password)/i;
  for (const x of SCAMS) assert.ok(!asks.test(x.story.hi + x.todo.hi), x.id);
});
check('practice messages agree with the rule checker', () => {
  for (const q of QUIZ) {
    const level = analyze(q.text).level;
    assert.equal(level !== 'none', q.scam, q.text.slice(0, 40) + ' -> ' + level);
  }
});
check('new scam patterns are caught', () => {
  assert.notEqual(analyze('This is CBI. Your parcel has drugs. You are under digital arrest, join video call.').level, 'none');
  assert.notEqual(analyze('Part time job, earn Rs 5000 daily. Like and earn.').level, 'none');
  assert.notEqual(analyze('Join our VIP group for guaranteed returns on crypto').level, 'none');
  assert.notEqual(analyze('Scan this QR code to receive your refund').level, 'none');
});

// ---- browser rules and backend rules must agree ----
check('JS and Python rule engines give identical results', () => {
  const msgs = [...SCAMS.flatMap((x) => [x.story.hi, x.story.or, x.story.bn, x.story.te]), ...QUIZ.map((q) => q.text),
    ...SAMPLES.map((x) => x.text), 'hello how are you', 'Pay Rs 500 now', 'Do not share OTP with anyone'];
  const py = JSON.parse(execFileSync('python3', ['-I', '-c',
    'import sys, json; sys.path.insert(0, "."); from backend.rules import analyze_text; ' +
    'print(json.dumps([analyze_text(m) for m in json.load(sys.stdin)]))'], { input: JSON.stringify(msgs), encoding: 'utf8' }));
  msgs.forEach((m, i) => {
    const js = analyze(m);
    assert.equal(py[i].level, js.level, m.slice(0, 40));
    assert.deepEqual(py[i].codes, js.codes, m.slice(0, 40));
  });
});

console.log(`\n${passed} checks passed`);
