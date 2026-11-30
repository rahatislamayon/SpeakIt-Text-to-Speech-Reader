/**
 * SpeakIt — Text Normalizer, Language Detector & Smart Chunker
 * Improves Bangla & English TTS pronunciation, handles abbreviations/numbers/symbols,
 * and splits text cleanly at sentence & clause boundaries.
 */
(function (root) {
  'use strict';

  const BANGLA_CHAR_RE = /[\u0980-\u09FF]/;
  const LATIN_WORD_RE = /[A-Za-z]{2,}/;

  // Ordered longest-first so multi-part abbreviations match before single ones
  const BANGLA_ABBREVIATIONS = [
    [/বি\.\s*দ্র\./g, 'বিশেষ দ্রষ্টব্য,'],
    [/খ্রি\.\s*পূ\./g, 'খ্রিস্টপূর্ব'],
    [/খ্রি\./g, 'খ্রিস্টাব্দ'],
    [/কি\.\s*মি\./g, 'কিলোমিটার'],
    [/অধ্যা\./g, 'অধ্যাপক'],
    [/ইঞ্জি\./g, 'ইঞ্জিনিয়ার'],
    [/উদা\./g, 'উদাহরণ,'],
    [/মিঃ/g, 'মিস্টার'],
    [/ড\./g, 'ডক্টর'],
    [/মো\./g, 'মোহাম্মদ'],
    [/পৃ\./g, 'পৃষ্ঠা'],
    [/(\s|^|[০-৯\d])নং(\s|$|[।,])/g, '$1নম্বর$2'],
    [/(\s|^)তাং(\s|$|:)/g, '$1তারিখ$2']
  ];

  function hasBangla(text) {
    return BANGLA_CHAR_RE.test(text || '');
  }

  /**
   * Normalize text for clearer, more natural TTS pronunciation.
   * @param {string} raw
   * @param {'bn'|'en'|'auto'} [langHint='auto']
   * @returns {string}
   */
  function normalizeForSpeech(raw, langHint = 'auto') {
    if (!raw) return '';

    let text = String(raw).normalize('NFC');

    // Remove invisible / zero-width characters (keep ZWJ only in র‍্য)
    text = text
      .replace(/[\u200B\u200C\uFEFF\u00AD]/g, '')
      .replace(/(?<!র)\u200D/g, '');

    const isBn = langHint === 'bn' || (langHint === 'auto' && hasBangla(text));

    // Replace URLs & emails so TTS doesn't spell them out character-by-character
    text = text.replace(/https?:\/\/[^\s)]+/gi, isBn ? ' লিংক ' : ' link ');
    text = text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, isBn ? ' ইমেইল ' : ' email ');

    // Clean hashtags & @mentions
    text = text.replace(/#([\u0980-\u09FFA-Za-z0-9_]+)/g, '$1');
    text = text.replace(/@([A-Za-z0-9_]+)/g, '$1');

    // Remove commas inside large numbers (e.g. ১,২০০ -> ১২০০, 1,200 -> 1200)
    text = text.replace(/([০-৯\d]),(?=[০-৯\d]{3}(?:\D|$))/g, '$1');

    if (isBn) {
      // Expand Bangla abbreviations before sentence splitting
      for (const [pattern, replacement] of BANGLA_ABBREVIATIONS) {
        text = text.replace(pattern, replacement);
      }

      // Bangla decimal numbers (e.g. ৩.৫ -> ৩ দশমিক ৫)
      text = text.replace(/([০-৯]+)\.([০-৯]+)/g, '$1 দশমিক $2');

      // Currency: ৳৫০০ or ৳500 -> ৫০০ টাকা
      text = text.replace(/৳\s*([০-৯\d]+(?:\.[০-৯\d]+)?)/g, '$1 টাকা');
      text = text.replace(/([০-৯\d]+(?:\.[০-৯\d]+)?)\s*৳/g, '$1 টাকা');
      text = text.replace(/\$\s*([০-৯\d]+(?:\.[০-৯\d]+)?)/g, '$1 ডলার');

      // Percentages & Temperatures
      text = text.replace(/([০-৯\d]+(?:\.[০-৯\d]+)?)\s*%/g, '$1 শতাংশ');
      text = text.replace(/([০-৯\d]+(?:\.[০-৯\d]+)?)\s*°\s*[Cc]/g, '$1 ডিগ্রি সেলসিয়াস');
      text = text.replace(/([০-৯\d]+(?:\.[০-৯\d]+)?)\s*°\s*[Ff]/g, '$1 ডিগ্রি ফারেনহাইট');

      // Bangla numeric ranges (e.g. ১০-২০ -> ১০ থেকে ২০)
      text = text.replace(/([০-৯]+)\s*[-–]\s*([০-৯]+)/g, '$1 থেকে $2');

      // Separate English words attached to Bangla suffixes (e.g. API-টি -> API টি)
      text = text.replace(/([A-Za-z0-9]+)-([\u0980-\u09FF]+)/g, '$1 $2');
      text = text.replace(/([\u0980-\u09FF]+)-([A-Za-z0-9]+)/g, '$1 $2');

      // Bangla word slashes (e.g. দিন/রাত -> দিন বা রাত)
      text = text.replace(/([\u0980-\u09FF]+)\/([\u0980-\u09FF]+)/g, '$1 বা $2');
    } else {
      // English currency, percent & temperature cleanup
      text = text.replace(/\$\s*(\d+(?:\.\d+)?)/g, '$1 dollars');
      text = text.replace(/(\d+(?:\.\d+)?)\s*%/g, '$1 percent');
      text = text.replace(/(\d+(?:\.\d+)?)\s*°\s*[Cc]/g, '$1 degrees Celsius');
      text = text.replace(/(\d+(?:\.\d+)?)\s*°\s*[Ff]/g, '$1 degrees Fahrenheit');
    }

    // Smooth out dashes, ellipses, brackets, and quotes for natural phrasing
    text = text
      .replace(/\.{2,}|…/g, ', ')
      .replace(/\s*[—–]\s*/g, ', ')
      .replace(/[\[\](){}]/g, ', ')
      .replace(/[“”‘’"«»]/g, ' ')
      .replace(/[•▪▸►◆★☆✓✔]/g, ', ')
      .replace(/,\s*,+/g, ',')
      .replace(/\s+/g, ' ')
      .trim();

    return text;
  }

  /**
   * Split text into sentences without breaking on decimals or common abbreviations.
   * @param {string} text
   * @returns {string[]}
   */
  function splitSentences(text) {
    if (!text) return [];
    // Temporarily protect dots in decimals (e.g. 3.14) and English abbreviations
    const DOT_PLACEHOLDER = '\uE000';
    let safe = text
      .replace(/(\d)\.(\d)/g, `$1${DOT_PLACEHOLDER}$2`)
      .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|U\.S|U\.K)\./gi, `$1${DOT_PLACEHOLDER}`);

    const rawSentences = safe.match(/[^।\.!?]+[।\.!?]*/g) || [safe];
    return rawSentences
      .map((s) => s.replace(new RegExp(DOT_PLACEHOLDER, 'g'), '.').trim())
      .filter(Boolean);
  }

  /**
   * Split text into chunks <= maxLen, respecting sentence boundaries first,
   * then clause boundaries (, ; :), and finally word boundaries.
   * @param {string} text
   * @param {number} [maxLen=180]
   * @returns {string[]}
   */
  function chunkText(text, maxLen = 180) {
    if (!text) return [];
    const sentences = splitSentences(text);
    const chunks = [];
    let current = '';

    const pushWords = (clause) => {
      const words = clause.split(/\s+/);
      let wordBuf = '';
      for (const word of words) {
        if (word.length > maxLen) {
          if (wordBuf) { chunks.push(wordBuf.trim()); wordBuf = ''; }
          for (let i = 0; i < word.length; i += maxLen) {
            chunks.push(word.slice(i, i + maxLen));
          }
        } else if ((wordBuf + ' ' + word).trim().length > maxLen) {
          if (wordBuf) chunks.push(wordBuf.trim());
          wordBuf = word;
        } else {
          wordBuf = wordBuf ? wordBuf + ' ' + word : word;
        }
      }
      if (wordBuf) chunks.push(wordBuf.trim());
    };

    for (const sentence of sentences) {
      if (sentence.length > maxLen) {
        if (current) { chunks.push(current.trim()); current = ''; }
        // Split long sentence at clause boundaries first
        const clauses = sentence.match(/[^,;:]+[,;:]*/g) || [sentence];
        let clauseBuf = '';
        for (const rawClause of clauses) {
          const clause = rawClause.trim();
          if (!clause) continue;
          if (clause.length > maxLen) {
            if (clauseBuf) { chunks.push(clauseBuf.trim()); clauseBuf = ''; }
            pushWords(clause);
          } else if ((clauseBuf + ' ' + clause).trim().length > maxLen) {
            chunks.push(clauseBuf.trim());
            clauseBuf = clause;
          } else {
            clauseBuf = clauseBuf ? clauseBuf + ' ' + clause : clause;
          }
        }
        if (clauseBuf) chunks.push(clauseBuf.trim());
      } else if ((current + ' ' + sentence).trim().length > maxLen) {
        chunks.push(current.trim());
        current = sentence;
      } else {
        current = current ? current + ' ' + sentence : sentence;
      }
    }

    if (current.trim()) chunks.push(current.trim());
    return chunks.length ? chunks : [text.slice(0, maxLen)];
  }

  /**
   * Split text into language-tagged segments ('bn' or 'en') for Auto mode.
   * Consecutive same-language sentences are merged into one segment.
   * @param {string} text
   * @returns {Array<{lang: 'bn'|'en', text: string}>}
   */
  function splitByLanguage(text) {
    const sentences = splitSentences(text);
    const segments = [];

    for (const sentence of sentences) {
      let lang;
      if (hasBangla(sentence)) {
        lang = 'bn';
      } else if (LATIN_WORD_RE.test(sentence)) {
        lang = 'en';
      } else {
        // Pure numbers/punctuation: inherit previous segment's language or default 'en'
        lang = segments.length > 0 ? segments[segments.length - 1].lang : 'en';
      }

      if (segments.length > 0 && segments[segments.length - 1].lang === lang) {
        segments[segments.length - 1].text += ' ' + sentence;
      } else {
        segments.push({ lang, text: sentence });
      }
    }

    return segments;
  }

  const api = {
    hasBangla,
    normalizeForSpeech,
    splitSentences,
    chunkText,
    splitByLanguage
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.SpeakItText = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

