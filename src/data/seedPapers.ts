import type { MarkedPaper, TacticalPrescription } from '../types/exam';
import { buildPaperSignature } from '../utils/readiness';

export const SEED_PAPERS: MarkedPaper[] = [
  {
    id: 'seed_acsi_phy_2025',
    userId: 'preview_student',
    title: 'ACS(I) Prelim 2025 Pure Physics Paper 2',
    subject: 'Pure Physics',
    paperType: 'Top-School Prelim',
    difficultyWeight: 1.2,
    questionsCorrect: 8,
    questionsWrong: 4,
    marksAwarded: 59,
    maxMarks: 80,
    percentage: 73.8,
    weakChapters: ['Electromagnetic Induction', 'Thermal Properties of Matter'],
    strictFeedback:
      'Strong quantitative work in Kinematics and D.C. Circuits, but 11 marks were forfeited in Section B qualitative explanations for omitting exact SEAB causal phrasing ("rate of change of magnetic flux linkage" and "overcome intermolecular forces of attraction").',
    contextNotes: 'Timed 1h 45min sitting under prelim exam conditions.',
    createdAt: '2026-11-18T14:20:00.000Z',
    questionBreakdown: [
      {
        qNumber: 'Q1(a)–(c)',
        topic: 'Kinematics',
        marksAwarded: 7,
        maxMarks: 7,
        isCorrect: true,
        diagnosis: 'Accurate velocity-time area computation and explicit terminal velocity force balance.',
      },
      {
        qNumber: 'Q3(b)',
        topic: 'Thermal Properties of Matter',
        marksAwarded: 0,
        maxMarks: 3,
        isCorrect: false,
        diagnosis:
          'Awarded 0/3: Wrote "heat is used to melt the ice so temperature does not rise." Missing mandatory SEAB keywords: thermal energy is absorbed to overcome intermolecular forces of attraction, increasing internal potential energy while average microscopic kinetic energy remains constant.',
      },
      {
        qNumber: 'Q6(a)–(b)',
        topic: 'Current of Electricity & D.C. Circuits',
        marksAwarded: 8,
        maxMarks: 8,
        isCorrect: true,
        diagnosis: 'Correct potential divider ratio and thermistor resistance trend.',
      },
      {
        qNumber: 'Q9(c)',
        topic: 'Electromagnetic Induction',
        marksAwarded: 1,
        maxMarks: 5,
        isCorrect: false,
        diagnosis:
          'Deducted 4 marks: Correctly identified opposing polarity via Lenz’s Law (+1) but failed to state "rate of change of magnetic flux linkage" for Faraday’s Law and omitted slip-ring polarity reversal explanation.',
      },
      {
        qNumber: 'Q11(b)',
        topic: 'Light (Reflection, Refraction & Thin Lenses)',
        marksAwarded: 5,
        maxMarks: 6,
        isCorrect: false,
        diagnosis: 'Deducted 1 mark: Critical angle stated as 41.81° instead of standard 3 s.f. (41.8°).',
      },
    ],
  },
  {
    id: 'seed_ri_amath_2025',
    userId: 'preview_student',
    title: 'Raffles Institution Prelim 2025 A-Math Paper 1',
    subject: 'A-Math',
    paperType: 'Top-School Prelim',
    difficultyWeight: 1.2,
    questionsCorrect: 9,
    questionsWrong: 3,
    marksAwarded: 68,
    maxMarks: 90,
    percentage: 75.6,
    weakChapters: ['Applications of Differentiation', 'Trigonometric Functions, Identities & Equations'],
    strictFeedback:
      'Clean algebraic fluency on polynomials and binomial expansions. Primary mark leakage comes from skipping sign-test justification for stationary points and dropping the secondary quadrant solution in R-formula equations.',
    contextNotes: '',
    createdAt: '2026-11-14T09:45:00.000Z',
    questionBreakdown: [
      {
        qNumber: 'Q2',
        topic: 'Polynomials & Partial Fractions',
        marksAwarded: 6,
        maxMarks: 6,
        isCorrect: true,
        diagnosis: 'Long division executed before partial fraction decomposition; all constants verified.',
      },
      {
        qNumber: 'Q5(b)',
        topic: 'Trigonometric Functions, Identities & Equations',
        marksAwarded: 3,
        maxMarks: 6,
        isCorrect: false,
        diagnosis:
          'Deducted 3 marks: R-formula conversion correct (R = √13, α = 33.69°), but failed to adjust domain for θ − α and rounded intermediate α to 1 d.p., causing final angle error.',
      },
      {
        qNumber: 'Q8(a)–(c)',
        topic: 'Integration Techniques & Area Under Curves',
        marksAwarded: 9,
        maxMarks: 9,
        isCorrect: true,
        diagnosis: 'Exact reverse-differentiation link established; negative area region properly inverted.',
      },
      {
        qNumber: 'Q10(b)',
        topic: 'Applications of Differentiation',
        marksAwarded: 4,
        maxMarks: 8,
        isCorrect: false,
        diagnosis:
          'Deducted 4 marks: Solved dA/dr = 0 correctly, but omitted second derivative test (d²A/dr² > 0) to prove minimum surface area and left final answer in unsimplified surd form.',
      },
    ],
  },
  {
    id: 'seed_nygh_chem_2025',
    userId: 'preview_student',
    title: 'Nanyang Girls’ Prelim 2025 Pure Chemistry Paper 2',
    subject: 'Pure Chemistry',
    paperType: 'Top-School Prelim',
    difficultyWeight: 1.2,
    questionsCorrect: 7,
    questionsWrong: 4,
    marksAwarded: 54,
    maxMarks: 80,
    percentage: 67.5,
    weakChapters: ['Electrochemistry', 'Chemical Bonding & Structure'],
    strictFeedback:
      'Stoichiometry calculations are accurate, but bonding and electrolysis explanations incurred strict zero-mark penalties for imprecise terminology ("covalent bonds break" and omitted concentration effect on halide discharge).',
    contextNotes: 'Focused strictly on SEAB 2027 SEC G3 phrasing.',
    createdAt: '2026-11-10T16:10:00.000Z',
    questionBreakdown: [
      {
        qNumber: 'Q2(b)',
        topic: 'Chemical Bonding & Structure',
        marksAwarded: 0,
        maxMarks: 3,
        isCorrect: false,
        diagnosis:
          'Awarded 0/3: Claimed "strong covalent bonds between carbon dioxide molecules require little energy to break." Fatal conceptual error—must state weak intermolecular forces of attraction between simple CO₂ molecules.',
      },
      {
        qNumber: 'Q4(a)–(c)',
        topic: 'Stoichiometry & Mole Concept',
        marksAwarded: 8,
        maxMarks: 8,
        isCorrect: true,
        diagnosis: 'Limiting reagent proved explicitly via mole ratio comparison; percentage yield accurate to 3 s.f.',
      },
      {
        qNumber: 'Q7(c)',
        topic: 'Electrochemistry',
        marksAwarded: 2,
        maxMarks: 6,
        isCorrect: false,
        diagnosis:
          'Deducted 4 marks: Incorrectly predicted O₂ gas at anode for concentrated NaCl(aq). Must cite high concentration of Cl⁻ ions causing preferential discharge over OH⁻, plus balanced ionic half-equation 2Cl⁻ → Cl₂ + 2e⁻.',
      },
    ],
  },
  {
    id: 'seed_olevel_emath_2024',
    userId: 'preview_student',
    title: 'O-Level E-Math Paper 2 2024',
    subject: 'E-Math',
    paperType: 'O-Level Past Paper',
    difficultyWeight: 1.1,
    questionsCorrect: 9,
    questionsWrong: 2,
    marksAwarded: 78,
    maxMarks: 90,
    percentage: 86.7,
    weakChapters: ['Geometrical Properties of Circles', 'Vectors in Two Dimensions'],
    strictFeedback:
      'High accuracy across PRWC and Trigonometry. Only 12 marks lost—primarily for omitting explicit geometric reason brackets in Circle Properties and an unstated ratio-of-areas common-height justification.',
    contextNotes: '',
    createdAt: '2026-11-05T11:30:00.000Z',
    questionBreakdown: [
      {
        qNumber: 'Q4(b)',
        topic: 'Geometrical Properties of Circles',
        marksAwarded: 2,
        maxMarks: 5,
        isCorrect: false,
        diagnosis:
          'Deducted 3 marks: Correct numerical angle 54.0°, but omitted explicit SEAB geometric reasons ("∠ in opposite segments", "tangent ⊥ radius") required for method credit.',
      },
      {
        qNumber: 'Q9(d)',
        topic: 'Vectors in Two Dimensions',
        marksAwarded: 2,
        maxMarks: 4,
        isCorrect: false,
        diagnosis:
          'Deducted 2 marks: Computed vector ratio correctly but failed to state "same height / common vertex" when deriving Area(△OAB) : Area(△OBC).',
      },
      {
        qNumber: 'Q10',
        topic: 'Proportion, Rate & Financial Mathematics',
        marksAwarded: 10,
        maxMarks: 10,
        isCorrect: true,
        diagnosis: 'Complete PRWC justification with explicit unit conversions and clear concluding decision.',
      },
    ],
  },
  {
    id: 'seed_cedar_bio_2025',
    userId: 'preview_student',
    title: 'Cedar Girls’ WA2 2025 Pure Biology',
    subject: 'Pure Biology',
    paperType: 'Weighted Assessment',
    difficultyWeight: 1.0,
    questionsCorrect: 6,
    questionsWrong: 2,
    marksAwarded: 34,
    maxMarks: 45,
    percentage: 75.6,
    weakChapters: ['Cell Structure & Movement of Substances', 'Respiration & Excretion in Humans'],
    strictFeedback:
      'Clear structural knowledge of the nephron, though water potential directionality was reversed in the osmosis question and "partially permeable membrane" was omitted.',
    contextNotes: '',
    createdAt: '2026-10-29T13:00:00.000Z',
    questionBreakdown: [
      {
        qNumber: 'Q2(a)',
        topic: 'Cell Structure & Movement of Substances',
        marksAwarded: 1,
        maxMarks: 4,
        isCorrect: false,
        diagnosis:
          'Deducted 3 marks: Wrote "water moves out by diffusion from high to low concentration." Must state net movement of water molecules from a region of higher water potential to lower water potential across a partially permeable membrane by osmosis.',
      },
      {
        qNumber: 'Q5(b)',
        topic: 'Respiration & Excretion in Humans',
        marksAwarded: 3,
        maxMarks: 5,
        isCorrect: false,
        diagnosis:
          'Deducted 2 marks: Mentioned ADH increases water reabsorption, but omitted "increases permeability of collecting duct walls to water" and negative feedback return to normal blood water potential.',
      },
    ],
  },
];

export const SEED_PRESCRIPTION: TacticalPrescription = {
  paperCountSignature: buildPaperSignature(SEED_PAPERS),
  headline:
    'Lock down SEAB keyword precision in Physics & Chemistry Paper 2 before adding more topical worksheets.',
  nextPaperStrategy:
    'Prioritize 2 full timed Paper 2 top-school prelims this week (Pure Chemistry 6092 and Pure Physics 6091) rather than topical drills. Your calculation accuracy is already tracking at A1 level (80%+ on structured computations), so score gains will come fastest from rehearsing full-length Section B explanation stamina under strict marking.',
  priorityChapters: [
    'Pure Physics — Electromagnetic Induction (Faraday flux-linkage phrasing & Lenz opposition)',
    'Pure Chemistry — Chemical Bonding & Electrochemistry (intermolecular vs. covalent & selective halide discharge)',
    'A-Math — Applications of Differentiation & R-Formula (second-derivative tests & domain shifts)',
  ],
  recurringHabits: [
    'Substituting informal prose for mandatory SEAB causal keywords in 3–5 mark Science explanations (costing 14 marks across last 3 papers).',
    'Rounding intermediate trigonometric/refractive values before the final 3 s.f. / 1 d.p. step.',
    'Skipping mandatory proof/justification brackets (Circle Properties reasons, d²y/dx² sign verification, common-height area statements).',
  ],
  updatedAt: '2026-11-18T14:25:00.000Z',
};
