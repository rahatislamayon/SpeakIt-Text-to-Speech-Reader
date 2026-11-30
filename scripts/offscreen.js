/**
 * SpeakIt — Offscreen Document Script
 * Used specifically to play TTS audio when the extension is triggered 
 * on pages where content scripts cannot run (e.g., PDF Viewer).
 */

let currentUtterance = null;
let banglaAudio = null;
let banglaChunks = [];
let banglaAudioElements = [];
let banglaChunkIdx = 0;
let isBanglaMode = false;
let isPlaying = false;
let currentSessionId = 0;

const BANGLA_TTS_CHUNK_SIZE = 200;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'offscreen-speak') {
    stopSpeaking(); // stop previous
    const { text, settings } = message;
    const useAuto = !settings.voice || settings.voice === 'auto';
    const isBanglishVoice = settings.voice === 'bangla-banglish';

    if (isBanglishVoice) {
      // Explicit Banglish mode: transliterate and speak as Bangla
      const converted = SpeakItBanglish.transliterateBanglish(text);
      speakBangla(converted, settings);
    } else if (isBanglaVoice(settings.voice) || (useAuto && SpeakItText.hasBangla(text))) {
      speakBangla(text, settings);
    } else if (useAuto && SpeakItBanglish.isLikelyBanglish(text)) {
      // Auto mode detected Banglish
      const converted = SpeakItBanglish.transliterateBanglish(text);
      speakBangla(converted, settings);
    } else {
      speakSystem(SpeakItText.normalizeForSpeech(text, 'en'), settings);
    }
    sendResponse({ success: true });
    return true;
  }
  
  if (message.action === 'offscreen-stop') {
    stopSpeaking();
    sendResponse({ success: true });
    return true;
  }
});

function isBanglaVoice(voiceName) {
  return voiceName && voiceName.startsWith('bangla-');
}

function stopSpeaking() {
  currentSessionId++;
  if (isBanglaMode && banglaAudio) {
    banglaAudio.pause();
    banglaAudio.src = '';
    banglaAudio = null;
  }
  speechSynthesis.cancel();
  isPlaying = false;
  isBanglaMode = false;
  currentUtterance = null;
  banglaAudioElements = [];
}

function speakSystem(text, settings) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = settings.rate || 1.0;
  utterance.pitch = settings.pitch || 1.0;
  utterance.volume = settings.volume || 1.0;

  const voices = speechSynthesis.getVoices();
  if (settings.voice) {
    const match = voices.find(v => v.name === settings.voice);
    if (match) utterance.voice = match;
  }

  utterance.onstart = () => { isPlaying = true; isBanglaMode = false; };
  utterance.onend = () => { isPlaying = false; };
  utterance.onerror = () => { isPlaying = false; };

  currentUtterance = utterance;
  speechSynthesis.speak(utterance);
}

// ─── Bangla Pre-fetch Logic (uses SpeakItText) ───

function speakBangla(text, settings) {
  isBanglaMode = true;
  const normalized = SpeakItText.normalizeForSpeech(text, 'bn');
  banglaChunks = SpeakItText.chunkText(normalized, BANGLA_TTS_CHUNK_SIZE);
  banglaAudioElements = new Array(banglaChunks.length).fill(null);
  banglaChunkIdx = 0;
  currentSessionId++;

  prefetchChunk(0, currentSessionId, settings, () => {
    playNextBanglaChunk();
  });
}

function prefetchChunk(index, sessionId, settings, onFirstReady) {
  if (index >= banglaChunks.length || !isBanglaMode || sessionId !== currentSessionId) return;

  const voiceForBangla = isBanglaVoice(settings.voice) ? settings.voice : 'bangla-female';

  chrome.runtime.sendMessage(
    {
      action: 'bangla-tts',
      text: banglaChunks[index],
      speed: settings.rate || 1.0,
      pitch: settings.pitch || 1.0,
      voice: voiceForBangla,
      lang: 'bn'
    },
    (response) => {
      if (!isBanglaMode || sessionId !== currentSessionId) return;

      if (!response || response.error) {
        console.error('[SpeakIt] Offscreen TTS error:', response?.error);
        if (index === 0) stopSpeaking();
        return;
      }

      const audioEl = new Audio(response.audio);
      audioEl.volume = settings.volume ?? 1.0;
      audioEl.preservesPitch = true;
      if (!response.nativeRateApplied) {
        audioEl.playbackRate = Math.min(4.0, Math.max(0.25, settings.rate || 1.0));
      }

      audioEl.onplay = () => { isPlaying = true; };
      audioEl.onended = () => {
        banglaChunkIdx++;
        playNextBanglaChunk();
      };
      audioEl.onerror = () => {
        console.error('[SpeakIt] Chunk audio error');
        if (index === 0) stopSpeaking();
      };

      banglaAudioElements[index] = audioEl;

      if (index === 0 && onFirstReady) onFirstReady();

      prefetchChunk(index + 1, sessionId, settings);
    }
  );
}

function playNextBanglaChunk() {
  if (banglaChunkIdx >= banglaChunks.length) {
    stopSpeaking();
    return;
  }

  const audioEl = banglaAudioElements[banglaChunkIdx];
  if (!audioEl) {
    setTimeout(playNextBanglaChunk, 200);
    return;
  }

  banglaAudio = audioEl;
  banglaAudio.play().catch(e => {
    console.error('[SpeakIt] Offscreen play error:', e);
    stopSpeaking();
  });
}
