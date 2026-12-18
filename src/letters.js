'use strict';
// Reading form input, validating it, and assembling a letter for display.
const { FIELDS, GREETINGS, SIGNOFFS, PARAGRAPHS, LIMITS } = require('./prompts');

const fieldBySlug = (slug) => FIELDS.find((f) => f.slug === slug);

function oneLine(v) {
  return typeof v === 'string' ? v.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim() : '';
}

function multiLine(v) {
  if (typeof v !== 'string') return '';
  return v
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+\n/g, '\n') // trailing spaces
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Pull every known form value out of a request body as clean strings.
function readForm(body = {}) {
  const values = {
    name: oneLine(body.name),
    jobTitle: oneLine(body.jobTitle),
    field: oneLine(body.field),
    organization: oneLine(body.organization),
    years: oneLine(body.years),
    greetingChoice: oneLine(body.greetingChoice) || 'students',
    greetingCustom: oneLine(body.greetingCustom),
    signoffChoice: oneLine(body.signoffChoice) || 'best',
    signoffCustom: oneLine(body.signoffCustom),
  };
  for (const p of PARAGRAPHS) values['p_' + p.key] = multiLine(body['p_' + p.key]);
  return values;
}

function withComma(text) {
  return /[,.!:;?]$/.test(text) ? text : text + ',';
}

function resolveGreeting(values) {
  if (values.greetingChoice === 'custom') return withComma(values.greetingCustom);
  if (values.greetingChoice === 'future') {
    const f = fieldBySlug(values.field);
    return `Dear future ${f ? f.future : 'professionals'},`;
  }
  return 'Dear students,';
}

function resolveSignoff(values) {
  if (values.signoffChoice === 'custom') return withComma(values.signoffCustom);
  const s = SIGNOFFS.find((x) => x.value === values.signoffChoice && x.text);
  return s ? s.text : 'Best,';
}

// Returns { errors, data }. `data` is the record to store (only when no errors).
function validate(values) {
  const errors = {};

  if (!values.name) errors.name = 'Please tell us your name so you can sign your letter.';
  else if (values.name.length > LIMITS.name) errors.name = `Please keep your name under ${LIMITS.name} characters.`;

  if (!values.jobTitle) errors.jobTitle = 'Please share your job title.';
  else if (values.jobTitle.length > LIMITS.jobTitle) errors.jobTitle = `Please keep this under ${LIMITS.jobTitle} characters.`;

  if (!fieldBySlug(values.field)) errors.field = 'Please choose the field that fits best.';

  if (values.organization.length > LIMITS.organization) {
    errors.organization = `Please keep this under ${LIMITS.organization} characters.`;
  }

  let years = null;
  if (values.years !== '') {
    if (!/^\d{1,2}$/.test(values.years) || Number(values.years) > LIMITS.yearsMax) {
      errors.years = `Please enter a whole number between 0 and ${LIMITS.yearsMax}.`;
    } else years = Number(values.years);
  }

  if (!GREETINGS.some((g) => g.value === values.greetingChoice)) errors.greeting = 'Please choose a greeting.';
  else if (values.greetingChoice === 'custom') {
    if (!values.greetingCustom) errors.greeting = 'Please type your greeting, or pick one from the list.';
    else if (values.greetingCustom.length > LIMITS.greetingCustom) errors.greeting = `Please keep your greeting under ${LIMITS.greetingCustom} characters.`;
  }

  if (!SIGNOFFS.some((s) => s.value === values.signoffChoice)) errors.signoff = 'Please choose a sign-off.';
  else if (values.signoffChoice === 'custom') {
    if (!values.signoffCustom) errors.signoff = 'Please type your sign-off, or pick one from the list.';
    else if (values.signoffCustom.length > LIMITS.signoffCustom) errors.signoff = `Please keep your sign-off under ${LIMITS.signoffCustom} characters.`;
  }

  const paragraphs = {};
  for (const p of PARAGRAPHS) {
    const text = values['p_' + p.key];
    const k = 'p_' + p.key;
    if (p.required && !text) errors[k] = 'This paragraph is needed to complete your letter.';
    else if (p.required && text.length < p.min) errors[k] = `Please write a little more (at least ${p.min} characters).`;
    else if (text.length > p.max) errors[k] = `Please keep this under ${p.max} characters (currently ${text.length}).`;
    if (text) paragraphs[p.key] = text;
  }

  if (Object.keys(errors).length) return { errors, data: null };

  return {
    errors,
    data: {
      name: values.name,
      jobTitle: values.jobTitle,
      field: values.field,
      organization: values.organization,
      years,
      greeting: resolveGreeting(values),
      signoff: resolveSignoff(values),
      paragraphs,
    },
  };
}

// Turn a stored/validated record into what the letter template displays.
// Empty optional paragraphs are skipped; order follows PARAGRAPHS.
function buildLetter(rec) {
  const f = fieldBySlug(rec.field);
  const paras = rec.paragraphs || {};
  return {
    greeting: rec.greeting,
    paragraphs: PARAGRAPHS.filter((p) => typeof paras[p.key] === 'string' && paras[p.key].trim() !== '')
      .map((p) => paras[p.key].trim()),
    signoff: rec.signoff,
    name: rec.name,
    jobTitle: rec.jobTitle,
    organization: rec.organization || '',
    years: rec.years == null ? null : rec.years,
    fieldLabel: f ? f.label : '',
  };
}

function firstName(name) {
  return String(name || '').trim().split(/\s+/)[0] || '';
}

// Short plain-text snippet, cut at a word boundary.
function excerpt(text, max = 200) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(' ');
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:!?-]+$/, '') + '\u2026';
}

module.exports = { excerpt, readForm, validate, buildLetter, resolveGreeting, resolveSignoff, firstName, fieldBySlug };
