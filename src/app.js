'use strict';
const path = require('node:path');
const express = require('express');
const { FIELDS, GREETINGS, SIGNOFFS, PARAGRAPHS, LIMITS } = require('./prompts');
const { readForm, validate, buildLetter, firstName, fieldBySlug, excerpt } = require('./letters');

function emptyValues() {
  return readForm({});
}

function createApp(store) {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; " +
        "script-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'",
    });
    res.locals.FIELDS = FIELDS;
    res.locals.firstName = firstName;
    res.locals.path = req.path;
    res.locals.description = null; // pages set their own; head.ejs has a default
    res.locals.fieldBySlug = fieldBySlug;
    next();
  });

  // Browsers ask for /favicon.ico by habit; point them at the SVG instead of rendering a 404 page.
  app.get('/favicon.ico', (req, res) => res.redirect(301, '/favicon.svg'));

  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use(express.urlencoded({ extended: false, limit: '100kb', parameterLimit: 100 }));

  const formLocals = (values, errors = {}) => ({
    title: 'Write a letter', values, errors, GREETINGS, SIGNOFFS, PARAGRAPHS, LIMITS,
  });

  // ---- Home / about ----
  app.get('/', (req, res) => {
    const featured = store.featuredLetter();
    res.render('home', {
      title: 'Welcome',
      counts: store.counts(),
      featured: featured && {
        id: featured.id,
        sample: featured.sample,
        greeting: featured.greeting,
        excerpt: excerpt(featured.paragraphs.intro, 200),
        signature: featured.name,
        jobTitle: featured.jobTitle,
        organization: featured.organization,
        fieldLabel: (fieldBySlug(featured.field) || { label: '' }).label,
      },
    });
  });
  app.get('/about', (req, res) => res.render('about', {
    title: 'About',
    description: 'What The SHADOW Project is: a prototype where working adults write guided letters about their jobs and students read them.',
  }));

  // ---- Writing flow: form -> preview -> submit -> thank you ----
  app.get('/write', (req, res) => res.render('write', formLocals(emptyValues())));

  app.get(['/write/preview', '/write/submit', '/write/edit'], (req, res) => res.redirect('/write'));

  // honeypot: bots fill the hidden "website" field; pretend success.
  const isBot = (req) => typeof req.body.website === 'string' && req.body.website !== '';

  app.post('/write/preview', (req, res) => {
    if (isBot(req)) return res.redirect(303, '/');
    const values = readForm(req.body);
    const { errors, data } = validate(values);
    if (!data) return res.status(400).render('write', formLocals(values, errors));
    res.render('preview', { title: 'Preview your letter', values, letter: buildLetter(data), PARAGRAPHS });
  });

  // "Edit" button on the preview page: go back to the form with everything kept.
  app.post('/write/edit', (req, res) => {
    res.render('write', formLocals(readForm(req.body)));
  });

  app.post('/write/submit', (req, res) => {
    if (isBot(req)) return res.redirect(303, '/');
    const values = readForm(req.body);
    const { errors, data } = validate(values);
    if (!data) return res.status(400).render('write', formLocals(values, errors));
    const id = store.insertLetter(data); // always a real (non-sample) letter
    // One short-lived cookie proves this browser just submitted letter `id`,
    // so /thank-you/:id is not a way to look at arbitrary letters.
    res.append('Set-Cookie', `shadow_sent=${id}; Path=/thank-you; Max-Age=300; HttpOnly; SameSite=Lax`);
    res.redirect(303, `/thank-you/${id}`);
  });

  app.get('/thank-you/:id', (req, res, next) => {
    const sent = /(?:^|;\s*)shadow_sent=(\d+)/.exec(req.headers.cookie || '');
    if (!sent || sent[1] !== req.params.id) return res.redirect(303, '/write');
    const rec = store.getLetter(req.params.id);
    if (!rec) return next();
    res.render('thanks', { title: 'Thank you', id: rec.id, name: firstName(rec.name) });
  });

  // ---- Reading ----
  app.get('/letters', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
    const fieldSlug = typeof req.query.field === 'string' && fieldBySlug(req.query.field) ? req.query.field : '';
    const letters = store.listLetters({ field: fieldSlug, q });
    res.render('letters', {
      title: 'The Letter Shelf', letters, q, fieldSlug,
      description: 'Browse letters from working adults about their jobs: what a day looks like, how they got there, and advice for students.',
    });
  });

  app.get('/letters/:id', (req, res, next) => {
    const rec = store.getLetter(req.params.id);
    if (!rec) return next();
    const letter = buildLetter(rec);
    const field = fieldBySlug(rec.field);
    res.render('letter', {
      title: `A letter from ${firstName(rec.name)}, ${rec.jobTitle}`,
      description: `${rec.sample ? 'A sample letter: ' : 'A letter to students: '}${excerpt(rec.paragraphs.intro, 150)}`,
      letter, id: rec.id, sample: rec.sample, field,
      related: store.relatedLetters(rec.field, rec.id, 3),
    });
  });

  // ---- 404 + errors ----
  app.use((req, res) => res.status(404).render('404', { title: 'Page not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err && err.status === 413) return res.status(413).render('error', { title: 'Too much to carry', message: 'That letter is a bit too long for us to handle. Could you trim it down?' });
    console.error(err);
    res.status(500).render('error', { title: 'Something went wrong', message: 'Something went wrong on our end. Please try again in a moment.' });
  });

  return app;
}

module.exports = { createApp };
