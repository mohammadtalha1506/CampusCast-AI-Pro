const logger = require('../utils/logger');

// Built-in translation dictionary for common school phrases
// Works completely offline - no API needed
const translations = {
  // English to Urdu
  'en_ur': {
    'holiday': 'چھٹی',
    'tomorrow': 'کل',
    'school': 'اسکول',
    'exam': 'امتحان',
    'examination': 'امتحان',
    'class': 'جماعت',
    'student': 'طالب علم',
    'students': 'طلباء',
    'teacher': 'استاد',
    'teachers': 'اساتذہ',
    'principal': 'پرنسپل',
    'notice': 'نوٹس',
    'announcement': 'اعلان',
    'important': 'اہم',
    'attention': 'توجہ',
    'assembly': 'اسمبلی',
    'sports': 'کھیل',
    'result': 'نتیجہ',
    'results': 'نتائج',
    'library': 'لائبریری',
    'laboratory': 'تجربہ گاہ',
    'homework': 'ہوم ورک',
    'timetable': 'ٹائم ٹیبل',
    'schedule': 'شیڈول',
    'uniform': 'یونیفارم',
    'fee': 'فیس',
    'parent': 'والدین',
    'parents': 'والدین',
    'meeting': 'میٹنگ',
    'welcome': 'خوش آمدید',
    'congratulations': 'مبارکباد',
    'thank you': 'شکریہ',
    'please': 'براہ کرم',
    'monday': 'پیر',
    'tuesday': 'منگل',
    'wednesday': 'بدھ',
    'thursday': 'جمعرات',
    'friday': 'جمعہ',
    'saturday': 'ہفتہ',
    'sunday': 'اتوار',
    'morning': 'صبح',
    'afternoon': 'دوپہر',
    'evening': 'شام',
    'cancelled': 'منسوخ',
    'postponed': 'ملتوی',
    'birthday': 'سالگرہ',
    'celebration': 'جشن',
    'event': 'تقریب',
    'fire': 'آگ',
    'earthquake': 'زلزلہ',
    'emergency': 'ایمرجنسی',
    'evacuation': 'انخلاء',
    'safety': 'حفاظت',
  },

  // English to Hindi
  'en_hi': {
    'holiday': 'छुट्टी',
    'tomorrow': 'कल',
    'school': 'विद्यालय',
    'exam': 'परीक्षा',
    'examination': 'परीक्षा',
    'class': 'कक्षा',
    'student': 'छात्र',
    'students': 'छात्रगण',
    'teacher': 'शिक्षक',
    'teachers': 'शिक्षकगण',
    'principal': 'प्रधानाचार्य',
    'notice': 'सूचना',
    'announcement': 'घोषणा',
    'important': 'महत्वपूर्ण',
    'attention': 'ध्यान',
    'assembly': 'सभा',
    'sports': 'खेल',
    'result': 'परिणाम',
    'results': 'परिणाम',
    'library': 'पुस्तकालय',
    'laboratory': 'प्रयोगशाला',
    'homework': 'गृहकार्य',
    'timetable': 'समय-सारिणी',
    'schedule': 'अनुसूची',
    'uniform': 'यूनिफॉर्म',
    'fee': 'शुल्क',
    'parent': 'अभिभावक',
    'parents': 'अभिभावकगण',
    'meeting': 'बैठक',
    'welcome': 'स्वागत',
    'congratulations': 'बधाई',
    'thank you': 'धन्यवाद',
    'please': 'कृपया',
    'monday': 'सोमवार',
    'tuesday': 'मंगलवार',
    'wednesday': 'बुधवार',
    'thursday': 'गुरुवार',
    'friday': 'शुक्रवार',
    'saturday': 'शनिवार',
    'sunday': 'रविवार',
    'morning': 'सुबह',
    'afternoon': 'दोपहर',
    'evening': 'शाम',
    'cancelled': 'रद्द',
    'postponed': 'स्थगित',
    'birthday': 'जन्मदिन',
    'celebration': 'उत्सव',
    'event': 'कार्यक्रम',
    'fire': 'आग',
    'earthquake': 'भूकंप',
    'emergency': 'आपातकाल',
    'evacuation': 'निकासी',
    'safety': 'सुरक्षा',
  },

  // English to Kashmiri
  'en_ks': {
    'holiday': 'رخصتی',
    'tomorrow': 'پگاہ',
    'school': 'مدرسہ',
    'exam': 'امتحان',
    'student': 'طالب عِلم',
    'students': 'طلبا',
    'teacher': 'ماسٹر',
    'notice': 'اطلاع',
    'announcement': 'اعلان',
    'important': 'اہم',
    'welcome': 'بہ خیر مُبارک',
    'thank you': 'شکریہ',
    'morning': 'صبح',
    'evening': 'شام',
    'fire': 'نار',
    'earthquake': 'بھوئنچال',
    'emergency': 'ایمرجنسی',
    'safety': 'حفاظت',
    'congratulations': 'مبارک',
    'birthday': 'یَوم پیدائش',
  },
};

// Common sentence patterns for direct translation
const sentencePatterns = {
  'en_ur': {
    'School will remain closed tomorrow': 'کل اسکول بند رہے گا',
    'Tomorrow is a holiday': 'کل چھٹی ہے',
    'Exams will start from Monday': 'امتحانات پیر سے شروع ہوں گے',
    'All students must attend assembly': 'تمام طلباء اسمبلی میں شرکت کریں',
    'Parents meeting is scheduled': 'والدین کی میٹنگ کا شیڈول بنایا گیا ہے',
    'Congratulations to all students': 'تمام طلباء کو مبارکباد',
    'Please wear proper uniform': 'براہ کرم مناسب یونیفارم پہنیں',
  },
  'en_hi': {
    'School will remain closed tomorrow': 'कल विद्यालय बंद रहेगा',
    'Tomorrow is a holiday': 'कल छुट्टी है',
    'Exams will start from Monday': 'परीक्षा सोमवार से शुरू होगी',
    'All students must attend assembly': 'सभी छात्र सभा में उपस्थित हों',
    'Parents meeting is scheduled': 'अभिभावक बैठक निर्धारित है',
    'Congratulations to all students': 'सभी छात्रों को बधाई',
    'Please wear proper uniform': 'कृपया उचित यूनिफॉर्म पहनें',
  },
};

function translateText(text, sourceLang, targetLang) {
  if (sourceLang === targetLang) return text;

  const dictKey = `${sourceLang}_${targetLang}`;
  const dict = translations[dictKey];

  if (!dict) {
    return {
      translated: text,
      method: 'unsupported',
      message: `Translation from ${sourceLang} to ${targetLang} is not yet supported`,
    };
  }

  // Check for exact sentence pattern matches first
  const patterns = sentencePatterns[dictKey] || {};
  const lowerText = text.toLowerCase().trim();

  for (const [pattern, translation] of Object.entries(patterns)) {
    if (lowerText === pattern.toLowerCase()) {
      return {
        translated: translation,
        method: 'pattern',
        confidence: 'high',
      };
    }
  }

  // Word-by-word translation with original structure preserved
  let translated = text;
  const wordsTranslated = [];

  // Sort by length (longer phrases first to avoid partial matches)
  const entries = Object.entries(dict).sort((a, b) => b[0].length - a[0].length);

  for (const [english, translation] of entries) {
    const regex = new RegExp(`\\b${english}\\b`, 'gi');
    if (regex.test(translated)) {
      translated = translated.replace(regex, translation);
      wordsTranslated.push({ from: english, to: translation });
    }
  }

  return {
    translated,
    method: wordsTranslated.length > 0 ? 'dictionary' : 'none',
    wordsTranslated: wordsTranslated.length,
    confidence: wordsTranslated.length > 0 ? 'medium' : 'low',
    note: wordsTranslated.length === 0
      ? 'No matching words found in dictionary. Consider adding to the translation dictionary.'
      : undefined,
  };
}

function getSupportedLanguages() {
  return [
    { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr' },
    { code: 'ur', name: 'Urdu', nativeName: 'اردو', direction: 'rtl' },
    { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', direction: 'ltr' },
    { code: 'ks', name: 'Kashmiri', nativeName: 'کٲشُر', direction: 'rtl' },
  ];
}

module.exports = {
  translateText,
  getSupportedLanguages,
};
