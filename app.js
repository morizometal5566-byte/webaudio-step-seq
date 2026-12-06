(function () {
  const C = window.SeqCore;
  const $ = (id) => document.getElementById(id);
  let p = C.demoPattern();
  try { if (location.hash.length > 1) p = C.decode(location.hash); } catch (e) { /* ignore bad hash */ }
  let ctx = null, playing = false, step = 0, nextTime = 0, timer = null, cells = {};

  function save() { history.replaceState(null, "", "#" + C.encode(p)); }
  function syncInputs() { $("bpm").value = p.bpm; $("swing").value = Math.round(p.swing * 100); $("scale").value = p.scale; }

  function build() {
    const g = $("grid"); g.replaceChildren(); cells = {};
    const rows = C.DRUMS.concat(["synth"]);
    rows.forEach((row) => {
      const l = document.createElement("div"); l.className = "lbl"; l.textContent = row; g.appendChild(l);
      cells[row] = [];
      for (let i = 0; i < C.STEPS; i++) {
        const c = document.createElement("div"); c.className = "cell" + (i % 4 === 0 ? " beat" : "");
        c.addEventListener("click", () => {
          if (row === "synth") p.synth[i] = p.synth[i] >= 13 ? -1 : p.synth[i] + 1; else p.drums[row][i] ^= 1;
          paint(); save();
        });
        c.addEventListener("contextmenu", (e) => { e.preventDefault(); if (row === "synth") { p.synth[i] = -1; paint(); save(); } });
        g.appendChild(c); cells[row].push(c);
      }
    });
    paint();
  }
  function paint() {
    C.DRUMS.forEach((d) => cells[d].forEach((c, i) => c.classList.toggle("on", !!p.drums[d][i])));
    cells.synth.forEach((c, i) => { c.classList.toggle("syn", p.synth[i] >= 0); c.textContent = p.synth[i] >= 0 ? String(p.synth[i] + 1) : ""; });
  }

  // ---- synthesized voices ----
  function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function noise(t, dur, hp, peak) {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = "highpass"; f.frequency.value = hp; s.connect(f).connect(g).connect(ctx.destination);
    env(g, t, 0.002, dur, peak); s.start(t); s.stop(t + dur + 0.05);
  }
  const voices = {
    kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      o.connect(g).connect(ctx.destination); env(g, t, 0.003, 0.35, 0.9); o.start(t); o.stop(t + 0.4); },
    snare(t) { noise(t, 0.18, 1200, 0.5); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 190; o.connect(g).connect(ctx.destination); env(g, t, 0.002, 0.1, 0.4); o.start(t); o.stop(t + 0.15); },
    hat(t) { noise(t, 0.05, 7000, 0.3); },
    clap(t) { [0, 0.012, 0.024].forEach((d) => noise(t + d, 0.09, 1500, 0.35)); },
  };
  function synth(t, midi, dur) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = "sawtooth"; o.frequency.value = C.midiToHz(midi);
    f.type = "lowpass"; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(500, t + dur); f.Q.value = 6;
    o.connect(f).connect(g).connect(ctx.destination); env(g, t, 0.005, dur, 0.18); o.start(t); o.stop(t + dur + 0.05);
  }

  // ---- look-ahead scheduler ----
  function schedule() {
    while (nextTime < ctx.currentTime + 0.12) {
      const t = nextTime + (step % 2 ? p.swing * C.stepDuration(p.bpm) : 0), s = step;
      C.DRUMS.forEach((d) => { if (p.drums[d][s]) voices[d](t); });
      if (p.synth[s] >= 0) synth(t, C.noteForDegree(p, p.synth[s]), C.stepDuration(p.bpm) * 0.9);
      const delay = Math.max(0, (t - ctx.currentTime) * 1000);
      setTimeout(() => { Object.values(cells).forEach((r) => r.forEach((c, i) => c.classList.toggle("play", i === s))); }, delay);
      nextTime += C.stepDuration(p.bpm); step = (step + 1) % C.STEPS;
    }
  }
  $("play").addEventListener("click", () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    playing = !playing; $("play").textContent = playing ? "■ Stop" : "▶ Play";
    if (playing) { ctx.resume(); step = 0; nextTime = ctx.currentTime + 0.05; timer = setInterval(schedule, 25); }
    else { clearInterval(timer); }
  });
  $("bpm").addEventListener("change", () => { p.bpm = Math.min(240, Math.max(40, +$("bpm").value || 120)); save(); });
  $("swing").addEventListener("input", () => { p.swing = $("swing").value / 100; save(); });
  $("scale").addEventListener("change", () => { p.scale = $("scale").value; save(); });
  $("clear").addEventListener("click", () => { const b = p.bpm; p = C.emptyPattern(); p.bpm = b; syncInputs(); paint(); save(); });
  $("demo").addEventListener("click", () => { p = C.demoPattern(); syncInputs(); paint(); save(); });
  $("midi").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([C.toMidi(p, 4)], { type: "audio/midi" }));
    const a = document.createElement("a"); a.href = url; a.download = "pattern.mid"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  syncInputs(); build(); save();
})();
