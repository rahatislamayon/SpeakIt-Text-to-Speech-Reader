/**
 * SpeakIt — Banglish (Romanized Bengali) Detector & Transliterator
 * Converts social-media Banglish text (e.g., "ami banglay kotha boli",
 * "kmn aso bhai?") into Bengali script (বাংলা) for natural Bangla TTS.
 */
(function (root) {
  'use strict';

  // High-frequency Banglish words & social-media shorthands -> exact Bengali
  const BANGLISH_DICT = {
    // Pronouns & Possessives
    ami: 'আমি', tumi: 'তুমি', apni: 'আপনি', tui: 'তুই', she: 'সে', se: 'সে',
    amra: 'আমরা', tomra: 'তোমরা', apnara: 'আপনারা', tara: 'তারা', ora: 'ওরা',
    amar: 'আমার', amr: 'আমার', tomar: 'তোমার', tmr: 'তোমার', tmi: 'তুমি',
    apnar: 'আপনার', tor: 'তোর', tar: 'তার', or: 'ওর',
    amader: 'আমাদের', tomader: 'তোমাদের', apnader: 'আপনাদের', tader: 'তাদের', oder: 'ওদের',
    amake: 'আমাকে', tomake: 'তোমাকে', apnake: 'আপনাকে', take: 'তাকে',
    eta: 'এটা', ota: 'ওটা', sheta: 'সেটা', seta: 'সেটা',
    ei: 'এই', oi: 'ওই', egulo: 'এগুলো', ogulo: 'ওগুলো',

    // Question words
    ki: 'কী', ke: 'কে', kake: 'কাকে', kar: 'কার', kon: 'কোন', koto: 'কতো',
    keno: 'কেনো', kno: 'কেনো', kobe: 'কবে', kothay: 'কোথায়', kothai: 'কোথায়',
    kivabe: 'কিভাবে', kibhabe: 'কিভাবে', kemon: 'কেমন', kmn: 'কেমন', kokhon: 'কখন',

    // Common Verbs & Auxiliaries
    achi: 'আছি', acho: 'আছো', aco: 'আছো', aso: 'আছো', ache: 'আছে', ase: 'আছে', achen: 'আছেন',
    nai: 'নাই', nei: 'নেই', chilo: 'ছিলো', silo: 'ছিলো', chilam: 'ছিলাম',
    hobe: 'হবে', hbe: 'হবে', hocche: 'হচ্ছে', hcche: 'হচ্ছে', hoise: 'হয়েছে', hoyeche: 'হয়েছে',
    hoy: 'হয়', hoye: 'হয়ে', holo: 'হলো',
    koro: 'করো', kro: 'করো', kori: 'করি', kore: 'করে', koren: 'করেন',
    korte: 'করতে', korbo: 'করবো', krbo: 'করবো', korche: 'করছে', korse: 'করছে',
    korechi: 'করেছি', korsi: 'করেছি', korlam: 'করলাম', korlo: 'করলো',
    jao: 'যাও', jai: 'যাই', jay: 'যায়', jabe: 'যাবে', jabo: 'যাবো',
    jacche: 'যাচ্ছে', jcche: 'যাচ্ছে', geche: 'গেছে', gese: 'গেছে', gelo: 'গেলো', giye: 'গিয়ে',
    asho: 'আসো', ashi: 'আসি', ashe: 'আসে', ashbe: 'আসবে', ashbo: 'আসবো', asbo: 'আসবো',
    aslo: 'আসলো', ashlo: 'আসলো', aslam: 'আসলাম', ashlam: 'আসলাম', esheche: 'এসেছে',
    bolo: 'বলো', boli: 'বলি', bole: 'বলে', bolbo: 'বলবো', bolche: 'বলছে', bolse: 'বলছে', bollo: 'বললো',
    dekho: 'দেখো', dekhi: 'দেখি', dekhe: 'দেখে', dekhbo: 'দেখবো', dekhechi: 'দেখেছি', dekhlam: 'দেখলাম',
    shuno: 'শুনো', suno: 'শুনো', shuni: 'শুনি', shune: 'শুনে', shunlam: 'শুনলাম',
    khao: 'খাও', khai: 'খাই', khay: 'খায়', khabo: 'খাবো', kheye: 'খেয়ে', kheyechi: 'খেয়েছি', khaisi: 'খেয়েছি',
    dao: 'দাও', dei: 'দেই', dey: 'দেয়', dibo: 'দিবো', dilo: 'দিলো', diyeche: 'দিয়েছে', dise: 'দিয়েছে', diye: 'দিয়ে',
    nao: 'নাও', nei_verb: 'নেই', nibo: 'নিবো', nilo: 'নিলো', niye: 'নিয়ে',
    paro: 'পারো', pari: 'পারি', pare: 'পারে', parbo: 'পারবো', parina: 'পারিনা', parbo_na: 'পারবো না',
    jani: 'জানি', jano: 'জানো', jane: 'জানে', janina: 'জানিনা',
    bujhi: 'বুঝি', bujho: 'বুঝো', bujhe: 'বুঝে', bujhlam: 'বুঝলাম', bujhina: 'বুঝিনা',
    chai: 'চাই', chao: 'চাও', chay: 'চায়',
    lage: 'লাগে', lagbe: 'লাগবে', lagche: 'লাগছে', lagse: 'লাগছে', laglo: 'লাগলো',
    thako: 'থাকো', thaki: 'থাকি', thake: 'থাকে', thakbo: 'থাকবো', thakbe: 'থাকবে', thakben: 'থাকবেন', thak: 'থাক',
    cholo: 'চলো', cholen: 'চলেন',

    // Adjectives, Adverbs & Conjunctions
    bhalo: 'ভালো', valo: 'ভালো', kharap: 'খারাপ', sundor: 'সুন্দর', shundor: 'সুন্দর',
    onek: 'অনেক', khub: 'খুব', ektu: 'একটু', aro: 'আরো', beshi: 'বেশি', kom: 'কম',
    shob: 'সব', sob: 'সব', kichu: 'কিছু', kisu: 'কিছু', kichui: 'কিছুই',
    ekhon: 'এখন', akhon: 'এখন', tokhon: 'তখন', age: 'আগে', pore: 'পরে',
    ajke: 'আজকে', aaj: 'আজ', aajke: 'আজকে', kalke: 'কালকে', kal: 'কাল', porshu: 'পরশু',
    shokal: 'সকাল', sokal: 'সকাল', dupur: 'দুপুর', bikal: 'বিকাল', sondhya: 'সন্ধ্যা', raat: 'রাত', din: 'দিন',
    kintu: 'কিন্তু', tobe: 'তবে', jodi: 'যদি', tahole: 'তাহলে', karon: 'কারণ',
    ar: 'আর', aar: 'আর', ebong: 'এবং', ba: 'বা', na: 'না', haa: 'হ্যাঁ', ha: 'হ্যাঁ', hmm: 'হুম',
    thik: 'ঠিক', ekdom: 'একদম', ashole: 'আসলে', sotti: 'সত্যি', shotti: 'সত্যি',
    ekta: 'একটা', ekhonkar: 'এখনকার',

    // People, Greetings & Common Nouns
    bhai: 'ভাই', vai: 'ভাই', bhaiya: 'ভাইয়া', vaia: 'ভাইয়া', apu: 'আপু',
    dada: 'দাদা', didi: 'দিদি', bondhu: 'বন্ধু', ammu: 'আম্মু', abbu: 'আব্বু',
    ma: 'মা', baba: 'বাবা', chele: 'ছেলে', meye: 'মেয়ে', manush: 'মানুষ',
    dhonnobad: 'ধন্যবাদ', shukriya: 'শুকরিয়া',
    assalamu: 'আসসালামু', alaikum: 'আলাইকুম', walaikum: 'ওয়ালাইকুম',
    allah: 'আল্লাহ', hafez: 'হাফেজ', inshallah: 'ইনশাআল্লাহ',
    mashallah: 'মাশাআল্লাহ', alhamdulillah: 'আলহামদুলিল্লাহ',
    bari: 'বাড়ি', basha: 'বাসা', ghor: 'ঘর', desh: 'দেশ',
    bangla: 'বাংলা', banglay: 'বাংলায়', bangladesh: 'বাংলাদেশ', dhaka: 'ঢাকা',
    kotha: 'কথা', kaaj: 'কাজ', kaj: 'কাজ', somoy: 'সময়', shomoy: 'সময়',
    taka: 'টাকা', poisa: 'পয়সা', dorkar: 'দরকার',
    mon: 'মন', pran: 'প্রাণ', bhalobashi: 'ভালোবাসি', valobashi: 'ভালোবাসি',
    bhalobasha: 'ভালোবাসা', valobasha: 'ভালোবাসা', prem: 'প্রেম',
    dukkho: 'দুঃখ', kosto: 'কষ্ট', khushi: 'খুশি', anondo: 'আনন্দ',
    gorom: 'গরম', thanda: 'ঠান্ডা', brishti: 'বৃষ্টি', bristi: 'বৃষ্টি',
    akash: 'আকাশ', pani: 'পানি', jol: 'জল', bhat: 'ভাত', cha: 'চা', khabar: 'খাবার',
    boi: 'বই', kagoj: 'কাগজ', kolom: 'কলম', rasta: 'রাস্তা', gari: 'গাড়ি',
    pakhi: 'পাখি', phul: 'ফুল', ful: 'ফুল', gaan: 'গান', khela: 'খেলা',
    porashona: 'পড়াশোনা', porikkha: 'পরীক্ষা', chakri: 'চাকরি', shorkar: 'সরকার', sorkar: 'সরকার',
    sonar: 'সোনার', jibon: 'জীবন', shopno: 'স্বপ্ন', asha: 'আশা'
  };

  // Unambiguous Banglish markers used for Auto-detection (excludes words like 'me', 'no', 'so', 'in', 'or', 'ma', 'he', 'she')
  const STRONG_BANGLISH_MARKERS = new Set([
    'ami', 'tumi', 'apni', 'tui', 'amra', 'tomra', 'apnara', 'tara', 'amar', 'amr',
    'tomar', 'tmr', 'tmi', 'apnar', 'amader', 'tomader', 'tader', 'amake', 'tomake',
    'eta', 'ota', 'sheta', 'egulo', 'ogulo', 'keno', 'kno', 'kobe', 'kothay', 'kothai',
    'kivabe', 'kibhabe', 'kemon', 'kmn', 'kokhon', 'kake', 'koto',
    'achi', 'acho', 'aco', 'aso', 'ache', 'ase', 'achen', 'nai', 'chilo', 'silo',
    'hobe', 'hbe', 'hocche', 'hcche', 'hoise', 'hoyeche', 'holo',
    'koro', 'kro', 'kori', 'kore', 'koren', 'korte', 'korbo', 'krbo', 'korche', 'korse',
    'korechi', 'korsi', 'korlam', 'korlo', 'jao', 'jabo', 'jacche', 'jcche', 'geche', 'gese',
    'asho', 'ashbo', 'asbo', 'aslam', 'ashlam', 'esheche', 'bolo', 'bolbo', 'bolche', 'bolse',
    'dekho', 'dekhbo', 'dekhechi', 'dekhlam', 'shuno', 'suno', 'shunlam', 'khao', 'khabo',
    'kheye', 'kheyechi', 'khaisi', 'dibo', 'diyeche', 'dise', 'nibo', 'parbo', 'parina',
    'janina', 'bujhlam', 'bujhina', 'lagbe', 'lagche', 'lagse', 'thako', 'thakbo', 'thakbe',
    'thakben', 'cholo', 'cholen', 'bhalo', 'valo', 'kharap', 'sundor', 'shundor', 'onek',
    'khub', 'ektu', 'beshi', 'shob', 'kichu', 'kisu', 'ekhon', 'akhon', 'tokhon', 'ajke',
    'aajke', 'kalke', 'porshu', 'shokal', 'bikal', 'sondhya', 'kintu', 'tobe', 'jodi',
    'tahole', 'karon', 'ebong', 'sotti', 'shotti', 'ekta', 'bhai', 'vai', 'bhaiya', 'vaia',
    'apu', 'bondhu', 'ammu', 'abbu', 'dhonnobad', 'shukriya', 'assalamu', 'alaikum',
    'walaikum', 'inshallah', 'mashallah', 'alhamdulillah', 'basha', 'bangla', 'banglay',
    'bangladesh', 'kotha', 'somoy', 'shomoy', 'taka', 'poisa', 'dorkar', 'bhalobashi',
    'valobashi', 'bhalobasha', 'valobasha', 'dukkho', 'kosto', 'khushi', 'anondo',
    'gorom', 'thanda', 'brishti', 'bristi', 'khabar', 'porashona', 'porikkha', 'chakri',
    'shorkar', 'sorkar', 'manush', 'chele', 'meye', 'jibon', 'shopno'
  ]);

  // Common English words that appear inside Banglish sentences — keep as-is for natural TTS
  const KEEP_ENGLISH_WORDS = new Set([
    'google', 'chrome', 'facebook', 'fb', 'youtube', 'yt', 'instagram', 'insta',
    'whatsapp', 'messenger', 'twitter', 'tiktok', 'reddit', 'linkedin', 'github',
    'internet', 'wifi', 'mobile', 'phone', 'laptop', 'computer', 'pc', 'app', 'apps',
    'video', 'audio', 'photo', 'post', 'comment', 'like', 'share', 'follow', 'subscribe',
    'page', 'group', 'link', 'email', 'online', 'offline', 'download', 'upload',
    'update', 'server', 'office', 'school', 'college', 'university', 'hospital',
    'doctor', 'police', 'ticket', 'bus', 'train', 'car', 'bike', 'time', 'problem',
    'sorry', 'please', 'pls', 'plz', 'thank', 'thanks', 'ok', 'okay', 'yes', 'good',
    'nice', 'super', 'best', 'love', 'friend', 'friends', 'happy', 'birthday', 'party',
    'game', 'games', 'cricket', 'football', 'movie', 'music', 'song', 'status', 'story'
  ]);

  // Phonetic fallback tables (longest-match first)
  const VOWELS_INDEPENDENT = [
    ['aa', 'আ'], ['ee', 'ঈ'], ['ii', 'ঈ'], ['oo', 'ঊ'], ['uu', 'ঊ'],
    ['oi', 'ঐ'], ['ou', 'ঔ'], ['ri', 'ঋ'],
    ['a', 'আ'], ['i', 'ই'], ['u', 'উ'], ['e', 'এ'], ['o', 'ও']
  ];

  const VOWEL_SIGNS = [
    ['aa', 'া'], ['ee', 'ী'], ['ii', 'ী'], ['oo', 'ূ'], ['uu', 'ূ'],
    ['oi', 'ৈ'], ['ou', 'ৌ'], ['ri', 'ৃ'],
    ['a', 'া'], ['i', 'ি'], ['u', 'ু'], ['e', 'ে'], ['o', 'ো']
  ];

  const CONSONANTS = [
    ['chh', 'ছ'], ['ngk', 'ঙ্ক'], ['ngg', 'ঙ্গ'], ['ksh', 'ক্স'],
    ['kh', 'খ'], ['gh', 'ঘ'], ['ng', 'ং'], ['ch', 'চ'], ['jh', 'ঝ'],
    ['th', 'থ'], ['dh', 'ধ'], ['ph', 'ফ'], ['bh', 'ভ'], ['sh', 'শ'],
    ['rh', 'ঢ়'],
    ['k', 'ক'], ['g', 'গ'], ['c', 'ক'], ['j', 'জ'], ['z', 'জ'],
    ['t', 'ত'], ['d', 'দ'], ['n', 'ন'], ['p', 'প'], ['f', 'ফ'],
    ['b', 'ব'], ['v', 'ভ'], ['m', 'ম'], ['y', 'য়'], ['r', 'র'],
    ['l', 'ল'], ['s', 'স'], ['h', 'হ'], ['w', 'ও'], ['x', 'ক্স'], ['q', 'ক']
  ];

  const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

  function matchPrefix(str, pos, table) {
    for (const [latin, bn] of table) {
      if (str.startsWith(latin, pos)) {
        return [latin.length, bn];
      }
    }
    return null;
  }

  /**
   * Convert a single lowercase Latin word into Bengali phonetically.
   * @param {string} word
   * @returns {string}
   */
  function transliterateWord(word) {
    if (!word) return '';
    const lower = word.toLowerCase();

    if (BANGLISH_DICT[lower]) return BANGLISH_DICT[lower];
    if (KEEP_ENGLISH_WORDS.has(lower)) return word;

    let out = '';
    let i = 0;
    let afterConsonant = false;

    while (i < lower.length) {
      const ch = lower[i];

      if (ch >= '0' && ch <= '9') {
        out += BANGLA_DIGITS[ch.charCodeAt(0) - 48];
        afterConsonant = false;
        i++;
        continue;
      }

      const cMatch = matchPrefix(lower, i, CONSONANTS);
      if (cMatch) {
        out += cMatch[1];
        afterConsonant = true;
        i += cMatch[0];
        continue;
      }

      const vTable = afterConsonant ? VOWEL_SIGNS : VOWELS_INDEPENDENT;
      const vMatch = matchPrefix(lower, i, vTable);
      if (vMatch) {
        out += vMatch[1];
        afterConsonant = false;
        i += vMatch[0];
        continue;
      }

      // Unknown character: pass through
      out += ch;
      afterConsonant = false;
      i++;
    }

    return out;
  }

  /**
   * Detect whether a Latin-script text is likely Banglish.
   * Requires at least 2 strong Banglish marker words (or 1 marker in a <= 2 word phrase).
   * @param {string} text
   * @returns {boolean}
   */
  function isLikelyBanglish(text) {
    if (!text) return false;
    const words = text.toLowerCase().match(/[a-z]+/g);
    if (!words || words.length === 0) return false;

    let markerCount = 0;
    for (const w of words) {
      if (STRONG_BANGLISH_MARKERS.has(w)) {
        markerCount++;
      }
    }

    if (words.length <= 2) return markerCount >= 1;
    return markerCount >= 2 || (markerCount / words.length) >= 0.35;
  }

  /**
   * Convert a full Banglish sentence/paragraph to Bengali script,
   * preserving punctuation, spacing, and already-Bengali characters.
   * @param {string} text
   * @returns {string}
   */
  function transliterateBanglish(text) {
    if (!text) return '';
    return String(text).replace(/[A-Za-z]+/g, (word) => transliterateWord(word));
  }

  const api = {
    isLikelyBanglish,
    transliterateBanglish,
    transliterateWord
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.SpeakItBanglish = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);

