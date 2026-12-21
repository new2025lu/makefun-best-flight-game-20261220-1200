// Procedural sound, no audio files: twin-engine hum that follows the
// throttle, wind that follows airspeed, and little chimes and splashes
// for objectives. Starts on the first key or click; M mutes.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    // Engine: two detuned saws through a low-pass, the twin-prop drone.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    filter.connect(engineGain);
    engineGain.connect(master);
    engineOsc = [];
    for (const detune of [-7, 6]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 74;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start();
      engineOsc.push(osc);
    }
    // Wind: looped filtered noise.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 640;
    band.Q.value = 0.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    noise.connect(band);
    band.connect(windGain);
    windGain.connect(master);
    noise.start();
    return true;
  }

  function tone(freq, at, dur, type = 'sine', gain = 0.16) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime + at);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted && engineGain) {
        engineGain.gain.value = 0;
        windGain.gain.value = 0;
      }
      return muted;
    },
    update(plane, flying) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      const rpm = flying ? 52 + plane.throttle * 88 : 0;
      for (const osc of engineOsc) osc.frequency.setTargetAtTime(rpm, t, 0.12);
      engineGain.gain.setTargetAtTime(flying ? 0.028 + plane.throttle * 0.05 : 0, t, 0.15);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.11, plane.speed / 900) : 0, t, 0.2);
    },
    chime() {
      tone(880, 0, 0.28);
      tone(1318, 0.09, 0.36);
    },
    shutter() {
      tone(1900, 0, 0.06, 'square', 0.08);
      tone(1200, 0.07, 0.08, 'square', 0.07);
      this.chime();
    },
    splash() {
      tone(320, 0, 0.3, 'triangle', 0.14);
      tone(210, 0.08, 0.4, 'triangle', 0.1);
    },
    thud() {
      tone(82, 0, 0.42, 'sine', 0.3);
      tone(58, 0.05, 0.5, 'sine', 0.26);
    },
    fanfare() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.5, 'triangle', 0.18));
    },
  };
}
