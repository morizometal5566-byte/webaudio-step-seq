# Web Audio Step Sequencer

Browser-only 16-step drum machine + mono synth (Web Audio), shareable URL patterns and MIDI export.

![screenshot](img/screenshot.png)

- [日本語](#日本語) / [English](#english)

## 日本語

### 概要
ブラウザだけで動く16ステップのドラムマシン＋モノシンセ。音はすべて Web Audio で合成（サンプル・外部通信なし）。パターンは URL に保存されるので共有でき、MIDI 書き出しで DAW に持っていけます。

### インストール
```bash
git clone https://github.com/morizometal5566-byte/webaudio-step-seq.git
```
No build step or dependencies. Node.js 18+ is only needed to run the tests.

### 使い方
Open https://morizometal5566-byte.github.io/webaudio-step-seq/ or open `index.html` locally.
- Click cells to toggle drums. Synth row: click cycles scale degrees, right-click clears.
- BPM / swing / scale (minor, major, pentatonic), **⬇ MIDI** downloads `pattern.mid`.
- No build step, no dependencies, strict Content-Security-Policy (`script-src 'self'`).


### 出力例


### テスト
```bash
node --test tests/*.test.js
```

### メモ
- このリポジトリは AI アシスタントの支援を受けて作成し、テストを実行して動作を確認しています。
- ローカル専用ツールです。サーバー機能・待ち受けポートはありません。詳しくは [SECURITY.md](SECURITY.md)。

## English

### What it is
A 16-step drum machine and mono synth that runs entirely in the browser. All sounds are synthesized with the Web Audio API (no samples, no network). Patterns live in the URL hash for sharing, and you can export them as MIDI.

### Install
```bash
git clone https://github.com/morizometal5566-byte/webaudio-step-seq.git
```
No build step or dependencies. Node.js 18+ is only needed to run the tests.

### Usage
Open https://morizometal5566-byte.github.io/webaudio-step-seq/ or open `index.html` locally.
- Click cells to toggle drums. Synth row: click cycles scale degrees, right-click clears.
- BPM / swing / scale (minor, major, pentatonic), **⬇ MIDI** downloads `pattern.mid`.
- No build step, no dependencies, strict Content-Security-Policy (`script-src 'self'`).


### Example output


### Tests
```bash
node --test tests/*.test.js
```

### Notes
- This project was built with AI assistance; the code is covered by tests that are run before each release.
- Local-only tool: no server, no listening ports. See [SECURITY.md](SECURITY.md).

## License
MIT - see [LICENSE](LICENSE).
