#!/usr/bin/env node
// Drives the running Šapko frontend (http://localhost:4200) in headless system Chrome.
// Reads one command per line from stdin (pipe a heredoc). See SKILL.md for the command list.
// Screenshots and generated test photos go to ./shots next to this file.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BASE = process.env.SAPKO_WEB || 'http://localhost:4200';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

// ---- test photos: solid colour PNGs with a dark band, so each one is recognisable ----
function crc32(buf) {
  let crc = 0xffffffff;
  for (const b of buf) {
    let c = (crc ^ b) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function writePng(file, [r, g, b], w = 480, h = 360) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    const band = y > h / 3 && y < (2 * h) / 3;
    for (let x = 0; x < w; x++) {
      const o = y * (w * 3 + 1) + 1 + x * 3;
      raw[o] = band ? r >> 1 : r; raw[o + 1] = band ? g >> 1 : g; raw[o + 2] = band ? b >> 1 : b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw)), pngChunk('IEND', Buffer.alloc(0)),
  ]));
  return file;
}
const COLOURS = [[220, 60, 60], [60, 180, 90], [60, 90, 220], [230, 170, 40], [150, 70, 200], [40, 170, 190]];
const testPhotos = (n) =>
  COLOURS.slice(0, n).map((c, i) => writePng(path.join(SHOTS, `test-photo-${i + 1}.png`), c));

// Zoneless Angular renders a tick after an event; give it a moment before reading the DOM.
const settle = (page) => page.waitForTimeout(250);

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  // SAPKO_VIEWPORT=390x844 for a phone; default is a desktop window.
  const viewport = process.env.SAPKO_VIEWPORT || '1280x900';
  const [width, height] = viewport.split('x').map(Number);
  if (!(width > 0 && height > 0)) {
    console.error(`SAPKO_VIEWPORT must look like 390x844, got "${viewport}"`);
    process.exit(2);
  }
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  // Every response URL, so `waitresp` also sees one that arrived during the previous command.
  const responses = [];
  page.on('response', (r) => responses.push(r.url()));
  let mark = 0;
  const vars = {};
  const sub = (s) => s.replace(/\$\{(\w+)\}/g, (_, k) => vars[k] ?? '');

  const commands = {
    // nav <path or url>
    nav: async (u) => { await page.goto(u.startsWith('http') ? u : BASE + u); await page.waitForLoadState('networkidle').catch(() => {}); },
    // register  -> fresh user (email printed, stored in ${email}); ends logged in on /
    register: async () => {
      vars.email = `agent-${Date.now()}@example.com`;
      vars.password = 'Test1234!agent';
      await commands.nav('/registracija');
      await page.locator('input[type=email]').fill(vars.email);
      await page.locator('input[autocomplete=name]').fill('Agent Tester');
      await page.locator('input[autocomplete=address-level2]').fill('Beograd');
      await page.locator('input[type=tel]').fill('064 123 4567');
      await page.locator('input[type=password]').fill(vars.password);
      // The privacy policy checkbox (required since /privatnost); absent on older builds.
      const privacy = page.locator('input[type=checkbox]');
      if (await privacy.count()) await privacy.first().check();
      await page.locator('button[type=submit]').click();
      await page.waitForURL((u) => !u.pathname.startsWith('/registracija'), { timeout: 15000 });
      return `registered ${vars.email} / ${vars.password}`;
    },
    // login <email> <password>
    login: async (a) => {
      const [email, password] = a.split(/\s+/);
      await commands.nav('/prijava');
      await page.locator('input[type=email]').fill(email);
      await page.locator('input[type=password]').fill(password);
      await page.locator('button[type=submit]').click();
      await page.waitForURL((u) => !u.pathname.startsWith('/prijava'), { timeout: 15000 });
    },
    click: async (sel) => { await page.locator(sel).first().click(); await settle(page); },
    // fill <selector> | <text>     (text may be empty or spaces)
    fill: async (a) => { const [sel, text] = splitBar(a); await page.locator(sel).first().fill(text); },
    select: async (a) => { const [sel, v] = splitBar(a); await page.locator(sel).first().selectOption(v); await settle(page); },
    check: async (sel) => { await page.locator(sel).first().check(); },
    // upload <file-input selector> | <n test photos (1-6)>
    upload: async (a) => { const [sel, n] = splitBar(a); await page.locator(sel).first().setInputFiles(testPhotos(Number(n) || 3)); await settle(page); },
    // mapclick [x y]  -> clicks the Leaflet map picker (default 200,120 inside it)
    mapclick: async (a) => {
      const [x, y] = (a || '200 120').split(/\s+/).map(Number);
      const map = page.locator('.map-picker__map');
      await map.scrollIntoViewIfNeeded();
      await page.waitForTimeout(800);
      await map.click({ position: { x, y } });
      await settle(page);
    },
    wait: async (sel) => { await page.locator(sel).first().waitFor({ timeout: 15000 }); },
    waiturl: async (re) => { await page.waitForURL(new RegExp(re), { timeout: 30000 }); return page.url(); },
    // waitresp <url substring>  -> a response whose URL contains it, received since the previous
    // command started (or waits up to 15 s for one); prints the URL
    waitresp: async (s) => {
      const seen = responses.slice(mark).find((u) => u.includes(s));
      return seen ?? (await page.waitForResponse((r) => r.url().includes(s), { timeout: 15000 })).url();
    },
    url: async () => page.url(),
    // set <name> <js expression evaluated in node with `url` in scope>, e.g. set id url.split('/').pop()
    set: async (a) => { const [k, ...rest] = a.split(' '); const url = page.url(); vars[k] = String(eval(rest.join(' '))); return `${k}=${vars[k]}`; },
    text: async (sel) => (await page.locator(sel).allInnerTexts()).join(' | '),
    count: async (sel) => String(await page.locator(sel).count()),
    attr: async (a) => { const [sel, name] = splitBar(a); return (await page.locator(sel).first().getAttribute(name)) ?? '(none)'; },
    eval: async (js) => JSON.stringify(await page.evaluate(js)),
    sleep: async (ms) => { await page.waitForTimeout(Number(ms)); },
    shot: async (name) => { const f = path.join(SHOTS, `${name || 'shot'}.png`); await page.screenshot({ path: f }); return f; },
    fullshot: async (name) => { const f = path.join(SHOTS, `${name || 'shot'}.png`); await page.screenshot({ path: f, fullPage: true }); return f; },
    errors: async () => (errors.length ? errors.join('\n') : '(no console errors)'),
  };
  function splitBar(a) { const i = a.indexOf('|'); return i < 0 ? [a.trim(), ''] : [a.slice(0, i).trim(), a.slice(i + 1).replace(/^ /, '')]; }

  // Only leading whitespace is trimmed: `fill #title |    ` must keep its trailing spaces.
  const lines = fs.readFileSync(0, 'utf8').split(/\r?\n/).map((l) => l.trimStart()).filter((l) => l.trim() && !l.startsWith('#'));
  let failed = false;
  for (const line of lines) {
    const [cmd, ...rest] = line.split(' ');
    const fn = commands[cmd.trim().toLowerCase()];
    if (!fn) { console.log(`?? unknown command: ${cmd}`); failed = true; break; }
    if (cmd.trim().toLowerCase() !== 'waitresp') mark = responses.length;
    try {
      const arg = sub(rest.join(' '));
      // Trailing spaces only matter as fill text; selectors and other args are trimmed.
      const out = await fn(cmd.trim().toLowerCase() === 'fill' ? arg : arg.trimEnd());
      console.log(`> ${line}${out ? `\n  ${out}` : ''}`);
    } catch (e) {
      console.log(`> ${line}\n  ERROR ${e.message.split('\n')[0]}`);
      await page.screenshot({ path: path.join(SHOTS, 'error.png') }).catch(() => {});
      failed = true;
      break;
    }
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
