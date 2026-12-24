const fs = require('node:fs');
const path = require('node:path');
const fromCLI = require('node:module').createRequire(require.resolve('@remotion/cli'));
const [action, dir, ...requested] = process.argv.slice(2);
let serveUrl = path.resolve(dir, 'bundle');

async function prepare() {
  const {mode} = JSON.parse(fs.readFileSync('src/audio.json', 'utf8'));
  if (!['voice-only', 'voice-sfx', 'voice-music', 'full'].includes(mode)) throw Error('Mode src/audio.json tidak dikenal');
  const files = ['voice.wav', ...['QuizDisplay', 'QuizSubtitle', 'QuizButton'].map(f => `fonts/${f}.ttf`),
    ...'menunjuk berpikir ke-atas tegang jempol hati kedip'.split(' ').map(f => `guru/${f}.png`)];
  if (['voice-music', 'full'].includes(mode)) files.push('sfx/beat.mp3', 'sfx/pad.mp3');
  if (['voice-sfx', 'full'].includes(mode)) {
    for (const f of 'pop.mp3 riser.mp3 whoosh.mp3 coin.wav digits.wav horn.wav notif.wav point.wav suspense.wav tick.wav whoosh2.wav yeyy.wav'.split(' ')) files.push(`sfx/${f}`);
  }
  const hash = require('node:crypto').createHash('sha256');
  hash.update(JSON.stringify([process.version, process.cwd(), require('remotion').VERSION, require('react').version]));
  const inputs = ['package.json', 'tsconfig.json', 'scripts/preview.cjs',
    ...fs.readdirSync('src', {recursive:true}).sort().map(f => path.join('src', f)),
    ...files.map(f => path.join('public', f))];
  for (const file of inputs) {
    const stat = fs.lstatSync(file);
    if (stat.isDirectory() && file.startsWith('src')) continue;
    if (!stat.isFile() || !stat.size) throw Error('Aset atau source tidak valid: ' + file);
    hash.update(JSON.stringify([file, stat.size])).update(fs.readFileSync(file));
  }
  const cache = path.resolve('work', 'bundle-' + hash.digest('hex'));
  const verify = root => {
    const digest = require('node:crypto').createHash('sha256');
    for (const f of fs.readdirSync(root, {recursive:true}).sort()) {
      const file = path.join(root, f), stat = fs.lstatSync(file);
      if (stat.isDirectory() || f === '.digest') continue;
      if (!stat.isFile()) throw Error('Cache tidak valid: ' + file);
      digest.update(JSON.stringify([f, stat.size])).update(fs.readFileSync(file));
    }
    return digest.digest('hex');
  };
  if (!fs.existsSync(cache)) {
    const stage = fs.mkdtempSync(path.resolve('work', 'build-'));
    const publicDir = path.join(stage, 'assets');
    for (const file of files) {
      const dest = path.join(publicDir, file);
      fs.mkdirSync(path.dirname(dest), {recursive:true});
      fs.copyFileSync(path.join('public', file), dest, fs.constants.COPYFILE_EXCL);
    }
    const {bundle} = fromCLI('@remotion/bundler');
    await bundle({entryPoint:path.resolve('src/index.ts'), outDir:path.join(stage,'bundle'), publicDir, enableCaching:false});
    const output = path.join(stage, 'bundle');
    fs.writeFileSync(path.join(output, '.digest'), verify(output), {flag:'wx'});
    fs.renameSync(output, cache);
    fs.rmSync(publicDir, {recursive:true});
    fs.rmdirSync(stage);
  } else {
    if (!fs.lstatSync(cache).isDirectory() || !fs.existsSync(path.join(cache,'index.html')) || verify(cache) !== fs.readFileSync(path.join(cache,'.digest'),'utf8')) throw Error('Arsipkan cache rusak: ' + cache);
    console.log('Pakai ulang bundle:', cache);
  }
  fs.symlinkSync(cache, serveUrl, 'junction');
}

async function inspect() {
  serveUrl = fs.realpathSync(serveUrl);
  const {openBrowser, selectComposition, renderStill} = fromCLI('@remotion/renderer');
  const browserExecutable = process.env.REMOTION_BROWSER_PATH;
  if (!browserExecutable || !fs.existsSync(browserExecutable)) throw Error('Periksa REMOTION_BROWSER_PATH');
  const options = {browserExecutable, chromiumOptions:{gl:'swangle'}};
  const browser = await openBrowser('chrome', options);
  try {
    const common = {...options, serveUrl, puppeteerInstance:browser, timeoutInMilliseconds:120000};
    const composition = await selectComposition({...common, id:'Quiz'});
    const {fps, durationInFrames:frames, props} = composition;
    const {countdown, scenes, taps} = props;
    if (fps !== 30 || scenes.length !== 7 || scenes[6].end !== frames || countdown.length !== 3 ||
        countdown.some((f,i) => scenes[4].from - f !== (3-i)*fps) || countdown[0] < scenes[3].from + 2*fps) throw Error('Timeline 3–2–1 tidak valid');
    const samples = [scenes[0].end-9, scenes[1].end-9, scenes[2].end-9, countdown[0]-10,
      ...countdown.map(f => f+15), ...taps.map(f => f+3), frames-24];
    if (samples.some((f,i) => !Number.isInteger(f) || f < 0 || f >= frames || (i && f <= samples[i-1]))) throw Error('Periksa frame preview dan waktu CTA');
    fs.writeFileSync(path.join(dir,'timing.json'), JSON.stringify({...props, fps, frames, samples, bundle:path.basename(serveUrl), remotion:require('remotion').VERSION}, null, 2), {flag:'wx'});
    if (action === 'render') return;
    for (const frame of new Set(requested.length ? requested.map(Number) : samples)) {
      if (!Number.isInteger(frame) || frame < 0 || frame >= frames) throw Error(`Frame tidak valid: ${frame}`);
      await renderStill({...common, composition, frame, scale:0.3, imageFormat:'png', output:path.join(dir, `frame-${frame}.png`)});
    }
  } finally {
    await browser.close({silent:true});
  }
}

(action === 'bundle' ? prepare() : inspect()).catch(e => {console.error(e); process.exitCode = 1;});
