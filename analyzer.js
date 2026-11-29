// Rule-based suspicious-message checker. This is NOT AI and NOT a verdict:
// it looks for common scam warning signs and always says so.
// Keep in sync with backend/main.py until a trained model replaces both.

const RULES = [
  { code: 'otp', weight: 3,
    re: /(?:share|send|enter|give|tell|provide|submit|reply with|forward)\s+(?:your\s+|the\s+|ur\s+)?(?:otp|upi\s*pin|pin|password|cvv|mpin)|(?:otp|pin|password|cvv)\s*(?:bhejo|batao|bataiye|dijiye|dijie|share karo|send karo)|ओटीपी\s*(?:बताएं|बताइए|दें|भेजें|शेयर)|OTP\s*(?:बताएं|दें|भेजें)|OTP\s*(?:ଦିଅନ୍ତୁ|ଦେବେ|କୁହନ୍ତୁ|ପଠାନ୍ତୁ)|OTP\s*(?:দিন|বলুন|পাঠান)|OTP\s*(?:ఇవ్వండి|చెప్పండి|పంపండి)/i },
  { code: 'app', weight: 3,
    re: /\.apk\b|install (?:the )?(?:app|apk)|download (?:the )?(?:app|apk)|anydesk|teamviewer|quicksupport|screen ?share|ऐप इंस्टॉल|ऐप डाउनलोड/i },
  { code: 'link', weight: 2,
    re: /https?:\/\/|www\.|bit\.ly|tinyurl|goo\.gl|\b[a-z0-9-]+\.(?:xyz|top|click|link|online|site|icu|live|vip|shop)\b/i },
  { code: 'kyc', weight: 2,
    re: /kyc|केवाईसी|কেওয়াইসি|কে ওয়াই সি|కేవైసీ|କେୱାଇସି|(?:aadhaar|aadhar|pan)\s+(?:card\s+)?(?:update|link|verification|verify|expire)|(?:आधार|पैन).*(?:अपडेट|लिंक)/i },
  { code: 'payment', weight: 2,
    re: /collect request|payment request|request(?:ed)? money|accept (?:the )?(?:request|payment)|(?:send|pay|transfer)\s+(?:rs\.?|₹|inr)\s*\d|refund|cashback|processing fee|registration fee|advance fee|पैसे भेजें|रुपये भेजें|ଟଙ୍କା ପଠାନ୍ତୁ|টাকা পাঠান|డబ్బు పంపండి/i },
  { code: 'prize', weight: 2,
    re: /lottery|you(?:'ve| have)? won|congratulations|prize|lucky draw|jackpot|इनाम|लॉटरी|ପୁରସ୍କାର|ଲଟେରୀ|পুরস্কার|লটারি|బహుమతి|లాటరీ/i },
  { code: 'authority', weight: 2,
    re: /digital arrest|\b(?:cbi|ncb|narcotics|enforcement directorate|cyber ?cell|trai|customs)\b|police|arrest warrant|money laundering|court notice|पुलिस|सीबीआई|गिरफ्तार|ପୁଲିସ୍|ଗିରଫ|ସିବିଆଇ|পুলিশ|গ্রেফতার|গ্রেপ্তার|పోలీసు|పోలీస్|అరెస్ట్/i },
  { code: 'bill', weight: 2,
    re: /(?:electricity|power|bijli|बिजली|ବିଜୁଳି|বিদ্যুৎ|విద్యుత్|కరెంట్)[^.]{0,60}(?:disconnect|cut|tonight|कट|बंद|ବନ୍ଦ|କଟ|বন্ধ|কেটে|కట్|నిలిపివేయ)/i },
  { code: 'loanjob', weight: 2,
    re: /instant loan|loan approved|pre-?approved loan|loan app|easy loan|part[- ]time job|work from home|(?:earn|income)\s*(?:rs\.?|₹)?\s*\d|daily (?:income|earning)|(?:like|subscribe)\s*(?:and|&)\s*(?:earn|subscribe)|घर बैठे कमा|ଘରେ ବସି.{0,10}(?:ରୋଜଗାର|ଆୟ)|ঘরে বসে.{0,10}আয়|ఇంట్లో.{0,10}సంపాదన/i },
  { code: 'invest', weight: 2,
    re: /guaranteed (?:return|profit)|double your money|crypto|bitcoin|trading group|stock tip|vip group|investment (?:plan|scheme)|high returns?|daily profit|दोगुना|ଦୁଇଗୁଣ|ଦ୍ୱିଗୁଣ|দ্বিগুণ|రెట్టింపు/i },
  { code: 'qr', weight: 2,
    re: /scan (?:the |this |our )?qr|qr code[^.]{0,40}(?:receive|claim|refund|get)|(?:receive|claim|get)[^.]{0,40}qr code/i },
  { code: 'support', weight: 1,
    re: /call this number|call us (?:on|at)|call\s*\+?\d[\d\s-]{8,}|whatsapp (?:us )?(?:on|at)|contact (?:us )?on whatsapp|customer care number|helpline number/i },
  { code: 'urgency', weight: 1,
    re: /urgent|immediately|within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|will be (?:blocked|suspended|closed|deactivated)|last (?:chance|warning)|account (?:is )?(?:blocked|suspended)|तुरंत|अभी|बंद हो|ब्लॉक|ଅବିଳମ୍ବେ|ତୁରନ୍ତ|ବନ୍ଦ ହୋଇ|ବ୍ଲକ|এখনই|এক্ষুনি|বন্ধ হয়ে|ব্লক|వెంటనే|మూసివేయ|బ్లాక్|నిలిపివేయ/i },
];

// level: 'risk' (Potential Risk Detected) | 'verify' (Needs Verification) | 'none' (No Obvious Warning Signs)
export function analyze(raw) {
  const text = String(raw || '').normalize('NFKC');
  // "Never share your OTP" is a warning, not a request.
  const warned = /(?:do not|don't|never)\s+share/i.test(text);
  const codes = [];
  let score = 0;
  for (const rule of RULES) {
    if (rule.code === 'otp' && warned) continue;
    if (rule.re.test(text)) {
      codes.push(rule.code);
      score += rule.weight;
    }
  }
  const level = score >= 3 ? 'risk' : score >= 1 ? 'verify' : 'none';
  return { level, codes, score };
}
