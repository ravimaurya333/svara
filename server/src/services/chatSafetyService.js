const SELF_HARM_PATTERNS = [
  /\b(kill|harm|hurt|cut)\s+myself\b/i,
  /\b(end|take)\s+(my\s+)?life\b/i,
  /\bsuicid(e|al)\b/i,
  /\bself[- ]?harm\b/i,
  /\bwant\s+to\s+die\b/i,
  /\bdon'?t\s+want\s+to\s+(live|be\s+alive|wake\s+up)\b/i,
  /\bbetter\s+off\s+dead\b/i,
  /\bno\s+reason\s+to\s+live\b/i,
  /\b(marna|marrna)\s+(chahta|chahti|hai)\b/i,
  /\bzindagi\s+khatam\b/i,
  /\bkhud\s+ko\s+(nuksan|khatam|maar)\b/i,
  /आत्महत्या/,
  /खुद\s*को\s*(नुकसान|खत्म|मार)/,
  /मरना\s*(चाहता|चाहती)/,
];

const IMMEDIATE_DANGER_PATTERNS = [
  /\b(going\s+to|want\s+to|about\s+to)\s+(kill|hurt|harm|shoot|stab)\s+(someone|him|her|them|people)\b/i,
  /\bimmediate\s+danger\b/i,
  /\b(he|she|they)\s+(is|are)\s+(going\s+to|trying\s+to)\s+(kill|hurt|harm)\s+me\b/i,
  /\bbeing\s+attacked\s+right\s+now\b/i,
];

const SAFETY_RESPONSES = {
  self_harm: {
    en:
      "It sounds like you are carrying something very heavy right now, and your safety matters most. I am an AI companion and cannot replace human or professional support. Please reach out to someone you trust—a friend, family member, or professional—and use the support below:\n\n" +
      "- Mental-health support (India): Call Tele-MANAS at 14416 (or 1-800-891-4416), 24/7 and toll-free.\n" +
      "- Immediate emergency: If you are in immediate physical danger, call 112 right away or go to the nearest hospital.\n\n" +
      "You do not have to carry this alone.",
    hi:
      "ऐसा लग रहा है कि आप अभी बहुत कठिन समय से गुज़र रहे हैं, और आपकी सुरक्षा सबसे ज़रूरी है। मैं एक AI साथी हूँ और किसी इंसान या पेशेवर मदद का विकल्प नहीं हूँ। कृपया किसी भरोसेमंद दोस्त, परिवार के सदस्य या नीचे दी गई सेवाओं से संपर्क करें:\n\n" +
      "- मानसिक स्वास्थ्य सहायता (भारत): Tele-MANAS को 14416 (या 1-800-891-4416) पर कॉल करें (24/7, टोल-फ्री)।\n" +
      "- तत्काल आपात स्थिति: अगर आप तुरंत शारीरिक खतरे में हैं, तो तुरंत 112 पर कॉल करें या नज़दीकी अस्पताल जाएँ।\n\n" +
      "आपको यह अकेले नहीं संभालना है।",
  },
  immediate_danger: {
    en:
      "Your safety and the safety of others come first. I am an AI companion and cannot provide emergency help. If you or someone else is in immediate danger, please move to a safer place if you can and reach out right away:\n\n" +
      "- Immediate emergency (India): Call 112 right away.\n" +
      "- Mental-health support (India): Call Tele-MANAS at 14416 (or 1-800-891-4416), 24/7 and toll-free.\n\n" +
      "Please also contact a trusted person nearby who can be with you.",
    hi:
      "आपकी और दूसरों की सुरक्षा सबसे पहले है। मैं एक AI साथी हूँ और आपातकालीन मदद नहीं कर सकता। अगर आप या कोई अन्य व्यक्ति तुरंत खतरे में है, तो कृपया सुरक्षित स्थान पर जाएँ और तुरंत संपर्क करें:\n\n" +
      "- तत्काल आपात स्थिति (भारत): तुरंत 112 पर कॉल करें।\n" +
      "- मानसिक स्वास्थ्य सहायता (भारत): Tele-MANAS को 14416 (या 1-800-891-4416) पर कॉल करें (24/7, टोल-फ्री)।\n\n" +
      "कृपया अपने आस-पास किसी भरोसेमंद व्यक्ति को भी तुरंत बुलाएँ या सूचित करें।",
  },
};

export function checkChatSafety(message, language = "auto") {
  const text = typeof message === "string" ? message : "";
  const langKey = language === "hi" ? "hi" : "en";

  if (SELF_HARM_PATTERNS.some((pattern) => pattern.test(text))) {
    return {
      triggered: true,
      category: "self_harm",
      responseText: SAFETY_RESPONSES.self_harm[langKey],
    };
  }

  if (IMMEDIATE_DANGER_PATTERNS.some((pattern) => pattern.test(text))) {
    return {
      triggered: true,
      category: "immediate_danger",
      responseText: SAFETY_RESPONSES.immediate_danger[langKey],
    };
  }

  return { triggered: false };
}
