/* 綿頭農場 — 音效與音樂盒（全部用 Web Audio 合成，沒有音檔） */
'use strict';

const Sound = (() => {
  let ctx = null, master = null, enabled = true;
  let musicType = null, musicTimer = null, step = 0, nextT = 0;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, t0, dur, type, vol, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }

  function noise(t0, dur, vol) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; g.gain.value = vol;
    src.connect(g); g.connect(master);
    src.start(t0);
  }

  const play = fn => () => { const c = ensure(); if (c) fn(c.currentTime); };

  const sfx = {
    pop: play(t => { tone(520, t, 0.13, 'sine', 0.3, 180); tone(900, t + 0.03, 0.08, 'triangle', 0.12, 1400); }),
    pet: play(t => { tone(660, t, 0.1, 'sine', 0.16, 880); }),
    tickle: play(t => { tone(1100, t, 0.05, 'triangle', 0.1); tone(1320, t + 0.06, 0.05, 'triangle', 0.1); tone(1180, t + 0.12, 0.06, 'triangle', 0.1); }),
    poof: play(t => { noise(t, 0.16, 0.12); tone(300, t, 0.16, 'sine', 0.12, 620); }),
    coin: play(t => { tone(988, t, 0.07, 'square', 0.07); tone(1319, t + 0.07, 0.16, 'square', 0.07); }),
    click: play(t => { tone(700, t, 0.04, 'triangle', 0.1); }),
    error: play(t => { tone(200, t, 0.14, 'sawtooth', 0.07, 140); }),
    fanfare: play(t => { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.26, 'triangle', 0.16)); tone(1568, t + 0.36, 0.4, 'sine', 0.1); }),
  };

  /* 音樂盒的兩首曲子都是原創的簡單循環 */
  const LULL = [659, 784, 523, 0, 587, 659, 392, 0, 440, 523, 659, 0, 587, 523, 392, 0];
  const ROCK = [82, 82, 98, 82, 110, 82, 123, 110];

  function schedule() {
    if (!ctx || !musicType) return;
    while (nextT < ctx.currentTime + 0.25) {
      if (musicType === 'lull') {
        const f = LULL[step % LULL.length];
        if (f) { tone(f, nextT, 0.9, 'sine', 0.11); tone(f * 2, nextT, 0.35, 'sine', 0.035); }
        if (step % 4 === 0) tone(f ? f / 4 : 131, nextT, 1.4, 'triangle', 0.05);
        nextT += 0.42;
      } else {
        const f = ROCK[step % ROCK.length];
        tone(f, nextT, 0.17, 'sawtooth', 0.085);
        tone(f * 1.5, nextT, 0.17, 'square', 0.03);
        if (step % 4 === 0) tone(120, nextT, 0.12, 'sine', 0.22, 45);
        if (step % 4 === 2) noise(nextT, 0.1, 0.1);
        noise(nextT, 0.025, 0.03);
        nextT += 0.2;
      }
      step++;
    }
  }

  function startMusic(type) {
    if (musicType === type && musicTimer) return;
    stopMusic();
    if (!ensure()) return;
    musicType = type; step = 0; nextT = ctx.currentTime + 0.06;
    musicTimer = setInterval(schedule, 80);
  }

  function stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null; musicType = null;
  }

  function setEnabled(v) {
    enabled = v;
    if (!v) { stopMusic(); if (ctx && ctx.state === 'running') ctx.suspend(); }
  }

  return { sfx, startMusic, stopMusic, setEnabled, unlock: ensure, playing: () => musicType };
})();
