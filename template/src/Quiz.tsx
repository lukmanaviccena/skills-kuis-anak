// Kids math quiz short (9:16): narration + text + pictures + a teacher host + music + SFX.
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, Easing, staticFile, useCurrentFrame, cancelRender, continueRender, delayRender } from 'remotion';
import { C, FPS } from './data';
import { mode } from './audio.json';
import { COUNTDOWN, QUIZ, SCENES, SUBW, START, DUR, CUE, DURATION, VOICE_END, Op, SceneId } from './soal';

const S = START;
const music = mode === 'voice-music' || mode === 'full';
const effects = mode === 'voice-sfx' || mode === 'full';
const display = 'QuizDisplay';
const body = 'QuizSubtitle';
const roboto = 'QuizButton';
if (typeof document !== 'undefined') {
  const handle = delayRender('Font kuis lokal');
  Promise.all([[display, '400'], [body, '700'], [roboto, '500']].map(async ([family, weight]) => {
    const font = new FontFace(family, 'url(' + staticFile('fonts/' + family + '.ttf') + ')', {weight});
    document.fonts.add(await font.load());
  })).then(() => document.fonts.ready).then(() => continueRender(handle)).catch(cancelRender);
}
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const useT = () => useCurrentFrame() / FPS;
const pop = (t: number, at: number, damping = 9) =>
  spring({ frame: (t - at) * FPS, fps: FPS, config: { damping, stiffness: 170 } });
const ease = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const [A, B] = QUIZ.options;

/* ---------- backgrounds ---------- */
const Bg: React.FC<{ kind: 'sun' | 'night' | 'pink' }> = ({ kind }) => {
  const t = useT();
  if (kind === 'sun') {
    return (
      <AbsoluteFill style={{ background: `linear-gradient(160deg, ${C.sun1}, ${C.sun2})`, overflow: 'hidden' }}>
        <div style={{
          position: 'absolute', inset: -400, transform: `translateX(${(t * 60) % 198}px)`,
          background: `repeating-linear-gradient(-45deg, ${C.stripe} 0 70px, transparent 70px 140px)`,
        }} />
      </AbsoluteFill>
    );
  }
  if (kind === 'night') {
    return (
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 35%, ${C.night2}, ${C.night1} 75%)`, overflow: 'hidden' }}>
        <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.dotLight} 3px, transparent 3.5px)`, backgroundSize: '38px 38px', backgroundPosition: `0 ${t * 20}px` }} />
        <div style={{
          position: 'absolute', left: 540 - 760, top: 1050 - 760, width: 1520, height: 1520, borderRadius: '50%',
          border: `4px solid ${C.ringFaint}`, transform: `translateX(${Math.sin(t * 0.8) * 30}px)`,
        }} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: C.pink, overflow: 'hidden' }}>
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(${C.pinkDot} 5px, transparent 6px)`, backgroundSize: '44px 44px', backgroundPosition: `${t * 25}px ${t * 25}px` }} />
    </AbsoluteFill>
  );
};

/* ---------- building blocks ---------- */
const At: React.FC<{ x?: number; y: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x = 540, y, children, style }) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', ...style }}>{children}</div>
);

const Tile: React.FC<{ color: string; size?: number; children: React.ReactNode }> = ({ color, size = 240, children }) => (
  <div style={{
    width: size, height: size, borderRadius: size * 0.22, background: color, border: `${size * 0.04}px solid ${C.ink}`,
    boxShadow: `0 ${size * 0.06}px 0 ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
  }}>{children}</div>
);

// Chunky outlined headline; letters pop in one by one.
const Word: React.FC<{ text: string; at: number; size?: number; color?: string; maxW?: number }> = ({ text, at, size = 160, color = C.white, maxW = 900 }) => {
  const t = useT();
  const chars = [...text];
  const fs = Math.min(size, maxW / (chars.length * 0.6));
  const layer = chars.map((ch, i) => {
    const s = pop(t, at + i * 0.035, 8);
    return <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: s > 0.02 ? 1 : 0, transform: `translateY(${(1 - s) * 50}px) scale(${s})` }}>{ch}</span>;
  });
  return (
    <div style={{ position: 'relative', fontFamily: display, fontSize: fs, lineHeight: 1.08, letterSpacing: 2, textAlign: 'center', whiteSpace: 'nowrap' }}>
      <div style={{ position: 'absolute', inset: 0, color: C.ink, WebkitTextStroke: `${fs * 0.17}px ${C.ink}`, transform: `translateY(${fs * 0.07}px)` }}>{layer}</div>
      <div style={{ position: 'relative', color }}>{layer}</div>
    </div>
  );
};

const Star: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <path d="M50 4 L62 36 L96 38 L69 59 L79 94 L50 74 L21 94 L31 59 L4 38 L38 36 Z" fill={color} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
  </svg>
);

const STAR_COLORS = [C.yellow, C.mint, C.white, C.violet, C.hotPink];
const Burst: React.FC<{ x: number; y: number; at: number; n?: number; r?: number; seed?: number }> = ({ x, y, at, n = 14, r = 330, seed = 1 }) => {
  const t = useT();
  const p = ease(t, at, at + 0.9);
  if (t < at || p >= 1) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const ang = (i / n) * Math.PI * 2 + rnd(seed + i) * 0.5;
        const d = r * (0.55 + rnd(seed * 7 + i) * 0.45) * p;
        const s = 30 + rnd(seed * 3 + i) * 34;
        return (
          <div key={i} style={{ position: 'absolute', left: x + Math.cos(ang) * d - s / 2, top: y + Math.sin(ang) * d - s / 2, opacity: 1 - p * p, transform: `rotate(${p * 200}deg) scale(${1 - p * 0.4})` }}>
            <Star size={s} color={STAR_COLORS[i % STAR_COLORS.length]} />
          </div>
        );
      })}
    </>
  );
};

// Small stars that twinkle around a point for the whole scene.
const Twinkle: React.FC<{ x: number; y: number; r: number; seed: number; n?: number }> = ({ x, y, r, seed, n = 6 }) => {
  const t = useT();
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const ang = rnd(seed + i) * Math.PI * 2;
        const d = r * (0.8 + rnd(seed + 20 + i) * 0.4);
        const s = (0.6 + 0.4 * Math.sin(t * 5 + i * 1.7)) * ease(t, 0.15 + i * 0.05, 0.4 + i * 0.05);
        return <div key={i} style={{ position: 'absolute', left: x + Math.cos(ang) * d - 18, top: y + Math.sin(ang) * d - 18, transform: `scale(${s})` }}><Star size={36} color={STAR_COLORS[(i + seed) % 5]} /></div>;
      })}
    </>
  );
};

// Thin ring that draws itself around an icon.
const Ring: React.FC<{ x: number; y: number; r: number; at: number; color?: string }> = ({ x, y, r, at, color = C.glow }) => {
  const t = useT();
  const p = ease(t, at, at + 0.5);
  const len = 2 * Math.PI * r;
  return (
    <svg style={{ position: 'absolute', left: x - r - 6, top: y - r - 6 }} width={r * 2 + 12} height={r * 2 + 12}>
      <circle cx={r + 6} cy={r + 6} r={r} fill="none" stroke={color} strokeWidth={5} strokeDasharray={len} strokeDashoffset={len * (1 - p)} transform={`rotate(-90 ${r + 6} ${r + 6})`} />
    </svg>
  );
};

// Expanding circle + rays, for the "aha" moment on a number.
const Pow: React.FC<{ x: number; y: number; at: number; color?: string }> = ({ x, y, at, color = C.mint }) => {
  const t = useT();
  const p = ease(t, at, at + 0.45);
  if (t < at) return null;
  return (
    <svg style={{ position: 'absolute', left: x - 200, top: y - 200 }} width={400} height={400}>
      <circle cx={200} cy={200} r={70 + 50 * p} fill="none" stroke={color} strokeWidth={10} opacity={1 - p * 0.3} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const r1 = 140 + 20 * p, r2 = r1 + 50 * (1 - p * 0.6);
        return <line key={i} x1={200 + Math.cos(a) * r1} y1={200 + Math.sin(a) * r1} x2={200 + Math.cos(a) * r2} y2={200 + Math.sin(a) * r2} stroke={color} strokeWidth={9} strokeLinecap="round" opacity={1 - p} />;
      })}
    </svg>
  );
};

/* ---------- icons (viewBox 100) ---------- */
const Calculator = () => (
  <svg width="62%" height="62%" viewBox="0 0 100 100">
    <rect x={14} y={4} width={72} height={92} rx={12} fill={C.cream} stroke={C.ink} strokeWidth={6} />
    <rect x={24} y={14} width={52} height={20} rx={4} fill={C.mint} stroke={C.ink} strokeWidth={5} />
    {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
      <rect key={`${r}${c}`} x={24 + c * 19} y={44 + r * 16} width={13} height={10} rx={3} fill={r === 2 && c === 2 ? C.red : C.ink} />
    )))}
  </svg>
);

const OpGlyph: React.FC<{ op: Op; size: number; color?: string }> = ({ op, size, color = C.white }) => {
  const bar = (rot: number) => <rect x={14} y={41} width={72} height={18} rx={9} fill={color} stroke={C.ink} strokeWidth={5} transform={`rotate(${rot} 50 50)`} />;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      {op === '+' && <>{bar(0)}{bar(90)}</>}
      {op === '-' && bar(0)}
      {op === 'x' && <>{bar(45)}{bar(-45)}</>}
      {op === ':' && <><circle cx={50} cy={24} r={13} fill={color} stroke={C.ink} strokeWidth={5} /><circle cx={50} cy={76} r={13} fill={color} stroke={C.ink} strokeWidth={5} /></>}
    </svg>
  );
};

/* ---------- YouTube buttons (dark mode, Material icon paths, 24px grid scaled by K) ---------- */
const K = 4;
const ICON = {
  likeOff: 'M21 8h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2c0-1.1-.9-2-2-2zm0 4l-3 7H9V9l4.34-4.34L12.23 10H21v2zM1 9h4v12H1z',
  likeOn: 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z',
  dislike: 'M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm0 12l-4.34 4.34L11.77 14H3v-2l3-7h9v10zm4-12h4v12h-4z',
  bell: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z',
  chevron: 'M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z',
};
const Icon: React.FC<{ d: string; color?: string; style?: React.CSSProperties }> = ({ d, color = C.ytText, style }) => (
  <svg width={24 * K} height={24 * K} viewBox="0 0 24 24" style={style}><path d={d} fill={color} /></svg>
);
const pill = (bg: string): React.CSSProperties => ({
  display: 'flex', alignItems: 'center', height: 36 * K, borderRadius: 18 * K, background: bg, boxShadow: `0 ${6 * K}px ${14 * K}px ${C.ytShadow}`,
  fontFamily: roboto, fontWeight: 500, fontSize: 14 * K, whiteSpace: 'nowrap',
});

// Like | Dislike pill. After the tap the thumb fills and wiggles, like the app.
const YtLike: React.FC<{ dt: number }> = ({ dt }) => {
  const on = dt >= 0;
  const wig = on ? Math.sin(Math.min(1, dt / 0.45) * Math.PI) : 0;
  return (
    <div style={{ ...pill(C.ytPill), color: C.ytText }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 * K, padding: `0 ${16 * K}px 0 ${12 * K}px` }}>
        <Icon d={on ? ICON.likeOn : ICON.likeOff} style={{ transform: `rotate(${-wig * 18}deg) scale(${1 + wig * 0.3})`, transformOrigin: '30% 70%' }} />
        <span>Like</span>
      </div>
      <div style={{ width: K, height: 24 * K, background: C.ytDivider }} />
      <div style={{ padding: `0 ${16 * K}px 0 ${12 * K}px`, display: 'flex' }}><Icon d={ICON.dislike} /></div>
    </div>
  );
};

// White "Subscribe" pill; after the tap it turns into the grey "Subscribed" pill with a ringing bell.
const YtSub: React.FC<{ dt: number }> = ({ dt }) => {
  if (dt < 0) return <div style={{ ...pill(C.ytText), color: C.ytInk, padding: `0 ${16 * K}px` }}>Subscribe</div>;
  const ring = Math.sin(dt * 16) * 22 * Math.max(0, 1 - dt * 1.1);
  return (
    <div style={{ ...pill(C.ytPill), color: C.ytText, gap: 6 * K, padding: `0 ${10 * K}px 0 ${12 * K}px`, transform: `scale(${0.92 + 0.08 * Math.min(1, dt / 0.12)})` }}>
      <Icon d={ICON.bell} style={{ transform: `rotate(${ring}deg)`, transformOrigin: '50% 10%' }} />
      <span>Subscribed</span>
      <Icon d={ICON.chevron} />
    </div>
  );
};

const Stopwatch: React.FC<{ left: number; n: number; nPop: number }> = ({ left, n, nPop }) => {
  const r = 34, len = 2 * Math.PI * r;
  return (
    <svg width="84%" height="84%" viewBox="0 0 100 100">
      <rect x={42} y={2} width={16} height={10} rx={3} fill={C.ink} />
      <circle cx={50} cy={56} r={40} fill={C.white} stroke={C.ink} strokeWidth={6} />
      <circle cx={50} cy={56} r={r} fill="none" stroke={C.red} strokeWidth={8} strokeDasharray={len} strokeDashoffset={len * (1 - left)} transform="rotate(-90 50 56)" strokeLinecap="round" />
      <text x={50} y={70} textAnchor="middle" fontFamily={display} fontSize={40} fill={C.ink} transform={`translate(50 56) scale(${nPop}) translate(-50 -56)`}>{n}</text>
    </svg>
  );
};

// Answer card: "A." label + number.
const Card: React.FC<{ label: 'A' | 'B'; value: number; size?: number }> = ({ label, value, size = 300 }) => (
  <Tile color={label === 'A' ? C.yellow : C.mint} size={size}>
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
      <span style={{ fontFamily: display, fontSize: size * 0.2, color: label === 'A' ? C.hotPink : C.violet, WebkitTextStroke: `${size * 0.012}px ${C.ink}` }}>{label}.</span>
      <span style={{ fontFamily: display, fontSize: size * Math.min(0.42, 1.1 / String(value).length), color: C.white, WebkitTextStroke: `${size * 0.016}px ${C.ink}`, paintOrder: 'stroke fill' }}>{value}</span>
    </div>
  </Tile>
);

// Tap ripple (no voice to say "tekan", so the picture shows it).
const Tap: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at }) => {
  const t = useT();
  if (t < at - 0.25) return null;
  const come = ease(t, at - 0.25, at);
  const p = ease(t, at, at + 0.5);
  return (
    <>
      {t >= at && [0, 1].map((k) => {
        const q = Math.max(0, (p - k * 0.25) / (1 - k * 0.25));
        return <div key={k} style={{ position: 'absolute', left: x - 60 - q * 90, top: y - 60 - q * 90, width: 120 + q * 180, height: 120 + q * 180, borderRadius: '50%', border: `8px solid ${C.white}`, opacity: 1 - q }} />;
      })}
      <svg style={{ position: 'absolute', left: x - 10 + (1 - come) * 140 + ease(t, at + 0.2, at + 0.45) * 120, top: y - 6 + (1 - come) * 160 + ease(t, at + 0.2, at + 0.45) * 140, opacity: 1 - ease(t, at + 0.25, at + 0.45) }} width={80} height={96} viewBox="0 0 100 120">
        <path d="M8 6 L8 92 L30 72 L46 110 L64 102 L48 66 L78 64 Z" fill={C.white} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
      </svg>
    </>
  );
};

/* ---------- subtitle (replaces the voice over) ---------- */
const Sub: React.FC<{ id: SceneId }> = ({ id }) => {
  const t = useT();
  const words = SUBW[id];
  return (
    <AbsoluteFill style={{ paddingTop: 1380, paddingLeft: 560 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'flex-start', columnGap: 14, rowGap: 6, width: 390, fontFamily: body, fontWeight: 700, fontSize: 56, lineHeight: 1.2 }}>
        {words.map(({ t: at, x, hl }, i) => {
          const s = pop(t, at - 0.05, 11);
          const base: React.CSSProperties = { display: 'inline-block', opacity: s > 0.02 ? 1 : 0, transform: `translateY(${(1 - s) * 18}px) scale(${0.6 + 0.4 * s})`, textShadow: `0 4px 0 ${C.ink}`, color: C.white, WebkitTextStroke: `2px ${C.ink}` };
          if (!hl) return <span key={i} style={base}>{x}</span>;
          return <span key={i} style={{ ...base, background: C.yellow, color: C.ink, textShadow: 'none', WebkitTextStroke: '0', border: `4px solid ${C.ink}`, borderRadius: 14, padding: '0 12px', boxShadow: `0 5px 0 ${C.ink}` }}>{x}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- scenes (t = seconds inside the scene) ---------- */
const drop = (t: number, at: number) => {
  const s = pop(t, at, 7);
  return { transform: `translateY(${(1 - s) * -260}px) rotate(${(1 - s) * -14 + Math.sin(t * 2.2) * 3}deg) scale(${0.4 + 0.6 * s})`, opacity: t >= at ? 1 : 0 };
};

const Hook = () => {
  const t = useT();
  return (
    <>
      <Ring x={540} y={560} r={230} at={0.1} />
      <Twinkle x={540} y={560} r={240} seed={3} />
      <At y={560}><div style={drop(t, 0.05)}><Tile color={C.mint} size={250}><Calculator /></Tile></div></At>
      <At y={960}><Word text={QUIZ.hook[0]} at={CUE.hook.h1} size={200} /><Word text={QUIZ.hook[1]} at={CUE.hook.h2} size={150} color={C.white} /></At>
      <Burst x={540} y={960} at={CUE.hook.h2 + 0.3} seed={5} r={420} />
    </>
  );
};

const Soal = () => {
  const t = useT();
  const c = CUE.soal;
  const count = Math.round(interpolate(t, [c.a - 0.35, c.a + 0.2], [0, QUIZ.a], clamp));
  const shake = t > c.a - 0.35 && t < c.a + 0.2 ? Math.sin(t * 60) * 4 : 0;
  const line = pop(t, c.op, 8);
  return (
    <>
      <Twinkle x={540} y={400} r={190} seed={11} />
      <At y={400}><div style={drop(t, 0.05)}><Tile color={C.violet} size={220}><OpGlyph op={QUIZ.op} size={130} /></Tile></div></At>
      <At y={640}><Word text="HASIL DARI" at={c.hasil} size={110} color={C.yellow} /></At>
      <At y={830}>
        <div style={{ fontFamily: display, fontSize: 230, color: C.hotPink, WebkitTextStroke: `14px ${C.ink}`, paintOrder: 'stroke fill', transform: `translateX(${shake}px) scale(${pop(t, c.a - 0.35, 10)})`, textShadow: `0 14px 0 ${C.ink}` }}>{count}</div>
      </At>
      <At y={1090}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 30, transform: `scale(${line})`, opacity: t >= c.op ? 1 : 0 }}>
          <OpGlyph op={QUIZ.op} size={130} color={C.mint} />
          <span style={{ fontFamily: display, fontSize: 210, color: C.white, WebkitTextStroke: `14px ${C.ink}`, paintOrder: 'stroke fill', textShadow: `0 14px 0 ${C.ink}` }}>{QUIZ.b}</span>
          <span style={{ fontFamily: display, fontSize: 150, color: C.yellow, WebkitTextStroke: `12px ${C.ink}`, paintOrder: 'stroke fill', transform: `rotate(${Math.sin(t * 6) * 10}deg)`, display: 'inline-block' }}>?</span>
        </div>
      </At>
      <Pow x={600} y={1090} at={c.b} />
    </>
  );
};

const Pilihan = () => {
  const t = useT();
  const fly = (at: number, x: number, from: number) => {
    const s = pop(t, at, 9);
    return { left: from + (x - from) * s, rot: (1 - s) * (from < x ? -40 : 40) + Math.sin(t * 2.5 + x) * 3, on: t >= at - 0.2 };
  };
  const c = CUE.pilihan;
  const a = fly(c.A - 0.15, 300, -300), b = fly(c.B - 0.15, 780, 1400);
  // two blank cards whoosh across first: the "shuffle" before the deal
  const decoy = (at: number, dir: number, color: string, y: number) => {
    const p = ease(t, at, at + 0.45);
    if (t < at || p >= 1) return null;
    return <div style={{ position: 'absolute', top: y, left: dir > 0 ? -300 + p * 1700 : 1100 - p * 1700, width: 230, height: 230, borderRadius: 50, background: color, border: `8px solid ${C.ink}`, transform: `rotate(${p * 90 * dir}deg)` }} />;
  };
  return (
    <>
      {decoy(0.0, 1, C.yellow, 700)}
      {decoy(0.12, -1, C.mint, 860)}
      {a.on && <div style={{ position: 'absolute', left: a.left, top: 900, transform: `translate(-50%, -50%) rotate(${a.rot}deg)` }}><Card label="A" value={A} /></div>}
      {b.on && <div style={{ position: 'absolute', left: b.left, top: 900, transform: `translate(-50%, -50%) rotate(${b.rot}deg)` }}><Card label="B" value={B} /></div>}
      <At y={560}><Word text="PILIH" at={c.B + 0.6} size={130} color={C.yellow} /></At>
      <Burst x={300} y={900} at={c.A} seed={21} n={10} r={260} />
      <Burst x={780} y={900} at={c.B} seed={31} n={10} r={260} />
    </>
  );
};

const Pikir = () => {
  const t = useT();
  const c = CUE.pikir;
  const startFrame = Math.round(START.pikir * FPS);
  const first = COUNTDOWN - startFrame;
  const ticks = [first, first + FPS, first + 2 * FPS].map((frame) => frame / FPS);
  const k = ticks.filter((x) => t >= x).length;
  const n = Math.max(1, 3 - Math.max(0, k - 1));
  const nPop = k ? 0.8 + 0.2 * pop(t, ticks[k - 1], 8) : 0;
  const left = interpolate(t, [ticks[0], ticks[2] + 1], [1, 0], clamp);
  const jolt = k ? Math.sin((t - ticks[k - 1]) * 40) * 8 * Math.max(0, 1 - (t - ticks[k - 1]) * 4) : 0;
  return (
    <>
      <At y={290} style={{ flexDirection: 'row', gap: 22 }}>
        <Word text="JANGAN" at={c.jangan} size={68} />
        <Word text="BURU-BURU!" at={c.buru} size={68} color={C.yellow} />
      </At>
      <At y={510} style={{ flexDirection: 'row', gap: 22, fontFamily: display, fontSize: Math.min(142, 970 / (String(QUIZ.a).length + String(QUIZ.b).length + 4)), color: C.white, whiteSpace: 'nowrap' }}>
        {QUIZ.a}<OpGlyph op={QUIZ.op} size={96} color={C.mint} />{QUIZ.b} = ?
      </At>
      <At x={320} y={805}><Card label="A" value={A} size={254} /></At>
      <At x={760} y={805}><Card label="B" value={B} size={254} /></At>
      <At y={1130}><div style={{ ...drop(t, 0.05), rotate: `${jolt}deg` }}><Tile color={C.red} size={230}><Stopwatch left={left} n={n} nPop={nPop} /></Tile></div></At>
    </>
  );
};

const Ajak: React.FC<{ which: 'A' | 'B' }> = ({ which }) => {
  const t = useT();
  const isA = which === 'A';
  const c = isA ? CUE.likeA : CUE.subB;
  const tapAt = c.tekan + 0.2; // tap on "tekan" so the liked / Subscribed state is on screen while "Like!" / "Subscribe!" is said
  const squash = t > tapAt && t < tapAt + 0.3 ? 1 - Math.sin(((t - tapAt) / 0.3) * Math.PI) * 0.12 : 1;
  const mini = pop(t, c.pilih, 8);
  return (
    <>
      <Twinkle x={540} y={540} r={220} seed={isA ? 41 : 51} />
      <Burst x={540} y={540} at={tapAt + 0.05} seed={isA ? 61 : 71} n={10} r={300} />
      <At y={560}><div style={{ ...drop(t, 0.05), scale: `${squash}` }}>{isA ? <YtLike dt={t - tapAt} /> : <YtSub dt={t - tapAt} />}</div></At>
      <div style={{ position: 'absolute', left: 820, top: 360, transform: `rotate(${12 + Math.sin(t * 3) * 4}deg) scale(${mini})` }}><Card label={which} value={isA ? A : B} size={170} /></div>
      <At y={920}><Word text={`PILIH ${which}?`} at={c.pilih - 0.15} size={160} color={isA ? C.white : C.yellow} /></At>
      <At y={1110}>
        {isA
          ? <div style={{ display: 'flex', gap: 24 }}><Word text="TEKAN" at={c.tekan} size={130} /><Word text="LIKE!" at={c.cta} size={130} color={C.hotPink} /></div>
          : <Word text="SUBSCRIBE!" at={c.cta} size={130} color={C.mint} />}
      </At>
      <Tap x={isA ? 345 : 385} y={612} at={tapAt} />
    </>
  );
};

const Akhir = () => {
  const t = useT();
  const c = CUE.akhir;
  const bounce = (phase: number) => Math.min(0, Math.sin(t * 7 + phase)) * 40;
  return (
    <>
      <Ring x={540} y={430} r={200} at={0.05} />
      <At y={430}><div style={{ ...drop(t, 0.05), rotate: `${Math.sin(t * 4) * 8}deg` }}><Tile color={C.white} size={220}><span style={{ fontFamily: display, fontSize: 170, color: C.mint, WebkitTextStroke: `10px ${C.ink}`, paintOrder: 'stroke fill' }}>?</span></Tile></div></At>
      <At y={760}><Word text="MANA" at={c.mana} size={170} /><Word text="PILIHANMU?" at={c.pilihanmu} size={140} color={C.yellow} /></At>
      <div style={{ position: 'absolute', left: 300, top: 1130, transform: `translate(-50%, -50%) translateY(${bounce(0)}px) scale(${pop(t, c.A, 8)})` }}><Card label="A" value={A} size={230} /></div>
      <div style={{ position: 'absolute', left: 780, top: 1130, transform: `translate(-50%, -50%) translateY(${bounce(Math.PI)}px) scale(${pop(t, c.B, 8)})` }}><Card label="B" value={B} size={230} /></div>
      <Burst x={540} y={760} at={0.05} seed={81} n={18} r={520} />
      <Confetti at={c.end} />
      <Burst x={540} y={1130} at={c.end} seed={91} n={18} r={560} />
    </>
  );
};

const Confetti: React.FC<{ at: number }> = ({ at }) => {
  const t = useT();
  if (t < at) return null;
  return (
    <>
      {Array.from({ length: 36 }, (_, i) => {
        const dt = t - at - rnd(i) * 0.6;
        if (dt < 0) return null;
        const x = rnd(i + 100) * 1080 + Math.sin(dt * 3 + i) * 40;
        const y = -60 + dt * (500 + rnd(i + 200) * 400);
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: 22, height: 34, borderRadius: 5, background: STAR_COLORS[i % 5], border: `3px solid ${C.ink}`, transform: `rotate(${dt * 400 + i * 40}deg)` }} />;
      })}
    </>
  );
};

/* ---------- teacher host: bottom-left, one expression per scene (public/guru) ---------- */
const GURU: Record<SceneId, { img: string; hits: (c: typeof CUE) => number[] }> = {
  hook: { img: 'menunjuk', hits: (c) => [c.hook.h1, c.hook.h2] },
  soal: { img: 'berpikir', hits: (c) => [c.soal.b] },
  pilihan: { img: 'ke-atas', hits: (c) => [c.pilihan.A, c.pilihan.B] },
  pikir: { img: 'tegang', hits: (c) => [c.pikir.c3, c.pikir.c2, c.pikir.c1] },
  likeA: { img: 'jempol', hits: (c) => [c.likeA.cta] },
  subB: { img: 'hati', hits: (c) => [c.subB.cta] },
  akhir: { img: 'kedip', hits: (c) => [c.akhir.pilihanmu, c.akhir.end] },
};
const OUTLINE = [[5, 0], [-5, 0], [0, 5], [0, -5]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${C.white})`).join(' ');
const Guru: React.FC<{ id: SceneId }> = ({ id }) => {
  const t = useT();
  const g = GURU[id];
  const enter = pop(t, 0.03, 8); // hops up with each new expression
  // a small bounce on the scene's key words, so he reacts to what is said
  const kick = g.hits(CUE).reduce((m, at) => Math.max(m, t >= at && t < at + 0.35 ? Math.sin(((t - at) / 0.35) * Math.PI) : 0), 0);
  const breathe = Math.sin(t * 3) * 0.012;
  return (
    <div style={{ position: 'absolute', left: -50, top: 1290, width: 630, height: 630, transformOrigin: '50% 100%',
      transform: `translateY(${(1 - enter) * 260 - kick * 26}px) rotate(${Math.sin(t * 1.7) * 1.5 - kick * 2}deg) scale(${1 + kick * 0.04}, ${1 + breathe + kick * 0.04})`,
      filter: `${OUTLINE} drop-shadow(0 12px 0 ${C.ink})` }}>
      <Img src={staticFile(`guru/${g.img}.png`)} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

const VIEW: Record<SceneId, React.FC> = {
  hook: Hook, soal: Soal, pilihan: Pilihan, pikir: Pikir,
  likeA: () => <Ajak which="A" />, subB: () => <Ajak which="B" />, akhir: Akhir,
};

// Whip in: every scene arrives with a quick zoom + blur so cuts feel like moments, not slides.
const Stage: React.FC<{ id: SceneId; bg: 'sun' | 'night' | 'pink' }> = ({ id, bg }) => {
  const t = useT();
  const k = ease(t, 0, 0.25);
  const View = VIEW[id];
  return (
    <AbsoluteFill style={{ transform: `scale(${1.12 - 0.12 * k})`, filter: `blur(${(1 - k) * 14}px)` }}>
      <Bg kind={bg} />
      <View />
      <Guru id={id} />
      <Sub id={id} />
    </AbsoluteFill>
  );
};

/* ---------- audio ---------- */
type Hit = [number, string, number, number?]; // [abs second, file, volume, max seconds]
const c = CUE;
// SFX stay under the voice: accents on the spoken anchor words, a riser under the last two seconds, the loud ones only after the last word.
const SFX: Hit[] = [
  ...SCENES.map((s, i): Hit => [S[s.id], i % 2 ? 'whoosh2.wav' : 'whoosh.mp3', 0.4]),
  [S.hook + c.hook.h1, 'pop.mp3', 0.5], [S.hook + c.hook.h2, 'pop.mp3', 0.5],
  [S.soal + 0.05, 'pop.mp3', 0.5], [S.soal + c.soal.a - 0.35, 'digits.wav', 0.25, 0.55], [S.soal + c.soal.op, 'pop.mp3', 0.6], [S.soal + c.soal.b, 'point.wav', 0.35],
  [S.pilihan + c.pilihan.A, 'pop.mp3', 0.6], [S.pilihan + c.pilihan.B, 'pop.mp3', 0.6],
  [S.pikir + 0.05, 'suspense.wav', 0.3], [S.pikir + c.pikir.c3, 'tick.wav', 0.4, c.pikir.c1 - c.pikir.c3 + 1],
  [S.likeA + c.likeA.tekan + 0.2, 'coin.wav', 0.4],
  [S.subB + c.subB.tekan + 0.2, 'notif.wav', 0.5],
  [VOICE_END - 2.0, 'riser.mp3', 0.3], [VOICE_END + 0.05, 'horn.wav', 0.6], [VOICE_END + 0.25, 'yeyy.wav', 0.5],
];

// Music evolves: ducked under the voice, drops out under the countdown (pad takes over), full for the ending.
const musicVol = (f: number) => {
  const t = f / FPS;
  const pk = S.pikir, pe = S.pikir + DUR.pikir;
  const dip = interpolate(t, [pk - 0.2, pk + 0.2, pe - 0.2, pe + 0.1], [1, 0.3, 0.3, 1], clamp);
  const duck = interpolate(t, [VOICE_END, VOICE_END + 0.3], [0.5, 1], clamp);
  const out = interpolate(t, [DURATION - 0.5, DURATION], [1, 0], clamp);
  return 0.24 * dip * duck * out;
};

export const timing = {
  mode, voiceEnd: VOICE_END, countdown: [COUNTDOWN, COUNTDOWN + FPS, COUNTDOWN + 2 * FPS],
  taps: [S.likeA + c.likeA.tekan, S.subB + c.subB.tekan].map(t => Math.round((t + .2) * FPS)),
  scenes: SCENES.map(({id}) => ({id, from: Math.round(S[id] * FPS), end: Math.round((S[id] + DUR[id]) * FPS)})),
};
export const Quiz: React.FC<typeof timing> = () => (
  <AbsoluteFill style={{ background: C.ink }}>
    {timing.scenes.map(({id, from, end}, i) => (
      <Sequence key={id} from={from} durationInFrames={end - from}>
        <Stage id={id} bg={SCENES[i].bg} />
      </Sequence>
    ))}
    <Audio src={staticFile('voice.wav')} />
    {music && <>
    <Audio src={staticFile('sfx/beat.mp3')} loop volume={musicVol} />
    <Sequence from={Math.round((S.pikir - 0.2) * FPS)} durationInFrames={Math.round((DUR.pikir + 0.2) * FPS)}>
      <Audio src={staticFile('sfx/pad.mp3')} volume={(f: number) => 0.3 * interpolate(f, [0, 8, (DUR.pikir - 0.4) * FPS, (DUR.pikir + 0.2) * FPS], [0, 1, 1, 0], clamp)} />
    </Sequence>
    </>}
    {effects && SFX.map(([t, f, v, max], i) => (
      <Sequence key={i} from={Math.max(0, Math.round(t * FPS))} durationInFrames={max ? Math.round(max * FPS) : undefined} layout="none">
        <Audio src={staticFile(`sfx/${f}`)} volume={v} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
