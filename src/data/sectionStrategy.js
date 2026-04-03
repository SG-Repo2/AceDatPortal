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
      premise: 'Bio is the widest section on the DAT — it covers more topics than any other section. You cannot memorize everything, and you should not try. The goal is to build strong systems-level understanding, lock in the facts that show up on every single test, and then use your MQL data to surgically fill the gaps that are costing you points.',
      protocol: [
        {
          step: '1. Organize by organ system, not by chapter',
          detail: 'The DAT tests systems thinking. Group your review around cardiovascular, respiratory, nervous, endocrine, digestive, reproductive, musculoskeletal, immune, and renal systems. For each system, know four things: structure (what are the parts), function (what does it do), regulation (what controls it — hormones, nerves, feedback loops), and what happens when it breaks down.',
        },
        {
          step: '2. Lock in the facts that appear on every DAT',
          detail: 'Certain topics show up on virtually every test. These are non-negotiable: the stages of mitosis and meiosis (know the differences cold), cell organelle functions, membrane transport (passive vs. active, osmosis, endocytosis), the major hormone pathways (insulin, thyroid, cortisol, reproductive hormones), action potential steps, blood flow through the heart and lungs, Hardy-Weinberg equilibrium, DNA replication and transcription/translation, and basic inheritance patterns (Mendelian, codominance, epistasis, sex-linked). If you know these topics inside out, you have a floor of 17-18 before you even study anything else.',
        },
        {
          step: '3. Do not sleep on developmental biology',
          detail: 'Embryology is sneaky high-yield. Students skip it because it feels obscure, and it costs them 2-3 questions every time. Know the basics: fertilization, cleavage, blastulation, gastrulation (ectoderm, mesoderm, endoderm and what each becomes), neurulation, and the key induction events. This is free points if you learn it, and painful points lost if you skip it.',
        },
        {
          step: '4. Use active recall, not passive re-reading',
          detail: 'After reviewing a topic, close your notes and write down everything you remember. The gap between what you studied and what you can recall is your actual knowledge. Passive re-reading and highlighting creates a dangerous illusion of mastery. If you cannot explain it from memory, you do not know it yet.',
        },
        {
          step: '5. Use your MQL to target, not to spiral',
          detail: 'After each practice test, log missed Bio questions. If 4 of your 6 misses are endocrine, that is your focus for the week. Do not re-review all of Bio because you missed some Bio questions. Your MQL tells you exactly where your points are hiding — go get them.',
        },
        {
          step: '6. Do timed section practice weekly',
          detail: 'Bio gives you 90 seconds per question. Practice under time pressure so you learn to move through easy questions fast and bank time for harder ones. On the real test, do a first pass answering everything you know immediately, flag the tough ones, then come back.',
        },
      ],
      watchFor: [
        'Bio anxiety spiral — spending 3+ hours per day on Bio because it feels like there is always more. Set a hard cap on Bio review time. Diminishing returns hit fast.',
        'Passive re-reading instead of active recall. If you are just highlighting notes, you are creating an illusion of mastery that will collapse on test day.',
        'Skipping embryology and developmental biology. It shows up every time and students who skip it give away 2-3 free questions.',
        'Trying to memorize every taxonomy detail and plant biology minutiae. These are lower yield. Focus on high-yield systems first, and only add taxonomy detail if your MQL shows you are losing points there.',
      ],
      highYield: ['Cell Biology (mitosis/meiosis, organelles, membrane transport)', 'Genetics & Inheritance (Mendelian, codominance, epistasis, sex-linked)', 'Anatomy & Physiology (organ systems, hormones, action potentials)', 'Developmental Biology (embryology — do not skip this)', 'Ecology, Evolution, & Classification (Hardy-Weinberg, natural selection)', 'DNA/RNA (replication, transcription, translation)'],
      testDayTip: 'First pass: answer every question you know immediately without overthinking. Flag anything that requires more than 30 seconds of thought. Second pass: come back to flagged questions with your remaining time. Do not let one tough genetics question eat 3 minutes — move and come back.',
      studyModes: [
        { name: 'Learn Mode', description: 'Systems-based content review with concept mapping. Organize by organ system. Lock in the non-negotiable facts (mitosis/meiosis stages, hormone pathways, action potentials, Hardy-Weinberg) first.' },
        { name: 'Quiz Mode', description: 'Timed question banks organized by system. Practice under the 90-second-per-question DAT pace. Mix in embryology questions — do not skip them.' },
        { name: 'Review Mode', description: 'MQL-driven gap-fill targeting your most-missed concepts. Let your error data guide your review, not your anxiety about what feels hard.' },
      ],
    },
  },

  GChem: {
    title: 'General Chemistry',
    tagline: 'The calculation section. Speed and setup beat memorization.',
    icon: '⚗️',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'GChem on the DAT is roughly 80% conceptual and 20% calculation. Most students over-invest in memorizing formulas and under-invest in understanding when and why to use them. The highest-ROI skill is fast problem setup — 15 seconds of setup prevents 2 minutes of wrong-path math. Know which topics are purely conceptual (periodic trends, bonding theory, intermolecular forces) and which require math (stoichiometry, gas laws, equilibrium calculations, electrochemistry), and train each type differently.',
      protocol: [
        {
          step: '1. Master the conceptual frameworks first',
          detail: 'For every topic, you should be able to answer three questions without looking at notes: What is the underlying principle? What are the key relationships? When does this show up on the DAT? The big conceptual areas: acid-base chemistry (strong vs. weak, conjugate pairs, buffer logic), thermodynamics (enthalpy, entropy, Gibbs free energy — know the signs), kinetics (rate laws, activation energy, catalysts), equilibrium (Le Chatelier, what shifts what), electrochemistry (galvanic vs. electrolytic, which way do electrons flow), and atomic/molecular structure (electron configurations, orbital hybridization, VSEPR).',
        },
        {
          step: '2. Use the periodic table — it is your cheat sheet',
          detail: 'You have access to the periodic table during the DAT. Use it. Electronegativity trends, atomic radius, ionization energy, electron affinity — you do not need to memorize these if you understand the trends. When a question asks which element is most electronegative, do not guess from memory. Look at the table and apply the trend (increases up and to the right). The periodic table also gives you atomic masses for stoichiometry calculations. Students forget it is there and try to do everything from memory.',
        },
        {
          step: '3. Build a rapid problem-setup habit',
          detail: 'Before calculating anything, spend 15 seconds on setup: What are they asking for? (label the answer with units) What did they give me? (list values with units) What equation connects them? This single habit prevents the most common GChem mistake — jumping into math before understanding the problem and ending up 2 minutes down the wrong path.',
        },
        {
          step: '4. Practice estimation before exact calculation',
          detail: 'Many DAT GChem questions can be solved by elimination using rough estimates. If the answer choices are 0.1, 1.0, 10, and 100, you do not need a precise calculation — just get the order of magnitude right. If a question asks for pH and the choices are 2, 5, 9, and 12, knowing whether the solution is acidic or basic immediately eliminates half the options. Train yourself to estimate before computing.',
        },
        {
          step: '5. Categorize your errors by type, not by topic',
          detail: 'A "stoichiometry error" might actually be a unit conversion mistake (Silly Mistake) or a conceptual gap about limiting reagents (Knowledge Gap). Your MQL error type matters more than the topic label. If you keep missing equilibrium questions, ask: is it because you do not understand Le Chatelier (concept gap), or because you are setting up the ICE table wrong (execution error)? The fix is completely different.',
        },
        {
          step: '6. Do interleaved practice, not blocked',
          detail: 'Real DAT GChem questions mix topics randomly. One question is acid-base, the next is thermodynamics, the next is electrochemistry. If you only practice in blocked sets (all acid-base, then all thermo), you never learn to identify what type of problem you are looking at. Practice in mixed sets so topic recognition becomes automatic.',
        },
      ],
      watchFor: [
        'The calculation trap — spending 3+ minutes on a single computation. If you cannot set up the solution in 30 seconds, flag it and move on. Come back with remaining time.',
        'Over-memorizing formulas without understanding when to apply them. The DAT tests whether you know why an equation works, not just what it looks like.',
        'Forgetting you have the periodic table. It gives you trends, atomic masses, and eliminates pure memorization for many questions.',
        'Doing blocked practice (all acid-base, then all thermo). The real DAT mixes topics — train the way you will be tested.',
      ],
      highYield: ['Acid-Base Chemistry (pH, buffers, titrations, strong vs. weak)', 'Thermodynamics & Thermochemistry (enthalpy, entropy, Gibbs — know the signs)', 'Chemical Kinetics (rate laws, activation energy, catalysts)', 'Equilibrium (Ksp, Kp, Kc, Le Chatelier\'s Principle)', 'Electrochemistry (galvanic vs. electrolytic, cell potentials)', 'Atomic Structure & Periodicity (electron config, trends, VSEPR)', 'Stoichiometry & Gas Laws (limiting reagents, PV=nRT)'],
      testDayTip: 'Use the periodic table. It is sitting right there and it answers half the "which element" questions for you. For calculation questions, estimate first — look at the answer choices and see if you can eliminate 2-3 before doing any math. If a calculation is taking more than 90 seconds, flag it and move on.',
      studyModes: [
        { name: 'Learn Mode', description: 'Conceptual review with worked examples. For each topic, separate what is purely conceptual (trends, bonding) from what requires math (stoichiometry, gas laws). Understand principles first, then practice calculations.' },
        { name: 'Quiz Mode', description: 'Mixed-topic timed problem sets. Practice the 15-second setup habit and estimation before calculation. No blocked sets — mix everything.' },
        { name: 'Review Mode', description: 'Error-type analysis from your MQL. For each miss, identify: was it a concept gap or an execution error? The fix is different for each.' },
      ],
    },
  },

  OChem: {
    title: 'Organic Chemistry',
    tagline: 'The pattern section. Think in decision trees, not flashcards.',
    icon: '🔬',
    statusLevels: ['Building Foundation', 'Developing', 'Solid', 'Strong', 'Elite'],
    approach: {
      premise: 'OChem is the most systematizable section on the DAT. Students who memorize 200 reactions fail. Students who learn 5 decision patterns and apply them to any reaction succeed. Your goal is to build a decision tree, not a reaction encyclopedia. But do not forget: the DAT also tests lab techniques and spectroscopy — students who only drill reactions get blindsided by these.',
      protocol: [
        {
          step: '1. Identify the molecule type',
          detail: 'Before anything else: Is this an alkane, alkene, alkyne, aromatic, alcohol, ether, aldehyde, ketone, carboxylic acid, ester, amine, or amide? The molecule type determines which reaction families are possible. If you cannot classify the starting material, you cannot predict the product.',
        },
        {
          step: '2. Identify the reaction type',
          detail: 'Is this a substitution, elimination, addition, oxidation/reduction, or rearrangement? For substitution: SN1 or SN2? For elimination: E1 or E2? This single classification step eliminates 80% of wrong answers. If you cannot name the reaction type, you are guessing.',
        },
        {
          step: '3. Check the conditions',
          detail: 'Reagents, solvents, and temperature are not decoration — they tell you the answer. Strong base + primary substrate = E2 or SN2. Weak base + tertiary substrate = E1 or SN1. Protic solvent favors SN1/E1. Aprotic solvent favors SN2/E2. Heat generally pushes toward elimination. Learn the condition rules, not individual reactions.',
        },
        {
          step: '4. Apply electrophile/nucleophile logic',
          detail: 'Every organic reaction is an electron-rich species attacking an electron-poor species. Identify the nucleophile (electron donor) and electrophile (electron acceptor). If you can identify these two players, you can predict the product even for reactions you have never seen before. This is the single most powerful concept in OChem.',
        },
        {
          step: '5. Predict the product and verify',
          detail: 'Draw the product. Check three things: Does it have the right number of carbons? Is stereochemistry correct (retention, inversion, or racemization)? Does the product make sense given the conditions? If the answer does not look right, go back to step 2 and reclassify.',
        },
        {
          step: '6. Know your lab techniques and spectroscopy',
          detail: 'The DAT tests lab techniques and spectroscopy, and students who only drill reactions get caught off guard. Know the basics of: IR spectroscopy (broad O-H peak vs. sharp C=O peak — what functional group is present?), NMR (number of unique hydrogens, splitting patterns), mass spectrometry (molecular weight determination, fragmentation patterns), and common lab techniques (distillation, extraction, chromatography, recrystallization). These are not the majority of questions, but they are easy points if you know them and painful misses if you do not.',
        },
      ],
      watchFor: [
        'Memorization addiction — making flashcards for individual reactions instead of practicing the decision tree on novel problems. The decision tree works on reactions you have never seen. Flashcards do not.',
        'Skipping the classification step and jumping straight to product prediction. If you cannot name the reaction type, you are guessing.',
        'Ignoring stereochemistry. Many DAT OChem questions hinge on whether the product has retention, inversion, or racemization. Always check.',
        'Not studying lab techniques and spectroscopy. These questions show up every time and they are free points if you prepared for them.',
      ],
      highYield: ['SN1/SN2/E1/E2 Decision Framework', 'Carbonyl Chemistry (aldehydes, ketones, carboxylic acid derivatives)', 'Aromatic Chemistry (EAS, directing effects)', 'Stereochemistry (R/S, E/Z, optical activity)', 'Oxidation/Reduction Patterns', 'Acid-Base Ranking (pKa trends)', 'Lab Techniques (distillation, extraction, chromatography)', 'Spectroscopy Basics (IR, NMR, mass spec)'],
      testDayTip: 'Run the decision tree on every question — even if you think you recognize the reaction from memory. The tree catches the trick questions that memory misses. For spectroscopy questions, start with IR (what functional group?) then NMR (how many unique environments?). Do not overthink these — they test basics, not advanced interpretation.',
      studyModes: [
        { name: 'Learn Mode', description: 'Decision tree walkthrough — classify the molecule, reaction type, and conditions before solving. Every time. Also review lab techniques and spectroscopy basics.' },
        { name: 'Quiz Mode', description: 'Reaction prediction sets: given reactants + conditions, predict the product using the 5-step framework. Include spectroscopy identification questions in the mix.' },
        { name: 'Review Mode', description: 'MQL-driven gap analysis — identify which decision tree step is breaking down for your missed questions. Separate reaction misses from lab/spectroscopy misses.' },
      ],
      decisionTree: {
        title: 'The OChem Decision Tree',
        description: 'Use this framework for every OChem reaction question. Do not skip steps. The goal is systematic classification, not pattern matching from memory.',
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
      premise: 'PAT is the most improvable section on the DAT. It is not about natural spatial ability — it is about learning specific visual techniques for 6 question types and drilling them under time pressure. Students who train PAT systematically gain 3-5 points. Students who just "practice PAT" without learning the techniques plateau fast.',
      protocol: [
        {
          step: '1. Learn the specific technique for each sub-skill',
          detail: 'Each of the 6 PAT question types has its own technique. Do not just "practice" — learn the right approach for each one before you start drilling.',
        },
        {
          step: '2. Keyholes (Apertures) — check 3 things in order',
          detail: 'First, check the overall outline shape — does the object even fit through this opening? Eliminate any keyhole that is clearly the wrong shape. Second, check the thinnest dimension of the object — the keyhole must be at least that wide at every point. Third, check for protruding features (bumps, notches, extensions) — each one must have a matching feature in the keyhole. Checking these three things in order eliminates wrong answers fast.',
        },
        {
          step: '3. Top/Front/End Views — find the distinguishing feature',
          detail: 'Do not try to mentally rotate the entire object. Instead, look for one distinguishing feature (a notch, a hole, a step, an angled edge) and check which answer choice shows that feature from the correct viewing angle. One feature is usually enough to eliminate 3 of 4 choices. If two choices remain, find a second distinguishing feature.',
        },
        {
          step: '4. Angle Ranking — bracket with reference angles',
          detail: 'Use 90 degrees (a right angle) and 45 degrees (half a right angle) as reference anchors. For each angle in the set, decide: is it less than 45, between 45 and 90, or greater than 90? This bracketing immediately ranks most sets. For angles that are close together, compare them directly to each other rather than estimating exact degrees.',
        },
        {
          step: '5. Hole Punching — use a grid and track folds',
          detail: 'Mentally label the paper as a grid (top-left, top-right, bottom-left, bottom-right). When the paper folds, track which grid sections overlap. When a hole is punched, mark it on all overlapping sections. Then mentally unfold — each marked section gets a hole. The key is tracking the fold sequence carefully. If you lose track of which sections overlap, start over from the first fold.',
        },
        {
          step: '6. Cube Counting — count by layers, not individually',
          detail: 'Do not try to count every cube one by one. Instead, organize by layers: bottom layer has how many cubes? Second layer? Third layer? Within each layer, count systematically left to right, front to back. For "how many cubes have exactly N painted faces" questions, remember: corner cubes have 3 faces, edge cubes have 2 faces, face cubes have 1 face, interior cubes have 0 faces.',
        },
        {
          step: '7. Pattern Folding — check edges and orientation',
          detail: 'Start by identifying one unique face (a face with a distinctive pattern or marking). Find that face in the answer choices. Then check: do the adjacent faces in the unfolded pattern match the adjacent faces on the folded shape? Pay close attention to the orientation of patterns on each face — a triangle pointing up vs. pointing down is a common trap.',
        },
        {
          step: '8. Daily drills, not marathon sessions',
          detail: 'PAT improves through daily repetition, not marathon sessions. 15-20 minutes per day is more effective than 90 minutes once a week. For the first two weeks, focus on one sub-skill per day. After that, mix all types together to simulate the real test.',
        },
      ],
      watchFor: [
        'Spending all PAT time on keyholes because they feel hardest. Keyholes are only 15 of 90 questions. Do not let one sub-skill eat your entire prep time.',
        'Doing marathon PAT sessions (90+ min) instead of daily 15-20 minute drills. Frequency beats duration for spatial skills.',
        'Not learning the specific technique for each type. "Practicing" without a technique is just staring at shapes hoping to get better. It does not work.',
        'Not tracking time per question type. Some types are faster (angle ranking, cube counting) and some are slower (keyholes). Know your pace so you can budget time on test day.',
      ],
      highYield: ['Keyholes (Apertures) — 15 questions: check outline, thinnest dimension, protruding features', 'Top/Front/End Views — 15 questions: find the distinguishing feature', 'Angle Ranking — 15 questions: bracket with 45° and 90° references', 'Hole Punching — 15 questions: grid tracking through fold sequence', 'Cube Counting — 15 questions: count by layers, know the painted-face rules', 'Pattern Folding — 15 questions: match unique faces and check edge orientation'],
      testDayTip: 'Do your fastest sub-skill types first to bank time. The PAT section is not ordered by question type — you can skip around. If angle ranking and cube counting are your fastest, knock those out first, then use the extra seconds on keyholes and hole punching. Know your order before you sit down.',
      studyModes: [
        { name: 'Learn Mode', description: 'Technique walkthrough for each sub-skill with worked examples. Learn the specific approach (3-check keyhole method, grid tracking for hole punching, layer counting for cubes) before drilling.' },
        { name: 'Quiz Mode', description: 'Timed sub-skill drills — one type per session for the first two weeks, then mixed 90-question sets at 40 seconds per question to simulate the real test.' },
        { name: 'Review Mode', description: 'Sub-skill score tracking to identify which question type needs the most drill time. Focus on your weakest type but do not neglect your strengths — they are your time bank.' },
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
        'Panicking when the topic is unfamiliar. You will get passages about topics you have never studied — deep-sea organisms, ancient civilizations, obscure physics. This is normal. The strategy works on ANY passage because the answers are always in the text. You do not need background knowledge. Read, highlight, map, and the answers will be there.',
      ],
      highYield: ['Topic Sentence Identification', 'Highlighting: Lists, Numbers, Dates, Names, Definitions, Transitions', 'Passage Mapping (paragraph-by-paragraph summary)', 'Main Idea vs. Detail Questions', 'Inference Questions (what is implied, not stated)', 'Tone and Author Intent', 'Vocabulary in Context'],
      testDayTip: 'Do not panic if a passage topic is completely unfamiliar. The highlighting strategy works on any topic because every answer is in the text. Stick to your 12-14 minute read, highlight everything on the checklist, build your map, and fly through the questions. The strategy does not care what the passage is about — it works every time.',
      studyModes: [
        { name: 'Learn Mode', description: 'Highlighting practice — read passages and practice identifying topic sentences, lists, numbers, names, definitions, and transitions. Build your passage map before answering any questions.' },
        { name: 'Quiz Mode', description: 'Full timed passages (20 min each). Spend 12-14 minutes reading and highlighting, then 6-8 minutes on questions. Practice the real pacing from day one. Use passages on unfamiliar topics to build confidence.' },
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
      premise: 'QR is not a math test. It is a translation test. The hard part is turning a word problem into an equation, not solving the equation. Students who rush to calculate make setup errors. Students who spend 15 seconds on setup and 30 seconds on calculation score higher. You have an on-screen calculator — know when to use it and when mental math is faster.',
      protocol: [
        {
          step: '1. Translate before you calculate',
          detail: 'Read the problem. Write down three things: What are they asking for? (label the answer with units) What did they give me? (list the values with units) What connects them? (write the equation or relationship). This 15-second setup step prevents 70% of QR errors. If you skip it and jump straight to math, you will end up 2 minutes down the wrong path.',
        },
        {
          step: '2. Look at the answer choices before solving',
          detail: 'The answer choices tell you how precise you need to be. If the choices are 12, 24, 48, and 96, estimation is enough — do not waste time computing an exact decimal. If a question asks about probability and one answer is 1.5, eliminate it immediately (probability cannot exceed 1). This takes 5 seconds and can eliminate 2-3 wrong answers before you do any math.',
        },
        {
          step: '3. Watch for common DAT QR traps',
          detail: 'The DAT loves specific traps: unit conversion bait (mixing inches and feet, or minutes and hours in the same problem — always check your units match), probability vs. combinatorics confusion (is it "how many ways" or "what is the chance" — these use different formulas), "approximately" questions (these are telling you to estimate, not compute exactly), and data interpretation questions that test whether you can read a table or graph correctly before doing any math. Knowing these traps exist means you will not fall for them.',
        },
        {
          step: '4. Know when to use the calculator vs. mental math',
          detail: 'You have an on-screen calculator on the DAT. Use it for multi-step calculations, long division, and anything with decimals. But for simple operations, mental math is faster than clicking through the calculator interface. Know your shortcuts: fraction-to-decimal conversions (1/8 = 0.125, 3/4 = 0.75), percentage shortcuts (15% = 10% + 5%), and quick estimation (398 x 4 is about 400 x 4 = 1600). The calculator is a tool, not a crutch — use it strategically.',
        },
        {
          step: '5. Know your high-frequency QR topics',
          detail: 'These cover 80%+ of QR questions: probability and combinatorics (permutations, combinations, basic probability rules), statistics (mean, median, mode, standard deviation, interpreting data), algebra and word problems (rate/work/distance, systems of equations), geometry (area, volume, angles, coordinate geometry), and applied math (percentages, ratios, proportions, unit conversions). If you are solid on these five areas, you have the section covered.',
        },
        {
          step: '6. Do not get stuck — hard cutoffs',
          detail: 'QR gives you 45 minutes for 40 questions (67 seconds each). If a problem takes more than 90 seconds, mark your best guess and move on. The points are equal: a hard question is not worth more than an easy one you skip. First pass: answer everything you can do quickly. Second pass: come back to flagged questions.',
        },
      ],
      watchFor: [
        'The precision trap — computing exact decimals when the answer choices are spread far apart. Look at the choices first.',
        'Rushing to calculate before setting up the problem. 15 seconds of setup prevents 2 minutes of wrong-path math.',
        'Unit conversion mistakes — the DAT loves mixing units in the same problem (inches and feet, minutes and hours). Always check that your units match before calculating.',
        'Confusing permutations and combinations. If order matters, it is a permutation. If order does not matter, it is a combination. Get this wrong and you will be off by a factor of n!.',
        'Neglecting data interpretation. Some QR questions just show you a table or graph and ask you to read it correctly. The math is easy — the test is whether you read the data right.',
        'Over-relying on the calculator for simple math. Clicking through the on-screen calculator for 2 + 3 wastes time. Use mental math for simple operations.',
      ],
      highYield: ['Probability & Combinatorics (permutations vs. combinations — know the difference)', 'Statistics (mean, median, mode, standard deviation, data interpretation)', 'Algebra & Word Problems (rate/work/distance, systems of equations)', 'Geometry & Measurement (area, volume, angles, coordinate geometry)', 'Percentages, Ratios, & Proportions', 'Unit Conversions (watch for mixed units — the DAT loves this trap)', 'Data Interpretation (reading tables and graphs correctly)'],
      testDayTip: 'First pass: answer every question you can solve in under 60 seconds. Flag anything that needs more time. Second pass: come back to flagged questions with your remaining time. Always look at the answer choices before calculating — they tell you how precise you need to be. Use the calculator for multi-step math, mental math for simple operations.',
      studyModes: [
        { name: 'Learn Mode', description: 'Problem-type classification — identify the pattern and write the setup before touching the calculator. Practice distinguishing permutations from combinations, and spotting unit conversion traps.' },
        { name: 'Quiz Mode', description: 'Mixed-topic timed sets targeting 67 seconds per question. Practice estimation, answer-choice elimination, and strategic calculator use.' },
        { name: 'Review Mode', description: 'Setup-focused review from your MQL — for each missed question, pinpoint where the word-to-equation translation failed. Separate concept errors from calculation errors from trap errors.' },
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
