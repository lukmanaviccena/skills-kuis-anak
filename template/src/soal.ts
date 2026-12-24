// Jalankan scripts/pace.py untuk menyelaraskan public/voice.wav dan src/words.json.
import { FPS } from './data';
import WORDS from './words.json';

export type Op = '+' | '-' | 'x' | ':';

export const QUIZ = {
  hook: ['JAGO', 'BERHITUNG?'], // 2 short lines, max ~11 letters each; ideally words the narrator says
  a: 7,
  op: 'x' as Op,
  b: 8,
  options: [56, 54] as [number, number], // [A, B]; the answer is never shown or spoken
};

export const OP_WORD: Record<Op, string> = { '+': 'ditambah', '-': 'dikurang', x: 'dikali', ':': 'dibagi' };
export const answer = (a: number, op: Op, b: number) =>
  op === '+' ? a + b : op === '-' ? a - b : op === 'x' ? a * b : a / b;

// Backgrounds alternate so neighbours never look the same.
export const SCENES = [
  { id: 'hook', bg: 'sun' },
  { id: 'soal', bg: 'night' },
  { id: 'pilihan', bg: 'pink' },
  { id: 'pikir', bg: 'night' },
  { id: 'likeA', bg: 'sun' },
  { id: 'subB', bg: 'night' },
  { id: 'akhir', bg: 'pink' },
] as const;
export type SceneId = (typeof SCENES)[number]['id'];
const [A, B] = QUIZ.options;

/* ---------- voice sync: find the narration's anchor words in order ---------- */
type Wd = { t: number; e: number; x: string };
const W = WORDS as Wd[];
if (!Array.isArray(W) || !W.length) throw new Error('Transkrip kosong');
W.forEach((w, i) => {
  if (!w || typeof w.x !== 'string' || !w.x.trim() || !Number.isFinite(w.t) || !Number.isFinite(w.e) ||
      w.t < 0 || w.e < w.t || (i > 0 && w.t < W[i - 1].t)) {
    throw new Error(`Timestamp atau kata tidak valid di words.json baris kata ke-${i + 1}`);
  }
});
// Number words are already digits here: scripts/words.py merges "lima puluh enam" into "56".
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, '');
let cur = 0;
const find = (w: string | number, what: string) => {
  const k = norm(String(w));
  for (let i = cur; i < W.length; i++) if (norm(W[i].x) === k) { cur = i + 1; return i; }
  throw new Error(`Kata "${w}" (${what}) tidak ada di words.json setelah kata ke-${cur}: cek naskah/transkrip`);
};
const at = (i: number) => W[i].t;

const iSoal = find('berapakah', 'awal soal');
cur = 0;
const hookAt = (line: string, fallback: number) => {
  const k = norm(line.split(' ')[0]);
  const i = W.slice(0, iSoal).findIndex((w) => norm(w.x) === k);
  return i >= 0 ? at(i) : fallback;
};
const h1 = hookAt(QUIZ.hook[0], at(0) + 0.3);
const h2 = hookAt(QUIZ.hook[1], (h1 + at(iSoal)) / 2);
cur = iSoal + 1;
const soal = { hasil: at(find('hasil', 'soal')), a: at(find(QUIZ.a, 'angka pertama')), op: at(find(OP_WORD[QUIZ.op], 'operasi')), b: at(find(QUIZ.b, 'angka kedua')) };
const iPil = find('apakah', 'awal pilihan');
const pil = { A: at(find(A, 'pilihan A')), B: at(find(B, 'pilihan B')) };
const iPik = find('jangan', 'awal pikir');
const iBuru = find('buru-buru', 'buru-buru');
const pik = { buru: at(iBuru), c3: at(find(3, 'hitung 3')), c2: at(find(2, 'hitung 2')), c1: at(find(1, 'hitung 1')) };
const iLa = find('kalau', 'awal like');
const la = { pilih: at(find('a', 'pilihan A')), tekan: at(find('tekan', 'tekan')), cta: at(find('like', 'like')) };
const iSb = find('kalau', 'awal subscribe');
const sb = { pilih: at(find('b', 'pilihan B')), tekan: at(find('tekan', 'tekan')), cta: at(find('subscribe', 'subscribe')) };
const iAk = cur; // "Jadi..." = first word after subscribe
const iMana = find('pilihanmu', 'pilihanmu');
const ak = { pilihanmu: at(iMana), A: at(find('a', 'A akhir')), B: at(find('b', 'B akhir')) };

export const VOICE_END = W[W.length - 1].e;
export const TAIL = 2;
export const DURATION = VOICE_END + TAIL;

if (pik.c3 - W[iBuru].e < 1.99999 || Math.abs(pik.c2 - pik.c3 - 1) > .001 || Math.abs(pik.c1 - pik.c2 - 1) > .001 || at(iLa) - pik.c1 < 1.119) {
  throw new Error('Jeda hitung mundur salah. Jalankan scripts/pace.py pada rekaman asli.');
}
const LEAD = 0.12; // cut lands just before the first word of each line
const starts = [0, at(iSoal), at(iPil), at(iPik), at(iLa), at(iSb), at(iAk)].map((t, i) => (i ? t - LEAD : 0));
export const COUNTDOWN = Math.round(pik.c3 * FPS);
if ([pik.c2, pik.c1, starts[4]].some((t, i) => Math.abs(t - pik.c3 - i - 1) > .001)) {
  throw new Error('Periksa waktu 3–2–1 dan awal Like.');
}
starts[4] = (COUNTDOWN + 3 * FPS) / FPS;
export const START = {} as Record<SceneId, number>;
export const DUR = {} as Record<SceneId, number>;
SCENES.forEach((s, i) => { START[s.id] = starts[i]; DUR[s.id] = (starts[i + 1] ?? DURATION) - starts[i]; });

// Anchor times inside each scene (seconds from scene start).
const rel = <T extends Record<string, number>>(id: SceneId, o: T) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v - START[id]])) as T;
export const CUE = {
  hook: rel('hook', { h1, h2 }),
  soal: rel('soal', soal),
  pilihan: rel('pilihan', pil),
  pikir: rel('pikir', { jangan: at(iPik), ...pik }),
  likeA: rel('likeA', la),
  subB: rel('subB', sb),
  akhir: rel('akhir', { mana: at(iMana - 1), ...ak, end: VOICE_END }),
};

// Subtitle = the words spoken in that scene, shown when spoken. Numbers and calls to action get the yellow pill.
const HL = new Set(['like!', 'subscribe!', 'pilihanmu?', ...QUIZ.hook.map((l) => l.toLowerCase())]);
export const SUBW = {} as Record<SceneId, { t: number; x: string; hl: boolean }[]>;
for (const s of SCENES) {
  SUBW[s.id] = W.filter((w) => w.t >= START[s.id] && w.t < START[s.id] + DUR[s.id])
    // A pill drops its trailing comma/period ("3," -> "3"), keeping ! and ?.
    .map((w) => { const hl = /^\d/.test(w.x) || HL.has(w.x.toLowerCase()); return { t: w.t - START[s.id], x: hl ? w.x.replace(/[,.]+$/, '') : w.x, hl }; });
}

// Self-check: wrong math stops the render instead of shipping (the answer is never revealed).
if (![QUIZ.a, QUIZ.b, A, B].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error('Gunakan bilangan cacah untuk soal dan kedua pilihan');
const ans = answer(QUIZ.a, QUIZ.op, QUIZ.b);
if (!Number.isInteger(ans) || ans < 0) throw new Error(`Jawaban ${ans} bukan bilangan cacah: ganti soal`);
if (QUIZ.options.filter((o) => o === ans).length !== 1) throw new Error(`Tepat satu pilihan harus = ${ans}`);
if (A === B) throw new Error('Pilihan A dan B sama');
for (const l of QUIZ.hook) if (l.length > 11) throw new Error(`Baris hook terlalu panjang: ${l}`);
for (const s of SCENES) if (DUR[s.id] < 1.2) throw new Error(`Adegan ${s.id} cuma ${DUR[s.id].toFixed(2)} dtk: cek anchor`);
