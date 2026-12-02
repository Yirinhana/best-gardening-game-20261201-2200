// Tiny synthesised sounds, made with the Web Audio API at play time: no audio
// files, no network. A soft blip for planting, a noise swoosh for water, a
// little arpeggio for harvest, a coin clink and a dull buzz for "can't do that".

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      context = Ctor ? new Ctor() : null;
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, at, dur, type, gainValue) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + at);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  function swoosh() {
    const ctx = ensure();
    if (!ctx || muted) return;
    const length = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.35);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  }

  return {
    unlock() { ensure(); },
    toggleMuted() { muted = !muted; return muted; },
    get muted() { return muted; },
    plant() { tone(392, 0, 0.12, 'sine', 0.16); tone(523, 0.07, 0.14, 'sine', 0.12); },
    water() { swoosh(); },
    harvest() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.16, 'triangle', 0.14)); },
    buy() { tone(880, 0, 0.08, 'square', 0.07); tone(1175, 0.06, 0.1, 'square', 0.06); },
    denied() { tone(140, 0, 0.16, 'sawtooth', 0.08); },
    shoo() { tone(660, 0, 0.07, 'sine', 0.12); tone(880, 0.06, 0.09, 'sine', 0.1); },
    day() { [330, 415, 494].forEach((f, i) => tone(f, i * 0.09, 0.18, 'sine', 0.1)); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.1, 0.25, 'triangle', 0.14)); },
  };
}
