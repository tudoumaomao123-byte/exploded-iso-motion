#!/usr/bin/env node
/**
 * Zero-dependency deterministic renderer for exploded-iso-motion HTML scenes.
 * Uses local Chrome/Chromium over Chrome DevTools Protocol (Node 22+ built-in WebSocket)
 * + ffmpeg to export crisp 60fps MP4, looping GIF, keyframe stills, and 5x4 contact sheets.
 *
 * Usage:
 *   node render.mjs scene.html --out out.mp4
 *   node render.mjs scene.html --out out.mp4 --stills 0,1.2,1.8,2.2,4.0,6.4 --sheet qa.png
 *   node render.mjs scene.html --out preview.mp4 --preview
 *   node render.mjs scene.html --out out.mp4 --gif out.gif --palette cobalt-butter --width 1080 --height 1440
 *   node render.mjs scene.html --stills 0,1.5,4.0 --stills-dir stills/   (stills only, no MP4)
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

function parseArgs(argv) {
  const args = {
    input: null,
    out: null,
    gif: null,
    sheet: null,
    stills: null,
    stillsDir: null,
    width: 1080,
    height: 1080,
    fps: 60,
    duration: null,
    supersample: 2,
    crf: 15,
    style: null,
    palette: null,
    shadow: null,
    slab: null,
    frameStyle: null,
    backdrop: null,
    noFrame: false,
    noGuides: false,
    noAudio: false,
    soundStyle: null,
    aliveSfx: null,
    audioVol: null,
    wav: null,
    preview: false,
    chrome: process.env.CHROME_PATH || null,
    ffmpeg: process.env.FFMPEG || 'ffmpeg',
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--') && !args.input) { args.input = a; continue; }
    const next = () => {
      if (a.includes('=')) return a.slice(a.indexOf('=') + 1);
      return argv[++i];
    };
    const key = a.includes('=') ? a.slice(0, a.indexOf('=')) : a;
    if (key === '--out') args.out = next();
    else if (key === '--gif') args.gif = next();
    else if (key === '--sheet') args.sheet = next();
    else if (key === '--stills') args.stills = next();
    else if (key === '--stills-dir') args.stillsDir = next();
    else if (key === '--width' || key === '--w') args.width = parseInt(next(), 10);
    else if (key === '--height' || key === '--h') args.height = parseInt(next(), 10);
    else if (key === '--size') { const s = parseInt(next(), 10); args.width = s; args.height = s; }
    else if (key === '--fps') args.fps = parseInt(next(), 10);
    else if (key === '--duration') args.duration = parseFloat(next());
    else if (key === '--supersample' || key === '--ss') args.supersample = parseFloat(next());
    else if (key === '--crf') args.crf = parseInt(next(), 10);
    else if (key === '--style') args.style = next();
    else if (key === '--palette') args.palette = next();
    else if (key === '--shadow') args.shadow = next();
    else if (key === '--slab') args.slab = next();
    else if (key === '--frame-style') args.frameStyle = next();
    else if (key === '--backdrop') args.backdrop = next();
    else if (key === '--no-frame') args.noFrame = true;
    else if (key === '--no-guides') args.noGuides = true;
    else if (key === '--no-audio') args.noAudio = true;
    else if (key === '--sound-style') args.soundStyle = next();
    else if (key === '--alive-sfx') args.aliveSfx = next();
    else if (key === '--audio-vol') args.audioVol = parseFloat(next());
    else if (key === '--wav') args.wav = next();
    else if (key === '--preview') args.preview = true;
    else if (key === '--chrome') args.chrome = next();
    else if (key === '--ffmpeg') args.ffmpeg = next();
    else if (key === '--help') { printHelp(); process.exit(0); }
    else { console.error(`Unknown arg: ${a}`); process.exit(1); }
  }
  if (args.preview) {
    args.width = 540;
    args.height = 540;
    args.fps = 30;
    args.supersample = 1;
    args.crf = 20;
  }
  if (!args.input) { printHelp(); process.exit(1); }
  if (!args.out && !args.stills && !args.sheet && !args.wav) {
    args.out = path.join(path.dirname(args.input), path.basename(args.input, '.html') + '.mp4');
  }
  return args;
}

function printHelp() {
  console.log(`Usage: node render.mjs <scene.html> [options]
  --out <file.mp4>          Output H.264 MP4 path
  --gif <file.gif>          Also encode optimized looping GIF (requires --out or creates temp)
  --sheet <file.png>        Also save 5x4 contact sheet with timestamps
  --stills <t1,t2,...>      Save PNG stills at exact times (seconds)
  --stills-dir <dir>        Directory for --stills (default: ./stills)
  --size <px>               Square output size (default: 1080)
  --width <px> --height <px> Custom dimensions (e.g. 1080x1440 for 3:4 XHS, 1920x1080 for 16:9)
  --fps <n>                 Frame rate (default: 60)
  --duration <sec>          Override loop duration (default: scene duration, 7.0s)
  --supersample <n>         Canvas supersampling factor (default: 2 for crisp antialiased lines)
  --style <preset>          Visual style preset: monograph (default), blueprint, cyber-terminal, risograph, clay-minimal, retro-mac
  --palette <name>          Override palette (sage-vermilion, cobalt-butter, sky-terracotta, oat-lavender, blueprint-ink, blueprint-cyan, obsidian-lime, riso-coral, clay-nordic, playdate-ink)
  --shadow <style>          Shadow style: dots (default), crosshatch, dither, solid
  --slab <style>            Plinth surface: crosshair (default), grid, plain
  --frame-style <style>     Frame chrome: monograph, cad, terminal, riso, mac, none
  --backdrop <style>        Backdrop texture: dots, cad-grid, crosses, grain, mac-desktop, clean
  --no-frame                Hide editorial frame chrome (bare backdrop)
  --no-guides               Hide dashed explosion alignment guide lines
  --no-audio                Render silent MP4 without synthesized procedural SFX
  --sound-style <profile>   Acoustic style: auto (default), tactile, drafting, cyber, analog, ceramic, retro-1bit
  --alive-sfx <theme>       Alive micro-story SFX: auto (default), fizz, brew, boombox, arcade, chime, mechanical, none
  --audio-vol <0..1.5>      Master SFX volume multiplier (default: 1.0)
  --wav <file.wav>          Also save uncompressed 48kHz stereo PCM WAV soundtrack
  --preview                 Fast 540x540 @ 30fps preview (~2s render)
  --chrome <path>           Path to Chrome/Chromium binary`);
}

function findChrome(explicit) {
  const candidates = [];
  if (explicit) candidates.push(explicit);
  candidates.push(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  );
  // Scan Playwright Chromium cache if present
  const pwRoots = [
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright'),
    path.join(os.homedir(), '.cache', 'ms-playwright'),
  ];
  for (const root of pwRoots) {
    if (!fs.existsSync(root)) continue;
    const dirs = fs.readdirSync(root).filter(d => d.startsWith('chromium-')).sort().reverse();
    for (const d of dirs) {
      candidates.push(
        path.join(root, d, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
        path.join(root, d, 'chrome-mac-arm64', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
        path.join(root, d, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
        path.join(root, d, 'chrome-linux', 'chrome')
      );
    }
  }
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  throw new Error('Chrome/Chromium not found. Install Google Chrome or pass --chrome /path/to/chrome.');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = decodeURIComponent(cleanUrl).replace(/^\/+/, '');
      const full = path.resolve(rootDir, rel);
      if (!full.startsWith(rootDir) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404); res.end('Not found'); return;
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

async function launchChromeCDP(chromePath, width, height) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iso-cdp-'));
  const proc = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--hide-scrollbars',
    '--mute-audio',
    `--window-size=${width},${height}`,
    `--user-data-dir=${userDataDir}`,
    '--remote-debugging-port=0',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error(`Chrome CDP startup timed out.\n${stderr}`)), 15000);
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', (code) => { clearTimeout(timer); reject(new Error(`Chrome exited (${code}).\n${stderr}`)); });
  });

  // Discover page target
  const httpBase = wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '');
  const targets = await (await fetch(`${httpBase}/json/list`)).json();
  const pageTarget = targets.find(t => t.type === 'page') || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) throw new Error('No page target found in Chrome CDP');

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  const listeners = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method && listeners.has(msg.method)) {
      for (const fn of listeners.get(msg.method)) fn(msg.params);
    }
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const once = (method, fn) => {
    if (!listeners.has(method)) listeners.set(method, []);
    const wrap = (p) => {
      listeners.set(method, listeners.get(method).filter(x => x !== wrap));
      fn(p);
    };
    listeners.get(method).push(wrap);
  };

  async function close() {
    try { ws.close(); } catch {}
    try { proc.kill('SIGTERM'); } catch {}
    await new Promise(r => setTimeout(r, 150));
    try { proc.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }

  return { send, once, close };
}

function runFfmpeg(ffmpegBin, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(ffmpegBin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', d => err += d.toString());
    p.on('exit', code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}:\n${err}`)));
  });
}

async function main() {
  if (typeof WebSocket === 'undefined') {
    throw new Error('Node 22+ is required (built-in WebSocket not found).');
  }
  const args = parseArgs(process.argv);
  const inputAbs = path.resolve(args.input);
  if (!fs.existsSync(inputAbs)) throw new Error(`Scene file not found: ${inputAbs}`);

  // Serve parent directory so relative ../templates/iso-engine.js resolves cleanly
  const serveRoot = path.dirname(path.dirname(inputAbs));
  const relPath = path.relative(serveRoot, inputAbs).split(path.sep).map(encodeURIComponent).join('/');
  const chromePath = findChrome(args.chrome);

  const { server, port } = await startStaticServer(serveRoot);
  const cdp = await launchChromeCDP(chromePath, args.width, args.height);

  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: args.width,
      height: args.height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const qs = new URLSearchParams({
      render: '1',
      w: String(args.width),
      h: String(args.height),
      ss: String(args.supersample),
      fps: String(args.fps),
    });
    if (args.duration) qs.set('duration', String(args.duration));
    if (args.style) qs.set('style', args.style);
    if (args.palette) qs.set('palette', args.palette);
    if (args.shadow) qs.set('shadow', args.shadow);
    if (args.slab) qs.set('slab', args.slab);
    if (args.frameStyle) qs.set('frameStyle', args.frameStyle);
    if (args.backdrop) qs.set('backdrop', args.backdrop);
    if (args.noFrame) qs.set('frame', '0');
    if (args.noGuides) qs.set('guides', '0');
    if (args.soundStyle) qs.set('soundStyle', args.soundStyle);
    if (args.aliveSfx) qs.set('aliveSfx', args.aliveSfx);
    if (args.audioVol != null && !Number.isNaN(args.audioVol)) qs.set('audioVol', String(args.audioVol));

    const url = `http://127.0.0.1:${port}/${relPath}?${qs.toString()}`;
    const loaded = new Promise(r => cdp.once('Page.loadEventFired', r));
    await cdp.send('Page.navigate', { url });
    await loaded;

    // Wait for __ISO_RENDER__.ready
    const metaRes = await cdp.send('Runtime.evaluate', {
      expression: `new Promise((res, rej) => {
        const deadline = Date.now() + 8000;
        const check = () => {
          if (window.__ISO_RENDER__ && window.__ISO_RENDER__.ready) return res(JSON.stringify(window.__ISO_RENDER__.getMeta()));
          if (Date.now() > deadline) return rej('__ISO_RENDER__ not ready');
          setTimeout(check, 25);
        };
        check();
      })`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (metaRes.exceptionDetails) {
      throw new Error(`Scene failed to initialize: ${JSON.stringify(metaRes.exceptionDetails.exception?.description || metaRes.exceptionDetails)}`);
    }
    const meta = JSON.parse(metaRes.result.value);
    const duration = args.duration || meta.duration || 7.0;
    const totalFrames = Math.round(duration * args.fps);

    // Helper: capture raw PNG Buffer from supersampled canvas (fast!)
    async function captureFrame(t) {
      const r = await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          const st = window.__ISO_RENDER__.setTime(${t.toFixed(6)});
          const c = document.getElementById('iso-canvas');
          return c.toDataURL('image/png').slice(22);
        })()`,
        returnByValue: true,
      });
      if (r.exceptionDetails) {
        throw new Error(`Render error at t=${t}: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
      }
      return Buffer.from(r.result.value, 'base64');
    }

    // 1. Optional exact stills
    if (args.stills) {
      const dir = path.resolve(args.stillsDir || path.join(path.dirname(args.out || inputAbs), 'stills'));
      fs.mkdirSync(dir, { recursive: true });
      const times = args.stills.split(',').map(s => parseFloat(s.trim())).filter(n => !Number.isNaN(n));
      for (let i = 0; i < times.length; i++) {
        const t = times[i];
        const buf = await captureFrame(t);
        const outFile = path.join(dir, `still_${String(i).padStart(2, '0')}_${t.toFixed(2)}s.png`);
        if (args.supersample > 1) {
          const tmp = outFile + '.tmp.png';
          fs.writeFileSync(tmp, buf);
          await runFfmpeg(args.ffmpeg, ['-y', '-v', 'error', '-i', tmp, '-vf', `scale=${args.width}:${args.height}:flags=lanczos`, outFile]);
          fs.unlinkSync(tmp);
        } else {
          fs.writeFileSync(outFile, buf);
        }
        console.log(`Saved still: ${outFile}`);
      }
    }

    // 1b. Procedural 48kHz stereo SFX synthesis (single source of truth with browser Web Audio!)
    let mp4Path = args.out ? path.resolve(args.out) : null;
    let wavPath = null;
    let tmpWavPath = null;
    let audioInfo = null;
    if ((mp4Path || args.wav) && !args.noAudio) {
      const aRes = await cdp.send('Runtime.evaluate', {
        expression: `(() => {
          if (!window.__ISO_RENDER__ || !window.__ISO_RENDER__.renderAudioWav) return null;
          return JSON.stringify(window.__ISO_RENDER__.renderAudioWav({ sampleRate: 48000 }));
        })()`,
        returnByValue: true,
      });
      if (aRes.exceptionDetails) {
        throw new Error(`Audio synthesis error: ${aRes.exceptionDetails.exception?.description || aRes.exceptionDetails.text}`);
      }
      if (aRes.result.value) {
        const parsed = JSON.parse(aRes.result.value);
        const wavBuf = Buffer.from(parsed.wavBase64, 'base64');
        audioInfo = parsed;
        if (args.wav) {
          wavPath = path.resolve(args.wav);
          fs.mkdirSync(path.dirname(wavPath), { recursive: true });
          fs.writeFileSync(wavPath, wavBuf);
          console.log(`Saved WAV: ${wavPath} (${(wavBuf.length / 1024).toFixed(0)} KB, ${parsed.audioStyle}/${parsed.aliveSfx}, peak ${parsed.peakDb} dBFS)`);
        } else {
          tmpWavPath = path.join(os.tmpdir(), `iso-sfx-${process.pid}-${Date.now()}.wav`);
          fs.writeFileSync(tmpWavPath, wavBuf);
          wavPath = tmpWavPath;
        }
      }
    }

    // 2. Main MP4 export (video + synchronized AAC stereo SFX)
    if (mp4Path) {
      fs.mkdirSync(path.dirname(mp4Path), { recursive: true });
      const t0 = Date.now();
      const vfParts = [];
      if (args.supersample > 1) vfParts.push(`scale=${args.width}:${args.height}:flags=lanczos`);
      // Ensure even dimensions for yuv420p
      vfParts.push('pad=ceil(iw/2)*2:ceil(ih/2)*2');

      const ffArgs = [
        '-y', '-v', 'error',
        '-f', 'image2pipe',
        '-vcodec', 'png',
        '-r', String(args.fps),
        '-i', '-',
      ];
      if (wavPath) ffArgs.push('-i', wavPath);
      ffArgs.push(
        '-vf', vfParts.join(','),
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', String(args.crf),
        '-pix_fmt', 'yuv420p',
      );
      if (wavPath) {
        ffArgs.push(
          '-map', '0:v:0',
          '-map', '1:a:0',
          '-c:a', 'aac',
          '-b:a', '192k',
          '-ar', '48000',
          '-ac', '2',
          '-shortest',
        );
      }
      ffArgs.push('-movflags', '+faststart', mp4Path);

      const ff = spawn(args.ffmpeg, ffArgs, { stdio: ['pipe', 'ignore', 'pipe'] });

      let ffErr = '';
      ff.stderr.on('data', d => ffErr += d.toString());

      for (let f = 0; f < totalFrames; f++) {
        // Use f / fps so frame 0..N-1 loops seamlessly back to frame 0 at f = N
        const t = f / args.fps;
        const buf = await captureFrame(t);
        if (!ff.stdin.write(buf)) {
          await new Promise(r => ff.stdin.once('drain', r));
        }
        if ((f + 1) % 60 === 0 || f === totalFrames - 1) {
          const pct = Math.round(((f + 1) / totalFrames) * 100);
          const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
          process.stdout.write(`\rRendering ${meta.title}: ${f + 1}/${totalFrames} (${pct}%) [${elapsed}s]`);
        }
      }
      ff.stdin.end();
      await new Promise((res, rej) => ff.on('exit', c => c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}:\n${ffErr}`))));
      const sizeKB = (fs.statSync(mp4Path).size / 1024).toFixed(0);
      const audioTag = audioInfo ? `, SFX ${audioInfo.audioStyle}/${audioInfo.aliveSfx} (${audioInfo.peakDb} dBFS)` : ', silent';
      console.log(`\nSaved MP4: ${mp4Path} (${sizeKB} KB, ${args.width}x${args.height} @ ${args.fps}fps, ${duration.toFixed(2)}s${audioTag})`);
    }
    if (tmpWavPath) {
      try { fs.unlinkSync(tmpWavPath); } catch {}
    }

    // 3. Optional 5x4 contact sheet (from decoded MP4 if rendered, else directly captured)
    if (args.sheet) {
      const sheetAbs = path.resolve(args.sheet);
      fs.mkdirSync(path.dirname(sheetAbs), { recursive: true });
      if (mp4Path && fs.existsSync(mp4Path)) {
        const sampleFps = (20.0 / duration).toFixed(6);
        await runFfmpeg(args.ffmpeg, [
          '-y', '-v', 'error', '-i', mp4Path,
          '-vf', `fps=${sampleFps},scale=360:-2,drawtext=text='%{pts\\:hms}':x=6:y=6:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.65,tile=5x4`,
          '-frames:v', '1', sheetAbs,
        ]);
      } else {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iso-sheet-'));
        for (let i = 0; i < 20; i++) {
          const t = (i / 20) * duration;
          fs.writeFileSync(path.join(tmpDir, `f_${String(i).padStart(2, '0')}.png`), await captureFrame(t));
        }
        await runFfmpeg(args.ffmpeg, [
          '-y', '-v', 'error', '-i', path.join(tmpDir, 'f_%02d.png'),
          '-vf', 'scale=360:-2,tile=5x4', '-frames:v', '1', sheetAbs,
        ]);
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
      console.log(`Saved contact sheet: ${sheetAbs}`);
    }

    // 4. Optional looping GIF
    if (args.gif && mp4Path && fs.existsSync(args.gif ? mp4Path : '')) {
      const gifAbs = path.resolve(args.gif);
      fs.mkdirSync(path.dirname(gifAbs), { recursive: true });
      const gifW = Math.min(args.width, 540);
      await runFfmpeg(args.ffmpeg, [
        '-y', '-v', 'error', '-i', mp4Path,
        '-vf', `fps=30,scale=${gifW}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=64:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=2`,
        '-loop', '0', gifAbs,
      ]);
      const sizeKB = (fs.statSync(gifAbs).size / 1024).toFixed(0);
      console.log(`Saved GIF: ${gifAbs} (${sizeKB} KB)`);
    }
  } finally {
    await cdp.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('\nERROR:', err.message);
  process.exit(1);
});
