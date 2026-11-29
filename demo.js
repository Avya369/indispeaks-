// Prewritten sample answers for demo mode. These are NOT AI output.
// They exist so the voice journey can be shown honestly without a backend.
// Replace with the FastAPI /api/v1/assist call (see api.js) when an LLM is integrated.

const ANSWERS = {
  kyc: {
    or: 'ଚିନ୍ତା କରନ୍ତୁ ନାହିଁ। ଏହି ମେସେଜ୍‌ରେ କିଛି ସନ୍ଦେହଜନକ ଲକ୍ଷଣ ଅଛି। କୌଣସି ଲିଙ୍କ୍‌ରେ କ୍ଲିକ୍ କରନ୍ତୁ ନାହିଁ କିମ୍ବା OTP ଦିଅନ୍ତୁ ନାହିଁ। ଆପଣଙ୍କ ବ୍ୟାଙ୍କର official app କିମ୍ବା website ରୁ ଯାଞ୍ଚ କରନ୍ତୁ।',
    hi: 'चिंता न करें। इस मैसेज में कुछ संदिग्ध संकेत हैं। किसी लिंक पर क्लिक न करें और OTP न दें। अपने बैंक के आधिकारिक ऐप या वेबसाइट से जाँच करें।',
    bn: 'চিন্তা করবেন না। এই মেসেজে কিছু সন্দেহজনক লক্ষণ আছে। কোনো লিংকে ক্লিক করবেন না এবং OTP দেবেন না। আপনার ব্যাঙ্কের official app বা website থেকে যাচাই করুন।',
    te: 'కంగారు పడకండి. ఈ మెసేజ్‌లో కొన్ని అనుమానాస్పద సూచనలు ఉన్నాయి. ఏ లింక్‌ను క్లిక్ చేయకండి, OTP ఇవ్వకండి. మీ బ్యాంక్ official app లేదా website ద్వారా నిర్ధారించుకోండి.',
  },
  otp: {
    or: 'OTP, UPI PIN, ପାସୱାର୍ଡ କିମ୍ବା CVV କାହାକୁ କୁହନ୍ତୁ ନାହିଁ, ବ୍ୟାଙ୍କ ବୋଲି କହିଲେ ମଧ୍ୟ ନୁହେଁ। ପ୍ରକୃତ ବ୍ୟାଙ୍କ ଫୋନ୍ କିମ୍ବା ମେସେଜ୍‌ରେ କେବେ ଏସବୁ ମାଗେ ନାହିଁ। କେହି ମାଗିଲେ ଫୋନ୍ କାଟି ଦିଅନ୍ତୁ।',
    hi: 'OTP, UPI PIN, पासवर्ड या CVV किसी को न बताएँ, बैंक वाले को भी नहीं। असली बैंक कभी फ़ोन या मैसेज पर ये नहीं माँगता। कोई माँगे तो फ़ोन काट दें।',
    bn: 'OTP, UPI PIN, পাসওয়ার্ড বা CVV কাউকে বলবেন না, ব্যাঙ্কের লোক বললেও না। আসল ব্যাঙ্ক ফোনে বা মেসেজে কখনও এগুলো চায় না। কেউ চাইলে ফোন কেটে দিন।',
    te: 'OTP, UPI PIN, పాస్‌వర్డ్ లేదా CVV ఎవరికీ చెప్పకండి, బ్యాంక్ వారమని చెప్పినా సరే. నిజమైన బ్యాంక్ ఫోన్‌లో లేదా మెసేజ్‌లో ఇవి ఎప్పుడూ అడగదు. ఎవరైనా అడిగితే ఫోన్ పెట్టేయండి.',
  },
  report: {
    or: 'ଠକେଇ ହୋଇଥିଲେ କିମ୍ବା ସନ୍ଦେହ ହେଲେ ତୁରନ୍ତ ଆପଣଙ୍କ ବ୍ୟାଙ୍କକୁ ଜଣାନ୍ତୁ। ତା’ପରେ 1930 ରେ ଫୋନ୍ କରନ୍ତୁ କିମ୍ବା cybercrime.gov.in ରେ ଅଭିଯୋଗ କରନ୍ତୁ। ଶୀଘ୍ର ଜଣାଇଲେ ଟଙ୍କା ଅଟକିବାର ସମ୍ଭାବନା ବଢ଼େ।',
    hi: 'ठगी हुई हो या शक हो तो तुरंत अपने बैंक को बताएँ। फिर 1930 पर कॉल करें या cybercrime.gov.in पर शिकायत दर्ज करें। जल्दी बताने से पैसे रुकने की संभावना बढ़ती है।',
    bn: 'প্রতারণা হলে বা সন্দেহ হলে সঙ্গে সঙ্গে আপনার ব্যাঙ্ককে জানান। তারপর 1930 নম্বরে ফোন করুন বা cybercrime.gov.in-এ অভিযোগ করুন। তাড়াতাড়ি জানালে টাকা আটকানোর সম্ভাবনা বাড়ে।',
    te: 'మోసం జరిగినా లేదా అనుమానం ఉన్నా వెంటనే మీ బ్యాంక్‌కు తెలియజేయండి. తర్వాత 1930కి కాల్ చేయండి లేదా cybercrime.gov.in లో ఫిర్యాదు చేయండి. త్వరగా చెబితే డబ్బు ఆపే అవకాశం పెరుగుతుంది.',
  },
  upi: {
    or: 'UPI ଦ୍ୱାରା ମୋବାଇଲରୁ ସିଧାସଳଖ ବ୍ୟାଙ୍କ ଖାତାରୁ ଟଙ୍କା ପଠାଇ ଓ ପାଇ ପାରିବେ। ଟଙ୍କା ପଠାଇବା ସମୟରେ ହିଁ PIN ଦିଆଯାଏ। ଟଙ୍କା ପାଇବା ପାଇଁ କେବେ PIN ଦେବାକୁ ପଡ଼େ ନାହିଁ। କେହି ‘ଟଙ୍କା ପାଇବା’ ପାଇଁ PIN ମାଗିଲେ ତାହା ଠକେଇ।',
    hi: 'UPI से आप मोबाइल से सीधे बैंक खाते से पैसे भेज या पा सकते हैं। पैसे भेजने के लिए ही PIN डालना होता है। पैसे पाने के लिए कभी PIN नहीं डालना पड़ता। अगर कोई ‘पैसे पाने’ के लिए PIN माँगे, तो वह ठगी है।',
    bn: 'UPI দিয়ে মোবাইল থেকে সরাসরি ব্যাঙ্ক অ্যাকাউন্ট থেকে টাকা পাঠানো ও পাওয়া যায়। শুধু টাকা পাঠানোর সময় PIN দিতে হয়। টাকা পেতে কখনও PIN দিতে হয় না। কেউ ‘টাকা পাওয়ার’ জন্য PIN চাইলে সেটা প্রতারণা।',
    te: 'UPI ద్వారా మొబైల్ నుండి నేరుగా బ్యాంక్ ఖాతా నుండి డబ్బు పంపవచ్చు, పొందవచ్చు. డబ్బు పంపేటప్పుడు మాత్రమే PIN ఇవ్వాలి. డబ్బు పొందడానికి ఎప్పుడూ PIN ఇవ్వనవసరం లేదు. ‘డబ్బు వస్తుంది’ అని PIN అడిగితే అది మోసం.',
  },
};

const FALLBACK = {
  or: 'ଡେମୋ ମୋଡ୍‌ରେ ମୁଁ କେବଳ KYC ମେସେଜ୍, OTP/PIN, UPI ଏବଂ ଅଭିଯୋଗ ବିଷୟରେ ନମୁନା ଉତ୍ତର ଦେଇପାରିବି। ପୂର୍ଣ୍ଣ ଉତ୍ତର ପାଇଁ ବ୍ୟାକଏଣ୍ଡ ଯୋଗ କରିବାକୁ ପଡ଼ିବ।',
  hi: 'डेमो मोड में मैं सिर्फ़ KYC मैसेज, OTP/PIN, UPI और शिकायत के बारे में नमूना जवाब दे सकता हूँ। पूरे जवाब के लिए बैकएंड जोड़ना होगा।',
  bn: 'ডেমো মোডে আমি শুধু KYC মেসেজ, OTP/PIN, UPI ও অভিযোগ নিয়ে নমুনা উত্তর দিতে পারি। পূর্ণ উত্তরের জন্য ব্যাকএন্ড যুক্ত করতে হবে।',
  te: 'డెమో మోడ్‌లో నేను KYC మెసేజ్, OTP/PIN, UPI, ఫిర్యాదు గురించి మాత్రమే నమూనా సమాధానాలు ఇవ్వగలను. పూర్తి సమాధానాలకు బ్యాకెండ్ కలపాలి.',
};

// Tap-to-ask example questions (one per topic, in each language).
export const QUESTIONS = [
  { topic: 'kyc', text: {
    or: 'ମୋତେ ଗୋଟିଏ ବ୍ୟାଙ୍କ ମେସେଜ୍ ଆସିଛି। ମୋ KYC update ନକଲେ account ବନ୍ଦ ହୋଇଯିବ ବୋଲି କହୁଛି। ମୁଁ କଣ କରିବି?',
    hi: 'मुझे बैंक का मैसेज आया है कि KYC अपडेट नहीं किया तो अकाउंट बंद हो जाएगा। मैं क्या करूँ?',
    bn: 'আমার ব্যাঙ্কের মেসেজ এসেছে যে KYC আপডেট না করলে অ্যাকাউন্ট বন্ধ হয়ে যাবে। আমি কী করব?',
    te: 'KYC అప్‌డేట్ చేయకపోతే ఖాతా మూసివేస్తామని బ్యాంక్ మెసేజ్ వచ్చింది. నేను ఏమి చేయాలి?',
  }, short: { or: 'KYC ମେସେଜ୍', hi: 'KYC मैसेज', bn: 'KYC মেসেজ', te: 'KYC మెసేజ్' } },
  { topic: 'otp', text: {
    or: 'OTP କାହାକୁ କହିହେବ କି?', hi: 'OTP किसी को बता सकते हैं?', bn: 'OTP কাউকে বলা যায়?', te: 'OTP ఎవరికైనా చెప్పవచ్చా?',
  }, short: { or: 'OTP', hi: 'OTP', bn: 'OTP', te: 'OTP' } },
  { topic: 'upi', text: {
    or: 'UPI କ’ଣ?', hi: 'UPI क्या है?', bn: 'UPI কী?', te: 'UPI అంటే ఏమిటి?',
  }, short: { or: 'UPI', hi: 'UPI', bn: 'UPI', te: 'UPI' } },
  { topic: 'report', text: {
    or: 'ଠକେଇ ହେଲେ ଅଭିଯୋଗ କେଉଁଠି କରିବେ?', hi: 'ठगी हो जाए तो शिकायत कहाँ करें?', bn: 'প্রতারণা হলে কোথায় অভিযোগ করব?', te: 'మోసం జరిగితే ఎక్కడ ఫిర్యాదు చేయాలి?',
  }, short: { or: 'ଅଭିଯୋଗ', hi: 'शिकायत', bn: 'অভিযোগ', te: 'ఫిర్యాదు' } },
];

// Sample suspicious messages for the checker. Labels are short Latin words people already see in SMS.
export const SAMPLES = [
  { label: 'KYC', text: 'Dear customer, your SBI account will be blocked today. Update KYC immediately: http://sbi-kyc-update.xyz/login and share OTP.' },
  { label: 'Lottery', text: 'Congratulations! You won Rs 25,00,000 lottery. Click bit.ly/claim to receive prize.' },
  { label: 'UPI', text: 'Collect request of Rs 2000 from Ramesh Stores. Accept the request to receive money.' },
  { label: 'Code', text: '482913 is your login code for ABC Bank. Never share it with anyone.' },
];

// Topic order matters: KYC first because it is the flagship scenario.
const TOPIC_PATTERNS = [
  ['kyc', /kyc|केवाईसी|কেওয়াইসি|কে ওয়াই সি|కేవైసీ|କେୱାଇସି/i],
  ['report', /1930|report|complain|cybercrime|शिकायत|रिपोर्ट|অভিযোগ|রিপোর্ট|ଅଭିଯୋଗ|ରିପୋର୍ଟ|ఫిర్యాదు|రిపోర్ట్|ठगी|धोखाधड़ी|প্রতারণা|ଠକେଇ|మోసం/i],
  ['otp', /otp|ओटीपी|ওটিপি|ଓଟିପି|ఓటీపీ|(?:^|[^a-z])pin(?:[^a-z]|$)|पिन|পিন|ପିନ୍|పిన్|password|पासवर्ड|পাসওয়ার্ড|ପାସୱାର୍ଡ|పాస్‌వర్డ్|cvv/i],
  ['upi', /upi|यूपीआई|ইউপিআই|ୟୁପିଆଇ|యూపీఐ/i],
];

export function detectTopic(text) {
  const s = String(text || '').normalize('NFKC');
  for (const [topic, re] of TOPIC_PATTERNS) {
    if (re.test(s)) return topic;
  }
  return null;
}

export function demoAnswer(text, lang) {
  const topic = detectTopic(text);
  if (topic) return { text: ANSWERS[topic][lang] || ANSWERS[topic].hi, topic, source: 'demo' };
  return { text: FALLBACK[lang] || FALLBACK.hi, topic: null, source: 'demo' };
}
