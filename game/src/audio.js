// Harbor Derby — tiny synthesised sound effects (WebAudio, no audio files).
// Everything is an oscillator burst, so the game ships no sound assets and
// makes no network request. Sound starts only after a user gesture.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  }

  function noise(dur, vol, low) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    kick() {
      tone(150, 0.09, 'triangle', 0.25, 70);
      noise(0.05, 0.12, 900);
    },
    bounce() {
      tone(220, 0.05, 'sine', 0.12, 160);
    },
    whistle(long) {
      tone(2350, long ? 0.7 : 0.28, 'square', 0.07);
      if (long) {
        setTimeout(() => tone(2350, 0.5, 'square', 0.07), 120);
      }
    },
    goal() {
      tone(523, 0.16, 'triangle', 0.22);
      setTimeout(() => tone(659, 0.16, 'triangle', 0.22), 140);
      setTimeout(() => tone(784, 0.3, 'triangle', 0.24), 280);
      noise(0.9, 0.1, 2400);
    },
    click() {
      tone(660, 0.05, 'sine', 0.12);
    },
  };
}
