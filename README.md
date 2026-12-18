# The SHADOW Project

**S**tudents **H**earing **A**bout **D**aily **O**ccupations at **W**ork

The SHADOW Project connects students with real stories from adults in all kinds of
careers. Adults write a short, guided *letter* about their work: what a day looks
like, how they got there, what's great and what's hard. Students can then browse
and read those letters to picture their own future and how to get there.

> This is an early **prototype**. There are no accounts yet, and letters are stored
> in a local SQLite database.

## How it works

- **Write a letter**: a guided form for adults. Each box is one paragraph of the
  letter, and each box has a prompt (e.g. *"A day in the life"*). Writers choose a
  greeting ("Dear students," / "Dear future engineers,") and a sign-off
  ("Best," / "Sincerely,"), then preview the letter before sending it.
- **Read letters**: students browse a "letter shelf", filter by field, search, and
  open any letter to read it as a real letter. Letters can be printed.

See [`docs/SPEC.md`](docs/SPEC.md) for the full prototype spec.

## Getting started

Requirements: **Node.js 22.5 or newer** (it uses the built-in `node:sqlite` module).

```bash
npm install
npm run seed     # optional: add a handful of SAMPLE letters (invented writers)
npm start        # http://localhost:3000
```

### Scripts

| Command | What it does |
|---|---|
| `npm start` | Start the server |
| `npm run dev` | Start with auto-restart on file changes (`node --watch`) |
| `npm run seed` | Insert sample letters (safe to run more than once). Also flags matching rows from older databases as samples |
| `npm test` | Run the test suite (`node:test`) |

Set `PORT` to use a different port. To start over with an empty database, delete
`data/shadow.db`.

## Sample letters

The letters added by `npm run seed` are written by the project, about invented
people. They are stored with `sample = 1` and shown as "Sample letter" on the shelf,
on the letter page and on the home page, and counted separately from real letters.
Letters submitted through the form are always `sample = 0`; the flag is never read
from form input.

Databases created before this flag existed are upgraded automatically on startup
(the `sample` column is added, defaulting to 0). Those databases may already hold
the old seeded letters as if they were real: run `npm run seed` once to flag them
as samples (matched by writer name + job title; no new rows are added for them).

## Behavior worth knowing

- Letters are published immediately and unreviewed. There are no accounts and no
  edit or delete routes, so a writer cannot change or remove a letter after sending;
  an operator would have to edit the database. The write and preview pages say so.
- After submitting, `/thank-you/:id` only renders for the browser that just submitted
  that letter (a 5-minute, HttpOnly cookie scoped to `/thank-you`); otherwise it
  redirects to `/write`.
- No analytics, cookies other than the one above, canonical URLs or sitemap (there is
  no known production domain yet). Pages are indexable; add `robots` rules when the
  site has a real home.

## Project layout

```
server.js          Express app entry point
src/               Database, letter assembly/validation, routes
src/prompts.js     The paragraph prompts shown on the form (edit these here)
views/             EJS templates
public/            CSS, client-side JS
scripts/seed.js    Sample letters
test/              Tests
docs/SPEC.md       Prototype spec
data/              Local SQLite database (gitignored)
```

## Editing the prompts

All the paragraph prompts and hints live in one place, `src/prompts.js`. Both the
form and the letter rendering read from it, so to add, remove, reword or reorder a
prompt you only change that file.

## Roadmap ideas

- Moderation/review queue before letters are published (a `status` column is
  already in the database)
- Writer verification and accounts
- Students can save favourite letters or send a thank-you note
- Deployment to a hosted environment with a persistent database
