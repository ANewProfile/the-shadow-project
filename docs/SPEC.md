# The SHADOW Project — Prototype Spec

**SHADOW** = **S**tudents **H**earing **A**bout **D**aily **O**ccupations at **W**ork.

Adults write "letters" about their careers; students read them to get a sense of
what a future job looks like day to day and how to get there.

## Scope (prototype)

A web application only (no desktop/mobile app). Two core flows:

1. **Write a letter** (adults) — a guided form. The page explains up front that
   *each box becomes its own paragraph of the letter*. Each box has a prompt.
2. **Read letters** (students) — browse/search letters and read each one rendered
   as a real letter.

No accounts or login in the prototype. Submissions are stored locally.

## The form

Header fields (not paragraphs):

| Field | Notes |
|---|---|
| Name | Used in the sign-off. Required. |
| Job title | e.g. "Civil Engineer". Required. |
| Field / industry | Pick from a list (Engineering, Healthcare, Education, Arts & Design, Business & Finance, Law & Government, Science & Research, Technology, Trades & Manufacturing, Media & Communications, Public Service, Other). Required. |
| Organization | Optional. |
| Years in the field | Optional number. |
| Greeting | Choose: "Dear students," / "Dear future [field]," (e.g. "Dear future engineers,") / custom text. |
| Sign-off | Choose: "Best," / "Sincerely," / "Warmly," / "With encouragement," / custom. |

Paragraph boxes (each one is one paragraph; empty optional boxes are skipped):

1. **Introduce yourself** — Who are you and what do you do? (required)
2. **A day in the life** — Walk us through a typical workday. (required)
3. **The path here** — What education, training, or detours got you here? (required)
4. **The best parts** — What do you love about your work?
5. **The hard parts** — What's challenging that people don't expect?
6. **Skills that matter** — What skills or habits help most in your job?
7. **If I were you** — What would you tell a student who's curious about this path? (required)
8. **Anything else** — Free space.

Each box shows its prompt plus a short helper hint, and a soft character guide.
Before submitting, the writer can **preview** the letter exactly as students will
see it.

## Reading letters

- **Letter shelf / index**: cards (like envelopes) showing job title, field, and
  writer's first name; filter by field, text search (job title, name, content).
- **Letter page**: rendered as a letter — greeting, paragraphs in order (no
  headings shown inside the letter body, it should read like a real letter),
  sign-off, name, then job title / organization under the name.
- Option to print a letter (print stylesheet).

## Look & feel

Classic and welcoming, **not** modern/flat/minimal-SaaS:
- Warm paper/parchment background, serif typography (e.g. Georgia / a Google
  serif like "EB Garamond" or "Libre Baskerville"), a handwriting-style font
  only for accents such as signatures.
- Letters look like stationery: off-white page, subtle shadow, maybe faint ruled
  lines or a deckled/border feel. Envelope-style cards on the index.
- Muted, warm palette (cream, ink-navy, burgundy/forest accents).
- Friendly copy throughout. Accessible contrast and readable sizes.

## Tech

- Node.js (v22+) with Express, server-rendered EJS templates, plain CSS, minimal JS.
- Storage: built-in `node:sqlite` in `data/shadow.db` (gitignored), created on start.
- Seed script with ~6 realistic sample letters across different fields.
- Basic server-side validation and HTML escaping (no XSS via letter content).
- Simple moderation hook: new letters have `status` = `published` by default in
  the prototype, but the column exists so review can be added later.
