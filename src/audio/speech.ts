let audioCtx: AudioContext | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export type ChimeKind =
  | 'select'
  | 'correct'
  | 'wrong'
  | 'shoot'
  | 'explode'
  | 'bounce'
  | 'pickup'
  | 'place'
  | 'victory';

export function playChime(kind: ChimeKind): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (
    freq: number,
    startOffset: number,
    dur: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.12,
    endFreq?: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + startOffset + dur);
    }
    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + dur + 0.02);
  };

  switch (kind) {
    case 'select':
      playTone(523.25, 0, 0.09, 'triangle', 0.09);
      break;
    case 'correct':
      playTone(523.25, 0, 0.12, 'triangle', 0.12);
      playTone(659.25, 0.08, 0.12, 'triangle', 0.12);
      playTone(783.99, 0.16, 0.22, 'triangle', 0.14);
      break;
    case 'wrong':
      playTone(220, 0, 0.15, 'sawtooth', 0.08);
      playTone(185, 0.11, 0.2, 'sawtooth', 0.08);
      break;
    case 'shoot':
      playTone(190, 0, 0.11, 'triangle', 0.14, 420);
      playTone(320, 0.02, 0.08, 'sine', 0.08, 160);
      break;
    case 'explode':
      playTone(180, 0, 0.18, 'sawtooth', 0.14, 55);
      playTone(587.33, 0.02, 0.12, 'triangle', 0.12);
      playTone(880, 0.07, 0.18, 'triangle', 0.12);
      break;
    case 'bounce':
      playTone(260, 0, 0.14, 'sine', 0.13, 140);
      playTone(210, 0.08, 0.1, 'triangle', 0.08, 300);
      break;
    case 'pickup':
      playTone(440, 0, 0.08, 'sine', 0.1, 660);
      break;
    case 'place':
      playTone(523.25, 0, 0.09, 'triangle', 0.11);
      playTone(783.99, 0.06, 0.14, 'triangle', 0.12);
      break;
    case 'victory':
      playTone(523.25, 0, 0.14, 'triangle', 0.14);
      playTone(659.25, 0.1, 0.14, 'triangle', 0.14);
      playTone(783.99, 0.2, 0.14, 'triangle', 0.14);
      playTone(1046.5, 0.3, 0.38, 'triangle', 0.16);
      break;
  }
}

export function speakSpanish(rawText: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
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
