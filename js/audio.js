export function createAudio() {
  let context;
  let master;
  let effects;
  let humGain;
  let motorGain;
  let motor;
  let hall;
  let hallActive = false;
  const hallView = { openness: 0, yaw: 0, light: 1 };
  let mix = { volume: 0.45, muted: false };

  function setMix(settings) {
    mix = settings;
    if (master) master.gain.setTargetAtTime(mix.muted ? 0 : mix.volume * 0.56, context.currentTime, 0.045);
  }

  function oscillator(type, frequency, output) {
    const source = context.createOscillator();
    source.type = type;
    source.frequency.value = frequency;
    source.connect(output);
    return source;
  }

  function corridorAmbience() {
    const mixer = context.createGain();
    mixer.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    filter.Q.value = 0.52;
    mixer.connect(filter);
    const panner = context.createPanner?.();
    if (panner) {
      panner.rolloffFactor = 0;
      if (panner.positionZ) panner.positionZ.value = -1.65;
      else panner.setPosition?.(0, 0, -1.65);
      filter.connect(panner);
      panner.connect(master);
    } else filter.connect(master);

    const samples = context.createBuffer(1, Math.round(context.sampleRate * 2.2), context.sampleRate);
    const noise = samples.getChannelData(0);
    let random = 52731;
    let low = 0;
    const taperSamples = context.sampleRate * 0.012;
    for (let index = 0; index < noise.length; index += 1) {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      low = low * 0.86 + (random / 2147483648 - 1) * 0.14;
      const taper = Math.min(1, index / taperSamples, (noise.length - 1 - index) / taperSamples);
      noise[index] = low * 1.48 * taper;
    }
    const air = context.createBufferSource();
    air.buffer = samples;
    air.loop = true;
    air.connect(mixer);
    air.start();

    const vibration = context.createGain();
    vibration.gain.value = 0;
    vibration.connect(mixer);
    oscillator('triangle', 119.6, vibration).start();
    const last = { openness: -1, yaw: null, light: -1, active: null };
    return (openness, yaw, light, active) => {
      if (last.openness === openness && last.yaw === yaw && last.light === light && last.active === active) return;
      Object.assign(last, { openness, yaw, light, active });
      const now = context.currentTime;
      const amount = openness * openness;
      mixer.gain.setTargetAtTime(active ? 0.008 + 0.103 * amount : 0, now, 0.085);
      filter.frequency.setTargetAtTime(220 + 2180 * amount, now, 0.075);
      vibration.gain.setTargetAtTime(0.18 * light, now, 0.11);
      const x = 1.65 * Math.sin(yaw);
      if (panner?.positionX) panner.positionX.setTargetAtTime(x, now, 0.072);
      else panner?.setPosition?.(x, 0, -1.65);
    };
  }

  function updateHall() {
    hall?.(hallView.openness, hallView.yaw, hallView.light, hallActive);
  }

  function start() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        context = new Audio();
      } catch {
        return;
      }
      master = context.createGain();
      master.gain.value = mix.muted ? 0 : mix.volume * 0.56;
      master.connect(context.destination);
      effects = context.createGain();
      effects.gain.value = 0;
      effects.connect(master);
      humGain = context.createGain();
      humGain.gain.value = 0;
      humGain.connect(master);
      motorGain = context.createGain();
      motorGain.gain.value = 0;
      motorGain.connect(master);

      oscillator('sine', 59.6, humGain).start();
      const harmonics = context.createGain();
      harmonics.gain.value = 0.13;
      harmonics.connect(humGain);
      oscillator('triangle', 118.8, harmonics).start();
      motor = oscillator('triangle', 42, motorGain);
      motor.start();
      hall = corridorAmbience();
      updateHall();
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(frequency, target, seconds, volume, waveform = 'sine', delay = 0, pan = null) {
    if (!context || context.state === 'closed') return;
    const now = context.currentTime + delay;
    const envelope = context.createGain();
    envelope.gain.value = 0.0001;
    const stereo = pan === null ? null : context.createStereoPanner?.();
    if (stereo) {
      stereo.pan.value = pan;
      stereo.connect(effects);
    }
    envelope.connect(stereo ?? effects);
    const source = oscillator(waveform, frequency, envelope);
    source.frequency.setValueAtTime(frequency, now);
    source.frequency.exponentialRampToValueAtTime(target, now + seconds);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.055, seconds / 4));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.start(now);
    source.stop(now + seconds + 0.025);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
      stereo?.disconnect();
    };
  }

  return {
    start,
    setMix,
    listen(openness, yaw, light) {
      hallView.openness = openness;
      hallView.yaw = yaw;
      hallView.light = Math.min(1, Math.max(0, light));
      updateHall();
    },
    atmosphere(active, traveling, direction, cleared) {
      hallActive = active;
      updateHall();
      if (!context) return;
      const now = context.currentTime;
      humGain.gain.setTargetAtTime(active ? 0.094 : 0, now, 0.085);
      motorGain.gain.setTargetAtTime(traveling ? 0.135 : 0, now, 0.105);
      effects.gain.setTargetAtTime(active || cleared ? 1 : 0, now, 0.038);
      if (traveling) motor.frequency.setTargetAtTime(direction === 'up' ? 54 : 38, now, 0.17);
    },
    press() { tone(268, 214, 0.11, 0.10, 'triangle'); },
    door(opening) { tone(opening ? 76 : 98, opening ? 116 : 66, 0.56, 0.105, 'triangle'); },
    arrival() { tone(680, 668, 0.31, 0.095, 'sine'); },
    footstep(pan) {
      if (mix.muted || mix.volume === 0) return;
      tone(101, 57, 0.17, 0.104, 'triangle', 0, pan);
      tone(337, 137, 0.081, 0.037, 'triangle', 0, pan);
    },
    phoneRing(pan) {
      if (mix.muted || mix.volume === 0) return;
      tone(452, 441, 0.22, 0.070, 'triangle', 0, pan);
      tone(690, 660, 0.18, 0.032, 'sine', 0.013, pan);
    },
    doorStrain(pan) {
      if (mix.muted || mix.volume === 0) return;
      tone(173, 141, 0.42, 0.059, 'triangle', 0, pan);
      tone(421, 289, 0.29, 0.026, 'triangle', 0.032, pan);
      tone(644, 517, 0.13, 0.014, 'sine', 0.086, pan);
    },
    gearClack(pan) {
      if (mix.muted || mix.volume === 0) return;
      tone(163, 97, 0.14, 0.056, 'triangle', 0, pan);
      tone(728, 294, 0.12, 0.036, 'triangle', 0.041, pan);
    },
    fault() {
      tone(111, 62, 0.72, 0.14, 'triangle');
      tone(54, 48, 0.62, 0.054, 'sine');
    },
    escape() {
      tone(392, 392, 0.88, 0.10);
      tone(523, 523, 1.1, 0.063, 'sine', 0.21);
      tone(659, 659, 1.25, 0.039, 'sine', 0.38);
    },
  };
}
