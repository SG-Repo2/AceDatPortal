/**
 * Section Strategy Guides — Elite DAT Coaching Framework
 *
 * Each section has a diagnostic framing, a step-by-step protocol,
 * high-yield priorities, common traps, and study mode recommendations.
 * This mirrors what a top 0.1% tutor would tell a student face-to-face.
 */

export const SECTION_STRATEGIES = {
  Bio: {
    title: 'Biology',
    tagline: 'The volume section. Win it with systems, not brute force.',
    icon: '🧬',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'Bio is the widest section on the DAT. You cannot memorize everything. The goal is to build strong systems-level understanding and then fill gaps strategically using your MQL data.',
      protocol: [
        {
          step: 'Organize by organ system, not by chapter',
          detail: 'The DAT tests systems thinking. Group your review around cardiovascular, respiratory, nervous, endocrine, digestive, reproductive, musculoskeletal, immune, and renal systems. Within each system, know: structure, function, regulation, and common pathology.',
        },
        {
          step: 'Use active recall from day one',
          detail: 'After reviewing a topic, close your notes and write down everything you remember. The gap between what you studied and what you can recall is your actual knowledge. Passive re-reading creates an illusion of mastery.',
        },
        {
          step: 'Prioritize high-yield topics first',
          detail: 'Cell biology (mitosis/meiosis, organelles, membrane transport), genetics (inheritance patterns, gene expression), and ecology/evolution consistently appear. Taxonomy and plant biology are lower yield but still testable.',
        },
        {
          step: 'Use your MQL to target, not to spiral',
          detail: 'After each practice test, log missed Bio questions. If 4 of your 6 misses are endocrine, that is your focus for the week. Do not re-review all of Bio because you missed some Bio questions.',
        },
        {
          step: 'Do timed section practice weekly',
          detail: 'Bio gives you 90 seconds per question. Practice under time pressure so you learn to move through easy questions fast and bank time for harder ones.',
        },
      ],
      watchFor: [
        'Bio anxiety spiral — spending 3+ hours per day on Bio because it feels like there is always more. Set a hard cap on Bio review time.',
        'Passive re-reading instead of active recall. If you are just highlighting notes, you are creating an illusion of mastery.',
        'Trying to memorize every taxonomy detail. Focus on high-yield systems and use your MQL to target weak spots.',
      ],
      highYield: ['Cell Biology & Molecular Biology', 'Genetics & Inheritance', 'Anatomy & Physiology (organ systems)', 'Developmental Biology', 'Ecology, Evolution, & Classification'],
      studyModes: [
        { name: 'Learn Mode', description: 'Systems-based content review with concept mapping. Organize by organ system, not by chapter.' },
        { name: 'Quiz Mode', description: 'Timed question banks organized by system. Practice under the 90-second-per-question DAT pace.' },
        { name: 'Review Mode', description: 'MQL-driven gap-fill targeting your most-missed concepts. Let your error data guide your review.' },
      ],
    },
  },

  GChem: {
    title: 'General Chemistry',
    tagline: 'The calculation section. Speed and setup beat memorization.',
    icon: '⚗️',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'GChem on the DAT is 80% conceptual understanding and 20% calculation. Most students over-invest in memorizing formulas and under-invest in understanding when and why to use them. The highest-ROI skill is fast problem setup.',
      protocol: [
        {
          step: 'Master the conceptual frameworks first',
          detail: 'For every topic, you should be able to answer: What is the underlying principle? What are the key relationships? When does this show up on the DAT? Focus on: acid-base chemistry, thermodynamics, kinetics, equilibrium, electrochemistry, and atomic/molecular structure.',
        },
        {
          step: 'Build a rapid problem-setup habit',
          detail: 'Before calculating, identify: What are they asking? What information did they give me? What equation connects them? What units should the answer be in? This 15-second setup prevents 2-minute wrong-path calculations.',
        },
        {
          step: 'Practice estimation and mental math',
          detail: 'Many DAT GChem questions can be solved by elimination using rough estimates. If the answer choices are 0.1, 1.0, 10, and 100, you do not need a precise calculation. Train yourself to estimate before computing.',
        },
        {
          step: 'Categorize your errors by type, not by topic',
          detail: 'A "stoichiometry error" might actually be a unit conversion mistake (Type 4: Silly Mistake) or a conceptual gap about limiting reagents (Type 1: Knowledge Gap). Your MQL error type matters more than the topic label for choosing how to fix it.',
        },
        {
          step: 'Do interleaved practice, not blocked',
          detail: 'Real DAT GChem questions mix topics. One question is acid-base, the next is thermodynamics, the next is electrochemistry. Practice in mixed sets so you learn to identify what type of problem you are looking at, not just solve the type you expect.',
        },
      ],
      watchFor: [
        'The calculation trap — spending 3+ minutes on a single computation. If you cannot set up the solution in 30 seconds, flag it and move on.',
        'Over-memorizing formulas without understanding when to apply them. The DAT tests conceptual understanding, not formula recall.',
        'Doing blocked practice (all acid-base, then all thermo). The real DAT mixes topics — train that way.',
      ],
      highYield: ['Acid-Base Chemistry (pH, buffers, titrations)', 'Thermodynamics & Thermochemistry', 'Chemical Kinetics', 'Equilibrium (Ksp, Kp, Kc)', 'Electrochemistry (galvanic/electrolytic)', 'Atomic Structure & Periodicity'],
      studyModes: [
        { name: 'Learn Mode', description: 'Conceptual review with worked examples. Focus on understanding principles and relationships, not memorizing formulas.' },
        { name: 'Quiz Mode', description: 'Mixed-topic timed problem sets with estimation practice. Train the 15-second setup habit.' },
        { name: 'Review Mode', description: 'Error-type analysis from your MQL. Distinguish knowledge gaps from execution errors to fix the right thing.' },
      ],
    },
  },

  OChem: {
    title: 'Organic Chemistry',
    tagline: 'The pattern section. Think in decision trees, not flashcards.',
    icon: '🔬',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'OChem is the most systematizable section on the DAT. Students who memorize 200 reactions fail. Students who learn 5 decision patterns and apply them to any reaction succeed. Your goal is to build a decision tree, not a reaction encyclopedia.',
      protocol: [
        {
          step: '1. Identify the molecule type',
          detail: 'Before anything else: Is this an alkane, alkene, alkyne, aromatic, alcohol, ether, aldehyde, ketone, carboxylic acid, ester, amine, or amide? The molecule type determines which reaction families are possible.',
        },
        {
          step: '2. Identify the reaction type',
          detail: 'Is this a substitution, elimination, addition, oxidation/reduction, or rearrangement? For substitution: SN1 or SN2? For elimination: E1 or E2? This single classification step eliminates 80% of wrong answers.',
        },
        {
          step: '3. Check the conditions',
          detail: 'Reagents, solvents, and temperature are not decoration. Strong base + primary substrate = E2 or SN2. Weak base + tertiary substrate = E1 or SN1. Protic solvent favors SN1/E1. Aprotic solvent favors SN2/E2. Learn the condition rules, not individual reactions.',
        },
        {
          step: '4. Apply electrophile/nucleophile logic',
          detail: 'Every organic reaction is an electron-rich species attacking an electron-poor species. Identify the nucleophile (electron donor) and electrophile (electron acceptor). If you can identify these, you can predict the product even for reactions you have never seen.',
        },
        {
          step: '5. Predict the product and verify',
          detail: 'Draw the product. Check: Does it have the right number of carbons? Is stereochemistry correct (retention, inversion, or racemization)? Does the product make sense given the conditions? If the answer does not look right, go back to step 2.',
        },
      ],
      watchFor: [
        'Memorization addiction — making flashcards for individual reactions instead of practicing the decision tree on novel problems.',
        'Skipping the classification step and jumping straight to product prediction. If you cannot name the reaction type, you are guessing.',
        'Ignoring stereochemistry. Many DAT OChem questions hinge on whether the product has retention, inversion, or racemization.',
      ],
      highYield: ['SN1/SN2/E1/E2 Decision Framework', 'Carbonyl Chemistry (aldehydes, ketones, carboxylic acid derivatives)', 'Aromatic Chemistry (EAS, directing effects)', 'Stereochemistry (R/S, E/Z, optical activity)', 'Oxidation/Reduction Patterns', 'Acid-Base Ranking (pKa trends)'],
      studyModes: [
        { name: 'Learn Mode', description: 'Decision tree walkthrough — classify the molecule, reaction type, and conditions before solving. Every time.' },
        { name: 'Quiz Mode', description: 'Reaction prediction sets: given reactants + conditions, predict the product using the 5-step framework.' },
        { name: 'Review Mode', description: 'MQL-driven gap analysis — identify which decision tree step is breaking down for your missed questions.' },
      ],
      decisionTree: {
        title: 'The OChem 5-Step Decision Tree',
        description: 'Use this framework for every OChem question. Do not skip steps. The goal is systematic classification, not pattern matching from memory.',
        steps: [
          { label: 'What type of molecule?', options: ['Alkane/Alkyl Halide', 'Alkene/Alkyne', 'Aromatic', 'Alcohol/Ether', 'Carbonyl', 'Amine/Amide'] },
          { label: 'What type of reaction?', options: ['Substitution', 'Elimination', 'Addition', 'Oxidation/Reduction', 'Rearrangement'] },
          { label: 'What are the conditions?', options: ['Strong base?', 'Weak base/nucleophile?', 'Protic or aprotic solvent?', 'Heat?', 'Catalyst?'] },
          { label: 'Electrophile + Nucleophile?', options: ['Identify the electron donor', 'Identify the electron acceptor', 'Where does the bond form?'] },
          { label: 'Predict and verify product', options: ['Carbon count correct?', 'Stereochemistry correct?', 'Makes sense with conditions?'] },
        ],
      },
    },
  },

  PAT: {
    title: 'Perceptual Ability Test',
    tagline: 'The trainable section. Pattern recognition beats spatial talent.',
    icon: '🎯',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'PAT is the most improvable section on the DAT. It is not about natural spatial ability. It is about learning specific visual strategies for 6 sub-skill types and then drilling them under time pressure. Students who train PAT systematically gain 3-5 points. Students who just "practice PAT" plateau.',
      protocol: [
        {
          step: 'Train each sub-skill separately before mixing',
          detail: 'PAT has 6 question types: Keyholes (apertures), Top/Front/End views, Angle Ranking, Hole Punching, Cube Counting, and Pattern Folding. Each requires a different visual strategy. Do not do mixed PAT practice until you have a strategy for each type.',
        },
        {
          step: 'Learn the elimination strategy for each type',
          detail: 'Keyholes: eliminate answers that are too big or wrong shape. Angle Ranking: use reference angles (90 degrees, 45 degrees) to bracket. Cube Counting: count systematically by layers. Hole Punching: track fold sequence and unfold mentally. Pattern Folding: check edge-matching and orientation. Top/Front/End: identify the distinguishing feature first.',
        },
        {
          step: 'Do daily timed mini-sets (15-20 minutes)',
          detail: 'PAT improves through daily repetition, not marathon sessions. 15-20 minutes per day is more effective than 90 minutes once a week. Focus on one sub-skill per day for the first two weeks, then mix.',
        },
        {
          step: 'Track your time per question type',
          detail: 'You have 60 minutes for 90 questions (40 seconds per question). Some types are faster (angle ranking) and some are slower (keyholes). Know your pace per type so you can budget time during the real test.',
        },
        {
          step: 'On the real test: do your fastest sub-skills first',
          detail: 'The PAT section is not ordered by difficulty. You can skip around. Start with your fastest types to bank time, then tackle your slower types with extra seconds.',
        },
      ],
      watchFor: [
        'Spending all PAT time on keyholes because they feel hardest. Keyholes are only 15 of 90 questions.',
        'Doing marathon PAT sessions (90+ min) instead of daily 15-20 minute drills. Frequency beats duration for spatial skills.',
        'Not tracking time per question type. If you do not know your pace, you cannot budget time on test day.',
      ],
      highYield: ['Keyholes (Apertures) — 15 questions', 'Top/Front/End Views — 15 questions', 'Angle Ranking — 15 questions', 'Hole Punching — 15 questions', 'Cube Counting — 15 questions', 'Pattern Folding — 15 questions'],
      studyModes: [
        { name: 'Learn Mode', description: 'Strategy walkthrough for each sub-skill type with worked examples. Master each type individually before mixing.' },
        { name: 'Quiz Mode', description: 'Timed sub-skill drills — one type per session for the first two weeks, then mixed sets to simulate the real test.' },
        { name: 'Review Mode', description: 'Sub-skill score tracking to identify which question type needs the most drill time. Focus on your weakest type.' },
      ],
    },
  },

  RC: {
    title: 'Reading Comprehension',
    tagline: 'The strategy section. Read less, extract more.',
    icon: '📖',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'RC is not about speed-reading. It is about reading with intention and retaining what matters. The DAT gives you 3 passages with 60 minutes (20 minutes per passage). The winning strategy: spend 12-14 minutes actively reading and highlighting each passage so you truly retain the material, then fly through the questions in 6-8 minutes because you already know where everything is.',
      protocol: [
        {
          step: '1. Read the passage with purpose (12-14 minutes)',
          detail: 'Read the full passage actively — not passively. Your goal is to retain the content so well that you barely need to look back. As you read, highlight and mentally flag these key items: the topic sentence of each paragraph (usually the first sentence — it tells you what that paragraph is about), all lists or groups of items, all numbers and dates, all names (people, places, organisms, compounds), all definitions or key terms being introduced, and all transition statements (however, in contrast, therefore, as a result). These are the exact things the DAT asks questions about. If you highlight them as you go, you will already know where to find every answer.',
        },
        {
          step: '2. Passage mapping — know the layout',
          detail: 'As you read and highlight, build a mental map of the passage. Know what each paragraph covers. For example: "Paragraph 1 introduces the topic, Paragraph 2 lists the causes, Paragraph 3 gives the experiment, Paragraph 4 is the results, Paragraph 5 is the conclusion." This map is your cheat sheet. When a question asks about a specific detail, your map tells you exactly which paragraph to check.',
        },
        {
          step: '3. Fly through the questions (6-8 minutes)',
          detail: 'Because you spent real time reading and retaining, the questions should feel familiar. Most answers will come to you immediately from memory. For detail questions, your highlights and passage map point you straight to the answer — no re-reading the whole passage. Move quickly and trust what you retained.',
        },
        {
          step: '4. Use process of elimination on tough questions',
          detail: 'If an answer does not come to you right away, eliminate wrong choices fast. RC answer choices typically include: one clearly wrong, one that contradicts the passage, one that is true but does not answer this specific question, and one correct answer. Eliminate the first three. If two remain, choose the one most directly supported by the text.',
        },
        {
          step: '5. Never get stuck — hard cutoffs',
          detail: 'If a question takes more than 60 seconds, pick your best guess and move on. You should be flying through these. One hard question is not worth two easy ones. Budget per passage: 12-14 minutes reading and highlighting, 6-8 minutes answering questions.',
        },
      ],
      watchFor: [
        'Rushing through the passage to "save time" for questions. The time you invest reading and highlighting IS what makes the questions fast. Do not shortchange the reading phase.',
        'Not highlighting enough. If you skip highlighting topic sentences, lists, numbers, names, definitions, and transitions, you are making the questions harder on yourself.',
        'Going back and re-reading the whole passage for each question. If you have to do this, you did not read actively enough the first time. Your highlights and passage map should point you right to the answer.',
        'Spending more than 60 seconds on any single question. Trust your retention, pick your best answer, and move on.',
      ],
      highYield: ['Topic Sentence Identification', 'Highlighting: Lists, Numbers, Dates, Names, Definitions, Transitions', 'Passage Mapping (paragraph-by-paragraph summary)', 'Main Idea vs. Detail Questions', 'Inference Questions (what is implied, not stated)', 'Tone and Author Intent'],
      studyModes: [
        { name: 'Learn Mode', description: 'Highlighting practice — read passages and practice identifying topic sentences, lists, numbers, names, definitions, and transitions. Build your passage map before answering any questions.' },
        { name: 'Quiz Mode', description: 'Full timed passages (20 min each). Spend 12-14 minutes reading and highlighting, then 6-8 minutes on questions. Practice the real pacing from day one.' },
        { name: 'Review Mode', description: 'Question-type analysis from your MQL — identify which RC question types you are missing and whether your highlighting caught the relevant info.' },
      ],
    },
  },

  QR: {
    title: 'Quantitative Reasoning',
    tagline: 'The setup section. Solve the setup, and the math solves itself.',
    icon: '📐',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'QR is not a math test. It is a translation test. The hard part is turning a word problem into an equation, not solving the equation. Students who rush to calculate make setup errors. Students who spend 15 seconds on setup and 30 seconds on calculation score higher.',
      protocol: [
        {
          step: 'Translate before you calculate',
          detail: 'Read the problem. Write down: What are they asking for? (label the answer) What did they give me? (list the values with units) What connects them? (write the equation or relationship). This setup step prevents 70% of QR errors.',
        },
        {
          step: 'Estimate before you solve',
          detail: 'Look at the answer choices. Can you eliminate 2-3 of them just by estimating the magnitude? If the question asks about probability and one answer is 1.5, eliminate it immediately. Estimation is faster than calculation and catches wrong-path errors.',
        },
        {
          step: 'Know your high-frequency QR topics',
          detail: 'Probability, statistics (mean/median/mode/standard deviation), algebra (word problems, rate/work/distance), geometry (area, volume, angles), and applied math (percentages, ratios, unit conversions). These cover 80%+ of QR questions.',
        },
        {
          step: 'Practice mental math shortcuts',
          detail: 'Fraction-to-decimal conversions (1/8 = 0.125, 3/4 = 0.75). Percentage shortcuts (15% = 10% + 5%). Quick estimation (398 x 4 is about 400 x 4 = 1600). These save 10-20 seconds per question across the section.',
        },
        {
          step: 'Do not get stuck on any single question',
          detail: 'QR gives you 45 minutes for 40 questions (67 seconds each). If a problem takes more than 90 seconds, mark your best guess and move on. The points are equal: a hard question is not worth more than an easy one you skip.',
        },
      ],
      watchFor: [
        'The precision trap — computing exact decimals when the answer choices are spread far apart. If choices are 12, 24, 48, and 96, estimation is enough.',
        'Rushing to calculate before setting up the problem. 15 seconds of setup prevents 2 minutes of wrong-path math.',
        'Neglecting probability and statistics. These topics consistently appear and many students under-prepare them.',
      ],
      highYield: ['Probability & Combinatorics', 'Statistics (mean, median, mode, standard deviation)', 'Algebra & Word Problems', 'Geometry & Measurement', 'Percentages, Ratios, & Proportions', 'Applied Math & Conversions'],
      studyModes: [
        { name: 'Learn Mode', description: 'Problem-type classification — identify the pattern and write the setup before touching a calculator.' },
        { name: 'Quiz Mode', description: 'Mixed-topic timed sets targeting 67 seconds per question. Practice estimation before full calculation.' },
        { name: 'Review Mode', description: 'Setup-focused review from your MQL — for each missed question, pinpoint where the word-to-equation translation failed.' },
      ],
    },
  },
};

/**
 * Get the strategy guide for a specific section.
 * Returns null if section not found.
 */
export function getSectionStrategy(sectionKey) {
  return SECTION_STRATEGIES[sectionKey] || null;
}

/**
 * Get all section strategies as an ordered array.
 */
export function getAllSectionStrategies() {
  return ['Bio', 'GChem', 'OChem', 'PAT', 'RC', 'QR'].map((key) => ({
    key,
    ...SECTION_STRATEGIES[key],
  }));
}

/**
 * Determine a student's section status level based on practice test data.
 * Returns one of the statusLevels for that section.
 */
export function getSectionStatus(sectionKey, avgScore) {
  const strategy = SECTION_STRATEGIES[sectionKey];
  if (!strategy) return 'Unknown';
  const levels = strategy.statusLevels;
  if (avgScore === null || avgScore === undefined) return levels[0];
  // For 15-30 scale:
  if (avgScore < 17) return levels[0]; // Building Foundation
  if (avgScore < 20) return levels[1]; // Developing
  if (avgScore < 23) return levels[2]; // Solid
  if (avgScore < 26) return levels[3]; // Strong
  return levels[4]; // Elite
}
