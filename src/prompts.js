'use strict';
// Single source of truth for the writing form AND the rendered letter.
// Edit prompts, hints, fields, greetings, and limits here.

const FIELDS = [
  { slug: 'engineering', label: 'Engineering', future: 'engineers' },
  { slug: 'healthcare', label: 'Healthcare', future: 'healthcare workers' },
  { slug: 'education', label: 'Education', future: 'educators' },
  { slug: 'arts-design', label: 'Arts & Design', future: 'artists and designers' },
  { slug: 'business-finance', label: 'Business & Finance', future: 'business leaders' },
  { slug: 'law-government', label: 'Law & Government', future: 'public servants' },
  { slug: 'science-research', label: 'Science & Research', future: 'scientists' },
  { slug: 'technology', label: 'Technology', future: 'technologists' },
  { slug: 'trades-manufacturing', label: 'Trades & Manufacturing', future: 'tradespeople and makers' },
  { slug: 'media-communications', label: 'Media & Communications', future: 'storytellers' },
  { slug: 'public-service', label: 'Public Service', future: 'public servants' },
  { slug: 'other', label: 'Other', future: 'professionals' },
];

// choice value -> text. "future" and "custom" are handled specially.
const GREETINGS = [
  { value: 'students', label: 'Dear students,', text: 'Dear students,' },
  { value: 'future', label: 'Dear future [your field],', text: null },
  { value: 'custom', label: 'Something of my own', text: null },
];

const SIGNOFFS = [
  { value: 'best', label: 'Best,', text: 'Best,' },
  { value: 'sincerely', label: 'Sincerely,', text: 'Sincerely,' },
  { value: 'warmly', label: 'Warmly,', text: 'Warmly,' },
  { value: 'encouragement', label: 'With encouragement,', text: 'With encouragement,' },
  { value: 'custom', label: 'Something of my own', text: null },
];

// Each prompt becomes ONE paragraph of the letter, in this order.
// `min` applies to required prompts only (characters, after trimming).
const PARAGRAPHS = [
  { key: 'intro', title: 'Introduce yourself', prompt: 'Who are you, and what do you do?',
    hint: 'A friendly hello. Where you work, what you do, maybe a little about you.', required: true, min: 20, max: 1500, guide: 600 },
  { key: 'day', title: 'A day in the life', prompt: 'Walk us through a typical workday.',
    hint: 'What happens from the moment you start? Who do you talk to? What do you actually do with your hands and your head?', required: true, min: 20, max: 2500, guide: 900 },
  { key: 'path', title: 'The path here', prompt: 'What education, training, or detours got you here?',
    hint: 'Honest detours are welcome. Many of us did not take a straight line.', required: true, min: 20, max: 2500, guide: 900 },
  { key: 'best', title: 'The best parts', prompt: 'What do you love about your work?',
    hint: 'The moments that make it worth it.', required: false, min: 0, max: 2000, guide: 600 },
  { key: 'hard', title: 'The hard parts', prompt: "What's challenging that people don't expect?",
    hint: 'Students appreciate the truth. What surprised you?', required: false, min: 0, max: 2000, guide: 600 },
  { key: 'skills', title: 'Skills that matter', prompt: 'What skills or habits help most in your job?',
    hint: 'Technical skills, people skills, habits of mind. Anything you wish you had practiced earlier.', required: false, min: 0, max: 2000, guide: 600 },
  { key: 'advice', title: 'If I were you', prompt: "What would you tell a student who's curious about this path?",
    hint: 'First steps, things to try, people to talk to, or a word of encouragement.', required: true, min: 20, max: 2500, guide: 900 },
  { key: 'extra', title: 'Anything else', prompt: 'Is there anything else you would like students to know?',
    hint: 'Free space. A story, a favorite memory, a parting thought.', required: false, min: 0, max: 2000, guide: 600 },
];

const LIMITS = {
  name: 80,
  jobTitle: 100,
  organization: 120,
  greetingCustom: 80,
  signoffCustom: 60,
  yearsMax: 80,
};

module.exports = { FIELDS, GREETINGS, SIGNOFFS, PARAGRAPHS, LIMITS };
