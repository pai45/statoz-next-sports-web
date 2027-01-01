/** The sounds of the coin show, made on the spot: coins that burst out, four landings, a crowd. */
export type CoinSound = { wake: () => void; mute: (muted: boolean) => void; close: () => void; burst: () => void; hit: (which: number) => void; boom: () => void; away: () => void };

const loudness = 1.2;
const scale = [1046, 1318, 1568, 2093, 2637];

/** What the sounds of a show are made of: a note that may slide, a struck piece of metal, and air. Times are seconds from now. */
export type Voice = {
  tone: (pitch: number, gain: number, down: number, at?: number, to?: number) => void;
  ring: (pitch: number, gain: number, down: number, at?: number) => void;
  wind: (from: number, to: number, gain: number, up: number, down: number, at?: number) => void;
} & Pick<CoinSound, "wake" | "mute" | "close">;

/** Make it before the tap that starts the show, and wake it in that tap: making it takes a third of a second, and a phone only lets a tap turn sound on. */
export function createVoice(): Voice | null {
  if (typeof AudioContext === "undefined") return null;
  const audio = new AudioContext(), out = audio.createGain(), limit = audio.createDynamicsCompressor();
  out.gain.value = loudness;
  out.connect(limit);
  limit.connect(audio.destination);
  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const envelope = (gain: number, at: number, up: number, down: number) => {
    const node = audio.createGain(), start = audio.currentTime + at, end = start + up + down;
    node.gain.setValueAtTime(0.0001, start);
    node.gain.exponentialRampToValueAtTime(gain, start + up);
    node.gain.exponentialRampToValueAtTime(0.0001, end);
    node.connect(out);
    return { node, start, end };
  };
  const tone = (pitch: number, gain: number, down: number, at = 0, to = pitch) => {
    const voice = audio.createOscillator(), { node, start, end } = envelope(gain, at, 0.004, down);
    voice.frequency.setValueAtTime(pitch, start);
    voice.frequency.exponentialRampToValueAtTime(to, start + down * 0.6);
    voice.connect(node);
    voice.start(start);
    voice.stop(end);
  };
  const ring = (pitch: number, gain: number, down: number, at = 0) => [1, 2.76, 5.4].forEach((k, i) => tone(Math.min(pitch * k, 17000), gain / (1 + i * 1.7), down / (1 + i * 0.8), at));
  const wind = (from: number, to: number, gain: number, up: number, down: number, at = 0) => {
    const voice = audio.createBufferSource(), band = audio.createBiquadFilter(), { node, start, end } = envelope(gain, at, up, down);
    voice.buffer = noise;
    voice.loop = true;
    band.type = "bandpass";
    band.Q.value = 0.8;
    band.frequency.setValueAtTime(from, start);
    band.frequency.exponentialRampToValueAtTime(to, end);
    voice.connect(band);
    band.connect(node);
    voice.start(start);
    voice.stop(end);
  };

  return { tone, ring, wind, wake: () => void audio.resume(), mute: (muted) => { out.gain.value = muted ? 0 : loudness; }, close: () => void audio.close() };
}

export function createCoinSound(): CoinSound | null {
  const voice = createVoice();
  if (!voice) return null;
  const { tone, ring, wind, wake, mute, close } = voice;
  return {
    wake, mute, close,
    burst: () => {
      ring(1980, 0.2, 1);
      wind(2600, 420, 0.24, 0.08, 0.6);
      for (let i = 0; i < 4; i++) ring(2600 + i * 320, 0.05, 0.3, i * 0.035);
    },
    hit: (which) => { tone(170, 0.6, 0.2, 0, 48); ring(scale[which], 0.2, 0.7); },
    boom: () => {
      tone(120, 0.95, 0.9, 0, 32);
      wind(620, 900, 0.5, 0.22, 2.6);
      wind(1500, 1200, 0.18, 0.3, 2);
      for (let i = 0; i < 26; i++) ring(2400 + Math.random() * 2600, 0.035, 0.22, 0.15 + Math.random() * 1.7);
    },
    away: () => scale.forEach((pitch, i) => ring(pitch, 0.12, 0.5, 0.08 + i * 0.09)),
  };
}
