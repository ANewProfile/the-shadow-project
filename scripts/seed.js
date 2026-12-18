'use strict';
// Inserts SAMPLE letters. These are invented people written to show how the
// project works; they are flagged sample=1 and labelled as such on the site.
// Safe to run repeatedly: skips any letter whose name + job title already
// exists, and flags matching rows from older databases as samples.
const { openDb, makeStore } = require('../src/db');

const samples = [
  {
    name: 'Maria Alvarez', jobTitle: 'Civil Engineer', field: 'engineering', organization: 'Riverbend Public Works', years: 12,
    greeting: 'Dear future engineers,', signoff: 'Sincerely,',
    paragraphs: {
      intro: "My name is Maria, and I design the roads, drains, and small bridges that help a town keep moving. I work for the public works department of a mid-sized city, and I have been doing it for twelve years.",
      day: "Most mornings start with coffee and a look at the weather, since rain changes everything in my line of work. Then I might spend a few hours at my desk drawing plans and checking calculations, and the afternoon out on a job site in a hard hat, talking with the crew about what we are actually building. Some days I am a mathematician, some days a negotiator, and some days I am just standing in a muddy trench trying to figure out why the pipe does not line up.",
      path: "I was not the kind of kid who knew exactly what she wanted. I liked building things and I was decent at math, so I took an engineering degree. My first summer internship was a disaster: I measured the wrong thing and had to redo a whole day of work. My supervisor laughed, showed me how to double check, and that taught me more than any class did. After college I passed two professional exams and spent four years learning from older engineers before I led my own projects.",
      best: "Nothing beats driving over something you helped design. Last spring we finished a crosswalk near an elementary school, and I watched kids use it on their first day. I still get a little emotional about it.",
      hard: "People do not realize how much of engineering is talking to people. Residents, budgets, deadlines, and politics all shape what gets built. And when something goes wrong, you carry the responsibility, because safety is the whole point.",
      skills: "Curiosity, patience, and clear writing. Being able to explain a complicated idea to someone who is not an engineer is worth more than almost any formula.",
      advice: "Go take apart something that is broken, and try to understand why it broke. Ask a local engineer if you can visit a job site. And please do not be scared of math; it is a skill you build, not a talent you are born with.",
    },
  },
  {
    name: 'James Okafor', jobTitle: 'Emergency Room Nurse', field: 'healthcare', organization: "St. Anne's Hospital", years: 8,
    greeting: 'Dear students,', signoff: 'Warmly,',
    paragraphs: {
      intro: "Hello! I'm James, and I am a registered nurse in a hospital emergency room. That means I am often the first person to meet someone on one of the worst days of their life.",
      day: "I work twelve-hour shifts, usually at night. We start with a handoff from the previous nurses, where we hear about every patient. After that, the night is a mix of everything: a child with a high fever, an older gentleman who fell, someone with chest pain. I check vital signs, give medications, help the doctors, and talk with worried families. Between patients, I chart everything I did, because good notes protect people. We also try to eat together when we can, and humor gets us through a lot.",
      path: "I worked as a restaurant server for three years after high school, which, funnily enough, was great training for juggling many tasks and staying kind under pressure. A relative's hospital stay made me curious about nursing. I went to community college for my nursing degree, passed the licensing exam, and spent my first two years on a medical floor before moving to the ER.",
      best: "The moment a frightened person realizes they are going to be okay. Also, my coworkers are some of the best people I know.",
      hard: "You will see sad things, and you cannot always fix them. Night shifts are hard on your body and your social life. I have learned to protect my sleep and talk to someone when a shift gets heavy.",
      skills: "Staying calm, listening carefully, and being willing to ask for help. Also, handwashing. Really.",
      advice: "If you are curious, ask to volunteer at a hospital or take a first aid or CPR class. Nursing has many paths, from schools to flight crews to research, so you can change directions later.",
    },
  },
  {
    name: 'Priya Raman', jobTitle: 'High School Science Teacher', field: 'education', organization: 'Lakeview High School', years: 15,
    greeting: 'Dear future educators,', signoff: 'With encouragement,',
    paragraphs: {
      intro: "I'm Ms. Raman, and I teach chemistry and environmental science to teenagers. I have been in the classroom for fifteen years and I still learn something new every week.",
      day: "I get to school early to set up labs and answer emails. Then I teach four or five classes, with a bit of time to plan, grade, and meet with students who need a hand. Teaching is not just talking at a room. It is explaining an idea five different ways until it clicks. After the final bell I run the science club, and in the evening I usually have a stack of papers and a cup of tea.",
      path: "I started out wanting to be a research chemist and worked in a lab for two years. I liked the science but missed people. I volunteered as a tutor, loved it, and went back for a teaching credential. My first year was rough. I over-planned, under-slept, and cried in my car at least once. A mentor teacher helped me find my footing.",
      best: "The moment a student who said they hated science asks a genuinely curious question. Also, former students who stop by years later to say hello.",
      hard: "The work follows you home. There is always more you could do for a student, and not enough hours. And you see kids dealing with problems far bigger than homework.",
      skills: "Patience, humor, organization, and being willing to say, \"I don't know, let's find out together.\"",
      advice: "Try tutoring or helping a younger kid with something. If you enjoy it, that is a great sign. And remember that teachers are shaped by the teachers they had, so thank one of yours.",
    },
  },
  {
    name: 'Darnell Whitfield', jobTitle: 'Journeyman Electrician', field: 'trades-manufacturing', organization: 'Whitfield & Sons Electric', years: 20,
    greeting: 'Dear students,', signoff: 'Best,',
    paragraphs: {
      intro: "I'm Darnell. I'm an electrician, and I run a small business with my brother. We wire houses, fix what is broken, and now install a lot of solar panels and car chargers.",
      day: "Every day is a little different. We load the van, head to a job, and figure out the plan. Maybe it is running new wires in an old house, maybe finding a mystery short circuit that is tripping a breaker. A lot of the job is problem-solving, like being a detective with tools. In the afternoon I might be giving a customer an estimate, and at night I do paperwork and order supplies.",
      path: "I did not go to a four-year college. After high school I joined an apprenticeship program, where I worked on job sites during the day and took classes at night. It took four years, and I got paid the whole time. Then I passed a licensing exam to become a journeyman, and later a master electrician. I have never had student loans, and that matters to me.",
      best: "Fixing a problem and seeing the lights come on. Being my own boss. And knowing I have a skill nobody can ever take away.",
      hard: "It is physical work. You crawl through attics in July and work in the cold in January. Safety is serious: electricity does not forgive mistakes, so you learn to slow down and follow the rules every single time.",
      skills: "Math (especially fractions and basic algebra), careful reading, being on time, and treating customers with respect. People hire you into their home, so trust matters.",
      advice: "Take shop class if your school has one, or ask a local electrician about apprenticeships. The trades are a real career with a real future, and there is a shortage of people to do the work.",
    },
  },
  {
    name: 'Eleni Papadakis', jobTitle: 'Children\'s Book Illustrator', field: 'arts-design', organization: '', years: 10,
    greeting: 'Dear future artists and designers,', signoff: 'Warmly,',
    paragraphs: {
      intro: "Hi there! I'm Eleni, and I draw pictures for children's books. I work from a small studio in my home, with a very opinionated cat as my assistant.",
      day: "I start my day with a walk, because ideas show up when I am moving. Then I sketch for a few hours, usually on one book at a time. A book can take six months or longer: first rough sketches, then notes from the editor, then final art. In between, I answer emails, send invoices, and promote my work online. It is a business as much as an art.",
      path: "I studied art in college, but my first jobs were in a print shop and then a graphic design office. I kept drawing at night and sent samples to publishers. I got rejected, a lot, for about three years. Then one editor liked a picture of a bear riding a bicycle, and she gave me my first book.",
      best: "I get to make things up for a living. And I love getting letters from kids who have drawn their own versions of my characters.",
      hard: "Income can be uneven, and I do not get a paycheck every two weeks. Rejection is part of the process, and deadlines are real. You need to be creative and also organized.",
      skills: "Drawing every day, taking feedback gracefully, finishing what you start, and managing your time and money.",
      advice: "Fill a sketchbook, and then fill another. Share your work, even when it feels scary. Look for art classes, and remember that a creative career can be a part-time start while you build your skills.",
      extra: "If you like to draw, the world needs your pictures. Thank you for reading!",
    },
  },
  {
    name: 'Tomas Lindqvist', jobTitle: 'Wildlife Biologist', field: 'science-research', organization: 'State Department of Natural Resources', years: 6,
    greeting: 'Dear future scientists,', signoff: 'Sincerely,',
    paragraphs: {
      intro: "My name is Tomas, and I study wildlife for a state agency. Right now my main project is tracking how a population of wild turkeys and deer moves through farmland and forest.",
      day: "People imagine that I spend all day in the woods, but it is about half and half. In the field I set up trail cameras, collect data, and sometimes help with tagging. The other half is in an office, using spreadsheets and maps to figure out what the data mean. Then I write reports that help decide things like hunting seasons and where to protect habitat.",
      path: "I grew up fishing with my grandfather and always liked animals. I earned a bachelor's degree in biology and volunteered on field crews every summer. Those seasonal jobs paid very little, but they taught me the practical skills. Then I earned a master's degree, which most wildlife biologists need, before I found this position.",
      best: "Being outside, and sometimes getting a surprise, like a fox watching me from a hundred feet away. I also love knowing my work helps protect species.",
      hard: "The early jobs are often temporary and far from home. There is more math and statistics than I expected. And you have to be able to listen to people who disagree about how land should be used.",
      skills: "Statistics, writing, patience, and being comfortable getting a little cold, muddy, and bitten by bugs.",
      advice: "Volunteer with a local park, nature center, or conservation group. Learn to identify the plants and animals near your home. And take your math and writing classes seriously, because science depends on both.",
    },
  },
];

function seed(store) {
  let added = 0, flagged = 0;
  for (const s of samples) {
    if (store.hasLetter(s.name, s.jobTitle)) { flagged += store.markSample(s.name, s.jobTitle); continue; }
    store.insertLetter(s, 'published', { sample: true });
    added++;
  }
  return { added, flagged };
}

module.exports = { samples, seed };

if (require.main === module) {
  const { added, flagged } = seed(makeStore(openDb()));
  if (added) console.log(`Added ${added} sample letter${added === 1 ? '' : 's'}.`);
  if (flagged) console.log(`Marked ${flagged} existing letter${flagged === 1 ? '' : 's'} as samples.`);
  if (!added && !flagged) console.log('Sample letters already present; nothing to do.');
}
