const test = require("node:test");
const assert = require("node:assert");
const C = require("../seq-core.js");

test("step duration: 16th at 120 BPM = 125 ms", () => assert.strictEqual(C.stepDuration(120), 0.125));
test("swing delays odd steps only", () => {
  assert.strictEqual(C.stepTime(2, 120, 0.5), 0.25);
  assert.strictEqual(C.stepTime(1, 120, 0.5), 0.125 + 0.0625);
});
test("encode/decode round trip", () => {
  const p = C.demoPattern(); p.bpm = 97; p.swing = 0.2; p.scale = "penta";
  const q = C.decode(C.encode(p));
  assert.deepStrictEqual(q.drums, p.drums); assert.deepStrictEqual(q.synth, p.synth);
  assert.strictEqual(q.bpm, 97); assert.strictEqual(q.scale, "penta");
});
test("decode rejects junk (URL hash is untrusted input)", () => {
  for (const s of ["", "v1.999.0.minor.0000000000000000.----------------", "v1.120.0.<script>.0.0", "v2.1.2.3.4.5"]) assert.throws(() => C.decode(s));
});
test("scale degrees map to MIDI notes", () => {
  const p = C.emptyPattern(); // A minor, root 57
  assert.strictEqual(C.noteForDegree(p, 0), 57); assert.strictEqual(C.noteForDegree(p, 7), 69);
});
test("MIDI export has valid header and end-of-track", () => {
  const m = C.toMidi(C.demoPattern(), 2);
  assert.strictEqual(String.fromCharCode(...m.slice(0, 4)), "MThd");
  assert.deepStrictEqual(Array.from(m.slice(-3)), [0xff, 0x2f, 0]);
  const len = (m[18] << 24) | (m[19] << 16) | (m[20] << 8) | m[21];
  assert.strictEqual(len, m.length - 22);
});
