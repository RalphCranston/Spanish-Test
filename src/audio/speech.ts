let audioCtx: AudioContext | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playChime(kind: 'select' | 'correct' | 'wrong' | 'flip'): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq: number, startOffset: number, dur: number, type: OscillatorType = 'sine', gainPeak = 0.12) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + dur + 0.02);
  };

  if (kind === 'select') {
    playTone(523.25, 0, 0.09, 'triangle', 0.09);
  } else if (kind === 'flip') {
    playTone(392, 0, 0.07, 'sine', 0.08);
    playTone(587.33, 0.04, 0.09, 'sine', 0.08);
  } else if (kind === 'correct') {
    playTone(523.25, 0, 0.12, 'triangle', 0.12);
    playTone(659.25, 0.08, 0.12, 'triangle', 0.12);
    playTone(783.99, 0.16, 0.22, 'triangle', 0.14);
  } else {
    playTone(220, 0, 0.15, 'sawtooth', 0.08);
    playTone(185, 0.11, 0.2, 'sawtooth', 0.08);
  }
}

export function speakSpanish(rawText: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    // Clean punctuation/slashes so TTS reads naturally
    const text = rawText
      .replace(/\(.*\)/g, '')
      .replace(/\//g, ', ')
      .replace(/→/g, ', ')
      .trim();
    if (!text) return;

    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const esVoice =
      voices.find((v) => v.lang === 'es-MX') ??
      voices.find((v) => v.lang === 'es-US') ??
      voices.find((v) => v.lang.startsWith('es'));
    if (esVoice) utter.voice = esVoice;
    utter.lang = esVoice?.lang ?? 'es-MX';
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis failures on restricted browsers
  }
}
