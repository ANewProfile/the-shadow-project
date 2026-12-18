'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DEFAULT_PATH = process.env.SHADOW_DB || path.join(__dirname, '..', 'data', 'shadow.db');

function openDb(file = DEFAULT_PATH) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS letters (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      job_title     TEXT NOT NULL,
      field         TEXT NOT NULL,
      organization  TEXT NOT NULL DEFAULT '',
      years         INTEGER,
      greeting      TEXT NOT NULL,
      signoff       TEXT NOT NULL,
      paragraphs    TEXT NOT NULL,           -- JSON object keyed by prompt key
      status        TEXT NOT NULL DEFAULT 'published', -- hook for future moderation
      sample        INTEGER NOT NULL DEFAULT 0,        -- 1 = invented sample letter, not a real writer
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_letters_field ON letters(field);
  `);
  migrate(db);
  return db;
}

// Bring databases created by older versions up to date.
function migrate(db) {
  const cols = db.prepare('PRAGMA table_info(letters)').all().map((c) => c.name);
  if (!cols.includes('sample')) {
    db.exec('ALTER TABLE letters ADD COLUMN sample INTEGER NOT NULL DEFAULT 0');
  }
}

function rowToRecord(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    jobTitle: row.job_title,
    field: row.field,
    organization: row.organization,
    years: row.years,
    greeting: row.greeting,
    signoff: row.signoff,
    paragraphs: JSON.parse(row.paragraphs),
    status: row.status,
    sample: row.sample === 1,
    createdAt: row.created_at,
  };
}

function makeStore(db) {
  const insert = db.prepare(`INSERT INTO letters
    (name, job_title, field, organization, years, greeting, signoff, paragraphs, status, sample)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const markSample = db.prepare('UPDATE letters SET sample = 1 WHERE name = ? AND job_title = ? AND sample = 0');
  const getOne = db.prepare(`SELECT * FROM letters WHERE id = ? AND status = 'published'`);
  const exists = db.prepare(`SELECT 1 FROM letters WHERE name = ? AND job_title = ?`);

  return {
    db,
    // `sample` is only ever set by scripts/seed.js (third argument), never from form data.
    insertLetter(d, status = 'published', { sample = false } = {}) {
      const r = insert.run(d.name, d.jobTitle, d.field, d.organization || '', d.years ?? null,
        d.greeting, d.signoff, JSON.stringify(d.paragraphs), status, sample ? 1 : 0);
      return Number(r.lastInsertRowid);
    },
    getLetter(id) {
      if (!/^\d+$/.test(String(id))) return null;
      return rowToRecord(getOne.get(Number(id)));
    },
    hasLetter(name, jobTitle) {
      return !!exists.get(name, jobTitle);
    },
    // Published letters, newest first, optional field slug and text search.
    listLetters({ field = '', q = '' } = {}) {
      const where = [`status = 'published'`];
      const args = [];
      if (field) { where.push('field = ?'); args.push(field); }
      const terms = q.split(/\s+/).filter(Boolean).slice(0, 8);
      for (const t of terms) {
        const like = '%' + t.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
        where.push(`(name LIKE ? ESCAPE '\\' OR job_title LIKE ? ESCAPE '\\' OR organization LIKE ? ESCAPE '\\' OR paragraphs LIKE ? ESCAPE '\\')`);
        args.push(like, like, like, like);
      }
      const rows = db.prepare(`SELECT * FROM letters WHERE ${where.join(' AND ')} ORDER BY id DESC`).all(...args);
      return rows.map(rowToRecord);
    },
    // Flag an existing row as a sample (used by the seed script on older databases).
    markSample(name, jobTitle) {
      return Number(markSample.run(name, jobTitle).changes);
    },
    // { real, sample } counts of published letters.
    counts() {
      const rows = db.prepare(`SELECT sample, COUNT(*) AS n FROM letters WHERE status = 'published' GROUP BY sample`).all();
      const out = { real: 0, sample: 0 };
      for (const r of rows) out[r.sample === 1 ? 'sample' : 'real'] = r.n;
      return out;
    },
    count() {
      const c = this.counts();
      return c.real + c.sample;
    },
    // Newest real letter, or else the newest sample, or null.
    featuredLetter() {
      const row = db.prepare(`SELECT * FROM letters WHERE status = 'published' ORDER BY sample ASC, id DESC LIMIT 1`).get();
      return rowToRecord(row);
    },
    // Other published letters in the same field, newest real ones first.
    relatedLetters(field, excludeId, limit = 3) {
      const rows = db.prepare(`SELECT * FROM letters WHERE status = 'published' AND field = ? AND id != ? ORDER BY sample ASC, id DESC LIMIT ?`)
        .all(field, Number(excludeId), limit);
      return rows.map(rowToRecord);
    },
  };
}

module.exports = { openDb, makeStore };
