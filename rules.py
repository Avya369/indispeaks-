"""Keyword rules for the message checker. No web framework needed, so tests can import it.

Mirror of frontend/js/analyzer.js. tests/run.mjs runs both on the same messages and fails if
they disagree. These are NOT AI: they flag common scam warning signs and never prove a message
is genuine or fraudulent.
"""

import re
from typing import Dict, List

RULES = [
    ("otp", 3, r"(?:share|send|enter|give|tell|provide|submit|reply with|forward)\s+(?:your\s+|the\s+|ur\s+)?(?:otp|upi\s*pin|pin|password|cvv|mpin)|(?:otp|pin|password|cvv)\s*(?:bhejo|batao|bataiye|dijiye|dijie|share karo|send karo)|ओटीपी\s*(?:बताएं|बताइए|दें|भेजें|शेयर)|OTP\s*(?:बताएं|दें|भेजें)|OTP\s*(?:ଦିଅନ୍ତୁ|ଦେବେ|କୁହନ୍ତୁ|ପଠାନ୍ତୁ)|OTP\s*(?:দিন|বলুন|পাঠান)|OTP\s*(?:ఇవ్వండి|చెప్పండి|పంపండి)"),
    ("app", 3, r"\.apk\b|install (?:the )?(?:app|apk)|download (?:the )?(?:app|apk)|anydesk|teamviewer|quicksupport|screen ?share|ऐप इंस्टॉल|ऐप डाउनलोड"),
    ("link", 2, r"https?://|www\.|bit\.ly|tinyurl|goo\.gl|\b[a-z0-9-]+\.(?:xyz|top|click|link|online|site|icu|live|vip|shop)\b"),
    ("kyc", 2, r"kyc|केवाईसी|কেওয়াইসি|কে ওয়াই সি|కేవైసీ|କେୱାଇସି|(?:aadhaar|aadhar|pan)\s+(?:card\s+)?(?:update|link|verification|verify|expire)|(?:आधार|पैन).*(?:अपडेट|लिंक)"),
    ("payment", 2, r"collect request|payment request|request(?:ed)? money|accept (?:the )?(?:request|payment)|(?:send|pay|transfer)\s+(?:rs\.?|₹|inr)\s*\d|refund|cashback|processing fee|registration fee|advance fee|पैसे भेजें|रुपये भेजें|ଟଙ୍କା ପଠାନ୍ତୁ|টাকা পাঠান|డబ్బు పంపండి"),
    ("prize", 2, r"lottery|you(?:'ve| have)? won|congratulations|prize|lucky draw|jackpot|इनाम|लॉटरी|ପୁରସ୍କାର|ଲଟେରୀ|পুরস্কার|লটারি|బహుమతి|లాటరీ"),
    ("authority", 2, r"digital arrest|\b(?:cbi|ncb|narcotics|enforcement directorate|cyber ?cell|trai|customs)\b|police|arrest warrant|money laundering|court notice|पुलिस|सीबीआई|गिरफ्तार|ପୁଲିସ୍|ଗିରଫ|ସିବିଆଇ|পুলিশ|গ্রেফতার|গ্রেপ্তার|పోలీసు|పోలీస్|అరెస్ట్"),
    ("bill", 2, r"(?:electricity|power|bijli|बिजली|ବିଜୁଳି|বিদ্যুৎ|విద్యుత్|కరెంట్)[^.]{0,60}(?:disconnect|cut|tonight|कट|बंद|ବନ୍ଦ|କଟ|বন্ধ|কেটে|కట్|నిలిపివేయ)"),
    ("loanjob", 2, r"instant loan|loan approved|pre-?approved loan|loan app|easy loan|part[- ]time job|work from home|(?:earn|income)\s*(?:rs\.?|₹)?\s*\d|daily (?:income|earning)|(?:like|subscribe)\s*(?:and|&)\s*(?:earn|subscribe)|घर बैठे कमा|ଘରେ ବସି.{0,10}(?:ରୋଜଗାର|ଆୟ)|ঘরে বসে.{0,10}আয়|ఇంట్లో.{0,10}సంపాదన"),
    ("invest", 2, r"guaranteed (?:return|profit)|double your money|crypto|bitcoin|trading group|stock tip|vip group|investment (?:plan|scheme)|high returns?|daily profit|दोगुना|ଦୁଇଗୁଣ|ଦ୍ୱିଗୁଣ|দ্বিগুণ|రెట్టింపు"),
    ("qr", 2, r"scan (?:the |this |our )?qr|qr code[^.]{0,40}(?:receive|claim|refund|get)|(?:receive|claim|get)[^.]{0,40}qr code"),
    ("support", 1, r"call this number|call us (?:on|at)|call\s*\+?\d[\d\s-]{8,}|whatsapp (?:us )?(?:on|at)|contact (?:us )?on whatsapp|customer care number|helpline number"),
    ("urgency", 1, r"urgent|immediately|within\s+\d+\s*(?:hours?|hrs?|minutes?|mins?)|will be (?:blocked|suspended|closed|deactivated)|last (?:chance|warning)|account (?:is )?(?:blocked|suspended)|तुरंत|अभी|बंद हो|ब्लॉक|ଅବିଳମ୍ବେ|ତୁରନ୍ତ|ବନ୍ଦ ହୋଇ|ବ୍ଲକ|এখনই|এক্ষুনি|বন্ধ হয়ে|ব্লক|వెంటనే|మూసివేయ|బ్లాక్|నిలిపివేయ"),
]
COMPILED = [(code, weight, re.compile(pattern, re.IGNORECASE)) for code, weight, pattern in RULES]
WARNED = re.compile(r"(?:do not|don't|never)\s+share", re.IGNORECASE)

ENGINE = "keyword-rules-v1"


def analyze_text(text: str) -> Dict[str, object]:
    text = text.strip()
    # "Never share your OTP" is a warning, not a request.
    warned = bool(WARNED.search(text))
    codes: List[str] = []
    score = 0
    for code, weight, pattern in COMPILED:
        if code == "otp" and warned:
            continue
        if pattern.search(text):
            codes.append(code)
            score += weight
    level = "risk" if score >= 3 else "verify" if score >= 1 else "none"
    return {"level": level, "codes": codes, "engine": ENGINE}
