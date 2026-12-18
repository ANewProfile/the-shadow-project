'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const ejs = require('ejs');
const { readForm, validate, buildLetter } = require('../src/letters');
const { PARAGRAPHS } = require('../src/prompts');
const { openDb, makeStore } = require('../src/db');

const long = 'This is a sufficiently long paragraph for testing purposes.';
function goodBody(extra = {}) {
  return {
    name: 'Ada Lovelace', jobTitle: 'Engineer', field: 'engineering',
    greetingChoice: 'students', signoffChoice: 'sincerely',
    p_intro: long, p_day: long, p_path: long, p_advice: long, ...extra,
  };
}

test('valid form produces a record with greeting and sign-off', () => {
  const { errors, data } = validate(readForm(goodBody()));
  assert.deepEqual(errors, {});
  assert.equal(data.greeting, 'Dear students,');
  assert.equal(data.signoff, 'Sincerely,');
});

test('"future" greeting uses the field', () => {
  const { data } = validate(readForm(goodBody({ greetingChoice: 'future' })));
  assert.equal(data.greeting, 'Dear future engineers,');
});

test('custom greeting and sign-off get a trailing comma', () => {
  const { data } = validate(readForm(goodBody({
    greetingChoice: 'custom', greetingCustom: 'Hello curious minds',
    signoffChoice: 'custom', signoffCustom: 'Cheering you on',
  })));
  assert.equal(data.greeting, 'Hello curious minds,');
  assert.equal(data.signoff, 'Cheering you on,');
});

test('letter skips empty optional paragraphs and keeps order', () => {
  const { data } = validate(readForm(goodBody({ p_skills: 'Skill paragraph.', p_best: '   ' })));
  const letter = buildLetter(data);
  assert.equal(letter.paragraphs.length, 5);
  assert.equal(letter.paragraphs[3], 'Skill paragraph.'); // after intro, day, path; before advice
  assert.equal(letter.paragraphs[4], long);
  assert.equal(letter.name, 'Ada Lovelace');
});

test('missing required fields produce errors', () => {
  const { errors, data } = validate(readForm({}));
  assert.equal(data, null);
  for (const k of ['name', 'jobTitle', 'field', 'p_intro', 'p_day', 'p_path', 'p_advice']) assert.ok(errors[k], k);
  assert.equal(errors.p_best, undefined);
});

test('length limits, bad field and bad years are rejected', () => {
  const max = PARAGRAPHS.find((p) => p.key === 'best').max;
  const { errors } = validate(readForm(goodBody({
    name: 'x'.repeat(500), field: 'nonsense', years: '-3', p_best: 'y'.repeat(max + 1),
  })));
  assert.ok(errors.name && errors.field && errors.years && errors.p_best);
});

test('non-string body values are ignored safely', () => {
  const v = readForm({ name: ['a', 'b'], p_intro: { x: 1 } });
  assert.equal(v.name, '');
  assert.equal(v.p_intro, '');
});

test('letter template escapes HTML in user content', async () => {
  const evil = '<script>alert(1)</script>';
  const html = await ejs.renderFile(path.join(__dirname, '..', 'views', 'partials', 'letter.ejs'), {
    letter: { greeting: 'Dear students,', paragraphs: [evil], signoff: 'Best,', name: evil, jobTitle: '<b>x</b>', organization: '"><img src=x>' },
  });
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('<b>x'));
  assert.ok(html.includes('&lt;script&gt;'));
});

test('store: insert, fetch, filter and search', () => {
  const store = makeStore(openDb(':memory:'));
  const { data } = validate(readForm(goodBody({ p_best: '100% joy_ful' })));
  const id = store.insertLetter(data);
  assert.equal(store.getLetter(id).name, 'Ada Lovelace');
  assert.equal(store.getLetter('abc'), null);
  assert.equal(store.listLetters({ field: 'engineering' }).length, 1);
  assert.equal(store.listLetters({ field: 'healthcare' }).length, 0);
  assert.equal(store.listLetters({ q: 'lovelace' }).length, 1);
  assert.equal(store.listLetters({ q: '100%' }).length, 1);
  assert.equal(store.listLetters({ q: '%' }).length, 1); // literal % exists
  assert.equal(store.listLetters({ q: 'zzz' }).length, 0);
});

// ---- Sample letters ----
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const os = require('node:os');

test('store: user submissions are never samples; seed flag is explicit', () => {
  const store = makeStore(openDb(':memory:'));
  const { data } = validate(readForm(goodBody()));
  const real = store.insertLetter({ ...data, sample: true }); // a stray "sample" field is ignored
  const samp = store.insertLetter(data, 'published', { sample: true });
  assert.equal(store.getLetter(real).sample, false);
  assert.equal(store.getLetter(samp).sample, true);
  assert.deepEqual(store.counts(), { real: 1, sample: 1 });
  assert.equal(store.count(), 2);
});

test('store: featured letter prefers real over sample, falls back to sample', () => {
  const store = makeStore(openDb(':memory:'));
  assert.equal(store.featuredLetter(), null);
  const { data } = validate(readForm(goodBody()));
  const s = store.insertLetter(data, 'published', { sample: true });
  assert.equal(store.featuredLetter().id, s);
  const r = store.insertLetter(data);
  store.insertLetter(data, 'published', { sample: true });
  assert.equal(store.featuredLetter().id, r);
});

test('store: relatedLetters stays in field and excludes the current letter', () => {
  const store = makeStore(openDb(':memory:'));
  const eng = validate(readForm(goodBody())).data;
  const med = validate(readForm(goodBody({ field: 'healthcare' }))).data;
  const ids = [1, 2, 3, 4, 5].map(() => store.insertLetter(eng));
  store.insertLetter(med);
  const rel = store.relatedLetters('engineering', ids[0], 3);
  assert.equal(rel.length, 3);
  assert.ok(rel.every((l) => l.field === 'engineering' && l.id !== ids[0]));
  assert.equal(store.relatedLetters('healthcare', 6).length, 0);
});

test('migration: an old database without the sample column is upgraded, and seeding flags old seed rows', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shadow-')), 'old.db');
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE letters (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, job_title TEXT NOT NULL, field TEXT NOT NULL,
    organization TEXT NOT NULL DEFAULT '', years INTEGER, greeting TEXT NOT NULL, signoff TEXT NOT NULL,
    paragraphs TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'published', created_at TEXT NOT NULL DEFAULT (datetime('now')));`);
  const ins = old.prepare(`INSERT INTO letters (name, job_title, field, greeting, signoff, paragraphs) VALUES (?, ?, ?, 'Hi,', 'Best,', '{}')`);
  ins.run('Maria Alvarez', 'Civil Engineer', 'engineering');
  ins.run('Ada Lovelace', 'Engineer', 'engineering');
  old.close();

  const store = makeStore(openDb(file));
  assert.deepEqual(store.counts(), { real: 2, sample: 0 });
  const { seed, samples } = require('../scripts/seed');
  const first = seed(store);
  assert.equal(first.flagged, 1);
  assert.equal(first.added, samples.length - 1);
  assert.equal(store.getLetter(1).sample, true);
  assert.equal(store.getLetter(2).sample, false);
  assert.deepEqual(seed(store), { added: 0, flagged: 0 }); // idempotent
  openDb(file); // reopening an already-migrated DB is harmless
});

test('excerpt cuts at a word boundary and adds an ellipsis only when cut', () => {
  const { excerpt } = require('../src/letters');
  assert.equal(excerpt('Short text.', 200), 'Short text.');
  const out = excerpt('word '.repeat(100), 50);
  assert.ok(out.endsWith('\u2026') && out.length <= 51);
  assert.ok(!/\s\u2026$/.test(out));
});

// ---- HTTP ----
const http = require('node:http');
const { createApp } = require('../src/app');

async function withServer(fn) {
  const store = makeStore(openDb(':memory:'));
  const server = http.createServer(createApp(store)).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await fn(base, store); } finally { server.close(); }
}

test('http: letter page has one h1, a sample note, and related letters', async () => {
  await withServer(async (base, store) => {
    const { data } = validate(readForm(goodBody()));
    const a = store.insertLetter(data, 'published', { sample: true });
    store.insertLetter({ ...data, name: 'Grace Hopper' });
    const html = await (await fetch(`${base}/letters/${a}`)).text();
    assert.equal((html.match(/<h1/g) || []).length, 1);
    assert.match(html, /A letter from Ada, Engineer/);
    assert.match(html, /The writer is not a real person/);
    assert.match(html, /More letters from Engineering/);
    assert.match(html, /\/letters\/2/);
    const real = await (await fetch(`${base}/letters/2`)).text();
    assert.doesNotMatch(real, /not a real person/);
    assert.match(await (await fetch(`${base}/letters`)).text(), /Sample letter/);
  });
});

test('http: submit stores a real letter; thank-you needs the cookie from that submit', async () => {
  await withServer(async (base, store) => {
    const body = new URLSearchParams({ ...goodBody(), sample: '1' });
    const res = await fetch(`${base}/write/submit`, { method: 'POST', body, redirect: 'manual' });
    assert.equal(res.status, 303);
    assert.equal(store.getLetter(1).sample, false);
    const cookie = res.headers.get('set-cookie').split(';')[0];
    const ok = await fetch(res.headers.get('location').replace(/^/, base), { headers: { cookie } });
    assert.equal(ok.status, 200);
    const direct = await fetch(`${base}/thank-you/1`, { redirect: 'manual' });
    assert.equal(direct.status, 303);
    const other = await fetch(`${base}/thank-you/2`, { headers: { cookie }, redirect: 'manual' });
    assert.equal(other.status, 303);
  });
});

test('http: validation errors link to focusable controls with aria attributes', async () => {
  await withServer(async (base) => {
    const body = new URLSearchParams({ greetingChoice: 'custom', signoffChoice: 'custom' });
    const res = await fetch(`${base}/write/preview`, { method: 'POST', body });
    assert.equal(res.status, 400);
    const html = await res.text();
    assert.match(html, /href="#f-greetingChoice"/);
    assert.match(html, /href="#f-signoffChoice"/);
    assert.match(html, /id="f-name"[^>]*aria-invalid="true"[^>]*aria-describedby="h-name e-name"/);
    assert.match(html, /id="e-name"/);
  });
});

test('http: favicon.ico redirects to the svg instead of a 404 page', async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/favicon.ico`, { redirect: 'manual' });
    assert.equal(res.status, 301);
    assert.equal(res.headers.get('location'), '/favicon.svg');
  });
});
