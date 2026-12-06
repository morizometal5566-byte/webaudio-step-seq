// Step sequencer core (no DOM, no audio) - shared by the page and the Node tests.
(function (root) {
  const DRUMS = ["kick", "snare", "hat", "clap"];
  const GM = { kick: 36, snare: 38, hat: 42, clap: 39 };
  const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 2, 4, 5, 7, 9, 11], penta: [0, 3, 5, 7, 10, 12, 15] };
  const STEPS = 16;

  function emptyPattern() {
    const p = { bpm: 120, swing: 0, scale: "minor", root: 57, drums: {}, synth: new Array(STEPS).fill(-1) };
    DRUMS.forEach((d) => (p.drums[d] = new Array(STEPS).fill(0)));
    return p;
  }
  function demoPattern() {
    const p = emptyPattern();
    [0, 4, 8, 12].forEach((i) => (p.drums.kick[i] = 1));
    [4, 12].forEach((i) => (p.drums.snare[i] = 1));
    for (let i = 2; i < 16; i += 4) p.drums.hat[i] = 1;
    p.synth = [0, -1, 2, -1, 4, -1, 2, 6, 0, -1, 2, -1, 5, 4, 2, -1];
    return p;
  }
  function stepDuration(bpm) { return 60 / bpm / 4; }
  function stepTime(step, bpm, swing) {
    const d = stepDuration(bpm);
    return step * d + (step % 2 === 1 ? swing * d : 0);
  }
  function noteForDegree(p, degree) {
    const sc = SCALES[p.scale] || SCALES.minor;
    const oct = Math.floor(degree / sc.length);
    return p.root + sc[((degree % sc.length) + sc.length) % sc.length] + 12 * oct;
  }
  function midiToHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // Compact share string for the URL hash: v1.<bpm>.<swing*100>.<scale>.<drum hex x4>.<synth chars>
  function encode(p) {
    const drumHex = DRUMS.map((d) => parseInt(p.drums[d].map((x) => (x ? 1 : 0)).join(""), 2).toString(16).padStart(4, "0")).join("");
    const synth = p.synth.map((n) => (n < 0 ? "-" : n.toString(36))).join("");
    return ["v1", Math.round(p.bpm), Math.round(p.swing * 100), p.scale, drumHex, synth].join(".");
  }
  function decode(s) {
    const parts = String(s || "").replace(/^#/, "").split(".");
    if (parts.length !== 6 || parts[0] !== "v1") throw new Error("bad pattern string");
    const p = emptyPattern();
    const bpm = parseInt(parts[1], 10), swing = parseInt(parts[2], 10) / 100;
    if (!(bpm >= 40 && bpm <= 240) || !(swing >= 0 && swing <= 0.5)) throw new Error("out of range");
    if (!SCALES[parts[3]] || !/^[0-9a-f]{16}$/.test(parts[4]) || !/^[0-9a-z-]{16}$/.test(parts[5])) throw new Error("bad pattern string");
    p.bpm = bpm; p.swing = swing; p.scale = parts[3];
    DRUMS.forEach((d, i) => {
      const bits = parseInt(parts[4].slice(i * 4, i * 4 + 4), 16).toString(2).padStart(16, "0");
      p.drums[d] = bits.split("").map(Number);
    });
    p.synth = parts[5].split("").map((c) => (c === "-" ? -1 : Math.min(13, parseInt(c, 36))));
    return p;
  }

  // Minimal SMF type-0 export (drums ch10 + synth ch1), 2 bars.
  function vlq(n) { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; }
  function toMidi(p, bars) {
    bars = bars || 2;
    const ppq = 480, st = ppq / 4, ev = [];
    for (let bar = 0; bar < bars; bar++) {
      for (let i = 0; i < STEPS; i++) {
        const t = (bar * STEPS + i) * st + (i % 2 ? Math.round(p.swing * st) : 0);
        DRUMS.forEach((d) => { if (p.drums[d][i]) { ev.push([t, 1, [0x99, GM[d], 100]]); ev.push([t + st / 2, 0, [0x89, GM[d], 0]]); } });
        if (p.synth[i] >= 0) { const n = noteForDegree(p, p.synth[i]); ev.push([t, 1, [0x90, n, 90]]); ev.push([t + st - 10, 0, [0x80, n, 0]]); }
      }
    }
    ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const tempo = Math.round(60000000 / p.bpm);
    let body = [0, 0xff, 0x51, 3, (tempo >> 16) & 255, (tempo >> 8) & 255, tempo & 255], last = 0;
    ev.forEach(([t, , d]) => { body = body.concat(vlq(t - last), d); last = t; });
    body = body.concat([0, 0xff, 0x2f, 0]);
    const len = body.length;
    const hdr = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, ppq >> 8, ppq & 255,
      0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 255, (len >> 16) & 255, (len >> 8) & 255, len & 255];
    return new Uint8Array(hdr.concat(body));
  }

  const api = { DRUMS, SCALES, STEPS, emptyPattern, demoPattern, stepDuration, stepTime, noteForDegree, midiToHz, encode, decode, toMidi };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SeqCore = api;
})(typeof window !== "undefined" ? window : globalThis);
