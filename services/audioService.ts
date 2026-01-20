// Simple Web Audio API Synthesizer to avoid external assets
const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
let audioCtx: AudioContext | null = null;

const initAudio = () => {
  if (!audioCtx) {
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
};

const playTone = (freq: number, type: OscillatorType, duration: number, startTime = 0) => {
  const ctx = initAudio();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.value = freq;
  
  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime + startTime;
  osc.start(now);
  
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  
  osc.stop(now + duration);
};

export const playClickSound = () => {
  playTone(600, 'sine', 0.1);
};

export const playWinSound = () => {
  playTone(440, 'triangle', 0.1, 0);       // A4
  playTone(554.37, 'triangle', 0.1, 0.1);  // C#5
  playTone(659.25, 'triangle', 0.1, 0.2);  // E5
  playTone(880, 'square', 0.4, 0.3);       // A5
};

export const playDrawSound = () => {
  playTone(300, 'sawtooth', 0.2, 0);
  playTone(250, 'sawtooth', 0.4, 0.2);
};

export const playNotificationSound = () => {
  playTone(800, 'sine', 0.1, 0);
  playTone(1200, 'sine', 0.1, 0.1);
};

export const playConnectSound = () => {
    playTone(400, 'sine', 0.1, 0);
    playTone(800, 'sine', 0.2, 0.15);
};