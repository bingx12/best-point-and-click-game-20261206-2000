// Synthesized sound only: every effect is an oscillator or a filtered noise buffer
// built at run time, so the game ships no audio files and makes no network request.
// The AudioContext is created on the first user gesture; until then every call is
// a silent no-op. M toggles mute.

export function createAudio() {
  let context = null;
  let master = null;
  let wind = null;
  let muted = false;

  function ensure() {
    if (context) return true;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      startWind();
    } catch {
      return false;
    }
    return true;
  }

  /** A slow swell of filtered noise: wind over the cliff, always underneath. */
  function startWind() {
    const length = context.sampleRate * 4;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.96 + white * 0.04;
      data[i] = last * 2.2;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = context.createGain();
    gain.gain.value = 0.05;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
    wind = { gain };
    // The swell: the wind breathes in and out over nine seconds.
    const lfo = context.createOscillator();
    lfo.frequency.value = 1 / 9;
    const lfoGain = context.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
  }

  function tone(frequency, seconds, type, volume, when = 0, slideTo = null) {
    if (!ensure()) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  function noise(seconds, filterFrequency, volume, when = 0) {
    if (!ensure()) return;
    const start = context.currentTime + when;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFrequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    /** Call from any user gesture so the browser lets sound start. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'triangle', 0.18);
    },
    pickup() {
      tone(523.25, 0.12, 'sine', 0.22);
      tone(783.99, 0.18, 'sine', 0.2, 0.09);
    },
    unlockDoor() {
      noise(0.25, 900, 0.12);
      tone(196, 0.3, 'square', 0.07, 0.05, 130);
      tone(392, 0.22, 'sine', 0.16, 0.22);
    },
    creak() {
      tone(140, 0.7, 'sawtooth', 0.05, 0, 90);
      noise(0.5, 400, 0.05);
    },
    purr() {
      tone(55, 0.9, 'sine', 0.22, 0, 48);
      tone(82.5, 0.9, 'sine', 0.12, 0.05, 72);
    },
    pour() {
      noise(0.6, 1400, 0.1);
      tone(300, 0.5, 'sine', 0.05, 0.1, 180);
    },
    light() {
      tone(261.63, 0.25, 'sine', 0.2);
      tone(329.63, 0.25, 'sine', 0.2, 0.12);
      tone(392, 0.4, 'sine', 0.22, 0.24);
      tone(523.25, 0.6, 'sine', 0.22, 0.36);
      noise(0.8, 2400, 0.05, 0.1);
    },
    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        tone(frequency, 0.5, 'triangle', 0.2, index * 0.16);
        tone(frequency / 2, 0.5, 'sine', 0.12, index * 0.16);
      });
    },
    error() {
      tone(220, 0.15, 'square', 0.08);
      tone(185, 0.2, 'square', 0.08, 0.12);
    },
  };
}
