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
      watchFor: 'Bio anxiety spiral: spending 3+ hours per day on Bio because it feels like there is always more. Set a hard cap on Bio review time and trust your MQL to guide you to the highest-ROI topics.',
      highYield: ['Cell Biology & Molecular Biology', 'Genetics & Inheritance', 'Anatomy & Physiology (organ systems)', 'Developmental Biology', 'Ecology, Evolution, & Classification'],
      studyModes: {
        learn: 'Systems-based content review with concept mapping',
        quiz: 'Timed question banks organized by system',
        review: 'MQL-driven gap-fill targeting missed concepts',
      },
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
      watchFor: 'The calculation trap: spending 3+ minutes on a single computation. If you cannot set up the solution in 30 seconds, flag it and move on. Come back with fresh eyes.',
      highYield: ['Acid-Base Chemistry (pH, buffers, titrations)', 'Thermodynamics & Thermochemistry', 'Chemical Kinetics', 'Equilibrium (Ksp, Kp, Kc)', 'Electrochemistry (galvanic/electrolytic)', 'Atomic Structure & Periodicity'],
      studyModes: {
        learn: 'Conceptual review with worked examples and principle mapping',
        quiz: 'Mixed-topic timed problem sets with estimation practice',
        review: 'Error-type analysis from MQL to distinguish knowledge gaps from execution errors',
      },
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
      watchFor: 'Memorization addiction: spending hours making flashcards for individual reactions instead of practicing the decision tree on novel problems. If you cannot classify a reaction you have never seen, your flashcards are not working.',
      highYield: ['SN1/SN2/E1/E2 Decision Framework', 'Carbonyl Chemistry (aldehydes, ketones, carboxylic acid derivatives)', 'Aromatic Chemistry (EAS, directing effects)', 'Stereochemistry (R/S, E/Z, optical activity)', 'Oxidation/Reduction Patterns', 'Acid-Base Ranking (pKa trends)'],
      studyModes: {
        learn: 'Decision tree walkthrough: classify before solving, every time',
        quiz: 'Reaction prediction sets: given reactants + conditions, predict product',
        review: 'MQL-driven gap analysis: which decision tree step is breaking down?',
      },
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
      watchFor: 'Spending all PAT time on keyholes because they feel hardest. Keyholes are only 15 of 90 questions. Improving your weakest sub-skill by 2 questions is worth more than improving your hardest by 1.',
      highYield: ['Keyholes (Apertures) — 15 questions', 'Top/Front/End Views — 15 questions', 'Angle Ranking — 15 questions', 'Hole Punching — 15 questions', 'Cube Counting — 15 questions', 'Pattern Folding — 15 questions'],
      studyModes: {
        learn: 'Strategy walkthrough for each sub-skill type with worked examples',
        quiz: 'Timed sub-skill drills (one type at a time, then mixed)',
        review: 'Sub-skill score tracking to identify which type needs the most drill time',
      },
    },
  },

  RC: {
    title: 'Reading Comprehension',
    tagline: 'The strategy section. Read less, extract more.',
    icon: '📖',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'RC is not about reading fast. It is about reading strategically. The DAT gives you 3 passages with 50 minutes (16-17 minutes per passage). Students who try to understand every sentence run out of time. Students who map the passage structure and then hunt for answers score higher with time to spare.',
      protocol: [
        {
          step: '1. Skim for structure first (2-3 minutes)',
          detail: 'Read the first sentence of each paragraph. Identify: What is this passage about? What are the main sections? Where does the argument shift? Build a mental map of where information lives. Do not try to understand details yet.',
        },
        {
          step: '2. Read the questions before deep reading',
          detail: 'Scan all questions for this passage. Note what they ask about: specific facts, main idea, tone, inference, or vocabulary. This tells you which paragraphs to read carefully and which to skim.',
        },
        {
          step: '3. Hunt for answers, do not re-read the whole passage',
          detail: 'For each question, go directly to the relevant paragraph (your structure map tells you where). Read that section carefully. Answer the question. Do not re-read the entire passage for each question.',
        },
        {
          step: '4. Use process of elimination aggressively',
          detail: 'RC answer choices often include: one clearly wrong, one that contradicts the passage, one that is true but does not answer this question, and one correct answer. Eliminate the first three. If two remain, choose the one most directly supported by the text.',
        },
        {
          step: '5. Manage your time with hard cutoffs',
          detail: 'If a question takes more than 90 seconds, pick your best guess and move on. One hard question is not worth two easy questions. Budget: 3 minutes for passage mapping, 12-14 minutes for questions, per passage.',
        },
      ],
      watchFor: 'Reading every word carefully on the first pass. This is the #1 time killer. Your first pass should be structural (what is where), not comprehensive (what does it all mean).',
      highYield: ['Passage Structure Mapping', 'Main Idea vs. Detail Questions', 'Inference Questions (what is implied, not stated)', 'Tone and Author Intent', 'Vocabulary in Context'],
      studyModes: {
        learn: 'Passage mapping practice: skim structure, predict question types',
        quiz: 'Full timed passages (16-17 min each) with strict cutoffs',
        review: 'Question-type analysis: which RC question types are you missing and why?',
      },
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
      watchFor: 'The precision trap: trying to compute an exact decimal when the answer choices are spread far apart. If choices are 12, 24, 48, and 96, you do not need the third decimal place.',
      highYield: ['Probability & Combinatorics', 'Statistics (mean, median, mode, standard deviation)', 'Algebra & Word Problems', 'Geometry & Measurement', 'Percentages, Ratios, & Proportions', 'Applied Math & Conversions'],
      studyModes: {
        learn: 'Problem-type classification: identify the pattern before solving',
        quiz: 'Mixed-topic timed sets with 67-second-per-question target',
        review: 'Setup-focused review: for each missed question, identify where the translation went wrong',
      },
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
