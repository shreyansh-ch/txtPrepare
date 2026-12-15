import type { GradedPaper, OverallFeedback, SubjectFilter } from './types';

export const SEED_PAPERS: GradedPaper[] = [
  {
    id: 'seed_amath_01',
    userId: 'preview_student',
    title: 'ACS(I) Prelim 2025 A Maths Paper 1',
    subject: 'A Maths',
    fileName: 'ACSI_Prelim_2025_AMaths_P1.pdf',
    totalQuestionsAttempted: 11,
    questionsCorrect: 8,
    questionsWrong: 3,
    marksAwarded: 73,
    maxMarks: 90,
    percentage: 81.1,
    weakChapters: ['Differentiation', 'Trigonometry', 'Logarithms & Surds'],
    mistakeSummary: [
      {
        chapter: 'Differentiation',
        mistakeType: 'Algebraic Slip',
        count: 1,
        explanation: 'Dropped negative sign during quotient rule expansion on the numerator of d/dx[(2x-1)/(x^2+3)].',
      },
      {
        chapter: 'Trigonometry',
        mistakeType: 'Conceptual Error',
        count: 1,
        explanation: 'Missed the shifted domain range when solving R-formula equation for 2x - 35.3°.',
      },
      {
        chapter: 'Logarithms & Surds',
        mistakeType: 'Incomplete Working',
        count: 1,
        explanation: 'Solved quadratic in log₂x accurately but forgot to reject the negative argument x = -2.',
      },
    ],
    longitudinalTrendNote:
      'Notable improvement on Differentiation stationary-point checks (+4 marks compared to your RI Prelim Paper 2), though the recurring negative-sign slip in quotient rule algebra appeared again in Q7(b). Trigonometry domain shifting remains your most persistent A Maths gap across 2 consecutive papers.',
    overallPaperFeedback:
      'Strong A1-track algebraic fluency across Binomial Expansion, Partial Fractions, and Coordinate Geometry. All 17 marks lost came from three fixable high-value questions—two sign/domain omissions and one unrejected invalid logarithmic root.',
    questionBreakdown: [
      {
        qNumber: 'Q1–Q4',
        topic: 'Quadratics & Binomial Theorem',
        marksAwarded: 26,
        maxMarks: 26,
        isCorrect: true,
        mistakeType: 'None',
        handwritingObservation: 'Clear, line-by-line discriminant setup and clean general term expansion for x³.',
        whyItHappened: 'All method and accuracy checkpoints satisfied with exact simplified fractions.',
        targetedCorrection: 'Maintain this exact pacing and explicit inequality sign verification.',
      },
      {
        qNumber: 'Q7(b)',
        topic: 'Differentiation',
        marksAwarded: 3,
        maxMarks: 7,
        isCorrect: false,
        mistakeType: 'Algebraic Slip',
        handwritingObservation: 'Wrote v(du/dx) - u(dv/dx) = (x²+3)(2) - (2x-1)(2x) then expanded -(2x-1)(2x) as -4x² - 2x.',
        whyItHappened: 'Distributing the leading minus sign across both terms of (2x-1)(2x) flipped -(-2x) to -2x instead of +2x, cascading into wrong stationary values.',
        targetedCorrection: 'Always keep brackets around the second product: -(4x² - 2x) = -4x² + 2x before collecting like terms.',
      },
      {
        qNumber: 'Q9(c)',
        topic: 'Trigonometry',
        marksAwarded: 2,
        maxMarks: 8,
        isCorrect: false,
        mistakeType: 'Conceptual Error',
        handwritingObservation: 'Correctly found R = √13 and α = 33.7°, then solved 2x - 33.7° within 0° to 360° instead of -33.7° to 686.3°.',
        whyItHappened: 'Failed to transform the interval 0° ≤ x ≤ 360° for the compound angle 2x - α, omitting two valid principal solutions.',
        targetedCorrection: 'Write the transformed domain inequality at the top of the working before listing reference angles.',
      },
      {
        qNumber: 'Q10(a)',
        topic: 'Logarithms & Surds',
        marksAwarded: 4,
        maxMarks: 6,
        isCorrect: false,
        mistakeType: 'Incomplete Working',
        handwritingObservation: 'Factored (x - 8)(x + 2) = 0 cleanly and boxed both x = 8 and x = -2 as final answers.',
        whyItHappened: 'Did not verify solutions against the logarithm domain constraint x > 0.',
        targetedCorrection: 'Append an explicit line "(rejected since log₂(x) requires x > 0)" before concluding x = 8.',
      },
    ],
    contextNotes: '',
    createdAt: '2026-12-12T09:15:00.000Z',
  },
  {
    id: 'seed_emath_01',
    userId: 'preview_student',
    title: 'O-Level E Maths Paper 2 2025',
    subject: 'E Maths',
    fileName: 'OLevel_EMaths_P2_2025.pdf',
    totalQuestionsAttempted: 10,
    questionsCorrect: 8,
    questionsWrong: 2,
    marksAwarded: 79,
    maxMarks: 90,
    percentage: 87.8,
    weakChapters: ['Vectors', 'Mensuration'],
    mistakeSummary: [
      {
        chapter: 'Vectors',
        mistakeType: 'Conceptual Error',
        count: 1,
        explanation: 'Confused ratio of areas of similar triangles (k²) with ratio of triangles sharing a common height (k).',
      },
      {
        chapter: 'Mensuration',
        mistakeType: 'Rounding / Units Error',
        count: 1,
        explanation: 'Rounded intermediate slant height to 3 s.f. too early, causing final surface area to drift by 0.4 cm².',
      },
    ],
    longitudinalTrendNote:
      'Strong upward trend (+6.7% over your last E Maths prelim). Careless arithmetic slips seen in your earlier E Maths paper were completely eliminated here, while Vectors area-ratio reasoning remains the sole recurring E Maths conceptual weak spot.',
    overallPaperFeedback:
      'Highly dependable E Maths execution across Algebra, Matrices, Statistics, and Real-World Problem Solving. Tightening intermediate precision (keep 5 s.f. until the final line) and Vectors common-height area justification will push this past 92%.',
    questionBreakdown: [
      {
        qNumber: 'Q1–Q6',
        topic: 'Number & Algebra / Statistics',
        marksAwarded: 54,
        maxMarks: 54,
        isCorrect: true,
        mistakeType: 'None',
        handwritingObservation: 'Neat tables, exact cumulative frequency readings, and clearly justified interquartile range comparison.',
        whyItHappened: 'Every method and accuracy mark secured cleanly.',
        targetedCorrection: 'Keep using exact intermediate fractions in probability trees.',
      },
      {
        qNumber: 'Q8(d)',
        topic: 'Vectors',
        marksAwarded: 2,
        maxMarks: 8,
        isCorrect: false,
        mistakeType: 'Conceptual Error',
        handwritingObservation: 'Wrote Area(ΔAPQ)/Area(ΔABQ) = (2/5)² = 4/25 despite both triangles sharing perpendicular height from Q.',
        whyItHappened: 'Applied the similar-triangles area formula (l₁/l₂)² to non-similar triangles that share a common vertex and collinear base.',
        targetedCorrection: 'Check similarity first; if two triangles share a common height, their area ratio equals the linear base ratio 2/5.',
      },
      {
        qNumber: 'Q9(b)',
        topic: 'Mensuration',
        marksAwarded: 5,
        maxMarks: 8,
        isCorrect: false,
        mistakeType: 'Rounding / Units Error',
        handwritingObservation: 'Evaluated slant height l = √(8² + 5.2²) = 9.542... and rounded immediately to 9.54 before multiplying by πr.',
        whyItHappened: 'Premature 3 s.f. rounding produced 155.8 cm² instead of 156 cm² (3 s.f.), losing the final accuracy mark.',
        targetedCorrection: 'Retain at least 5 significant figures (or full calculator memory ANS) for every intermediate geometric length.',
      },
    ],
    contextNotes: '',
    createdAt: '2026-12-08T14:30:00.000Z',
  },
  {
    id: 'seed_amath_02',
    userId: 'preview_student',
    title: 'Raffles Institution Prelim 2025 A Maths Paper 2',
    subject: 'A Maths',
    fileName: 'RI_Prelim_2025_AMaths_P2.pdf',
    totalQuestionsAttempted: 10,
    questionsCorrect: 6,
    questionsWrong: 4,
    marksAwarded: 65,
    maxMarks: 90,
    percentage: 72.2,
    weakChapters: ['Differentiation', 'Trigonometry', 'Integration'],
    mistakeSummary: [
      {
        chapter: 'Differentiation',
        mistakeType: 'Algebraic Slip',
        count: 2,
        explanation: 'Sign inversion during product/quotient rule simplification and missed chain-rule inner derivative factor.',
      },
      {
        chapter: 'Trigonometry',
        mistakeType: 'Conceptual Error',
        count: 1,
        explanation: 'Omitted shifted range bounds when solving sin(2x + π/6) = 0.5 in radians.',
      },
      {
        chapter: 'Integration',
        mistakeType: 'Careless Calculation',
        count: 1,
        explanation: 'Evaluated upper minus lower definite integral limits with a sign error on -cos(0).',
      },
    ],
    longitudinalTrendNote:
      'Establishes A Maths diagnostic baseline: core calculus concepts are intact, but algebraic sign discipline under time pressure and trigonometric domain transforms account for 19 of the 25 marks lost.',
    overallPaperFeedback:
      'Solid performance on a demanding Paper 2. Focusing on bracketed sign expansion in calculus and writing transformed trigonometric domains upfront will quickly lift scores into the 80%+ A1 band.',
    questionBreakdown: [
      {
        qNumber: 'Q4(b)',
        topic: 'Differentiation',
        marksAwarded: 3,
        maxMarks: 8,
        isCorrect: false,
        mistakeType: 'Algebraic Slip',
        handwritingObservation: 'Differentiated e^(3x-1) correctly as 3e^(3x-1), then dropped the negative sign on -(x-2) in product rule.',
        whyItHappened: 'Rushed simplification without bracket isolation caused a sign reversal in the stationary-point numerator.',
        targetedCorrection: 'Factor out e^(3x-1) first and simplify the remaining polynomial inside square brackets.',
      },
      {
        qNumber: 'Q6(c)',
        topic: 'Trigonometry',
        marksAwarded: 3,
        maxMarks: 8,
        isCorrect: false,
        mistakeType: 'Conceptual Error',
        handwritingObservation: 'Found basic angle π/6 cleanly but stopped after 2 solutions within [0, 2π].',
        whyItHappened: 'Forgot that doubling x to 2x doubles the solution interval to [π/6, 4π + π/6].',
        targetedCorrection: 'Always compute the transformed interval bounds explicitly before solving for 2x + π/6.',
      },
      {
        qNumber: 'Q8(b)',
        topic: 'Integration',
        marksAwarded: 4,
        maxMarks: 7,
        isCorrect: false,
        mistakeType: 'Careless Calculation',
        handwritingObservation: 'Integrated sin(2x) as -½cos(2x), then substituted x = 0 as 0 instead of -½(1).',
        whyItHappened: 'Assumed trigonometric terms vanish at lower limit x = 0 (true for sin 0, false for cos 0 = 1).',
        targetedCorrection: 'Always write out both [F(upper)] - [F(lower)] brackets explicitly when integrating cosine or exponential terms.',
      },
    ],
    contextNotes: '',
    createdAt: '2026-12-03T11:00:00.000Z',
  },
  {
    id: 'seed_emath_02',
    userId: 'preview_student',
    title: 'Nanyang Girls Prelim 2025 E Maths Paper 1',
    subject: 'E Maths',
    fileName: 'NYGH_Prelim_2025_EMaths_P1.pdf',
    totalQuestionsAttempted: 24,
    questionsCorrect: 19,
    questionsWrong: 5,
    marksAwarded: 73,
    maxMarks: 90,
    percentage: 81.1,
    weakChapters: ['Vectors', 'Circle Properties', 'Mensuration'],
    mistakeSummary: [
      {
        chapter: 'Vectors',
        mistakeType: 'Conceptual Error',
        count: 2,
        explanation: 'Misapplied vector direction reversal (BA = -AB) and area-ratio rule.',
      },
      {
        chapter: 'Circle Properties',
        mistakeType: 'Incomplete Working',
        count: 2,
        explanation: 'Computed exact numerical angles but omitted mandatory geometric reasons in brackets.',
      },
      {
        chapter: 'Mensuration',
        mistakeType: 'Careless Calculation',
        count: 1,
        explanation: 'Used diameter instead of radius in hemisphere volume calculation.',
      },
    ],
    longitudinalTrendNote:
      'Establishes E Maths baseline: strong short-question speed across Algebra and Graphs, with marks concentratedly lost on Vectors area/direction steps and missing Circle Properties justification brackets.',
    overallPaperFeedback:
      'Consistent 81.1% on a rigorous Paper 1. Adding explicit geometric reason tags on Circle Properties and auditing radius vs. diameter on Mensuration questions will immediately recover 9–11 marks.',
    questionBreakdown: [
      {
        qNumber: 'Q14(b)',
        topic: 'Circle Properties',
        marksAwarded: 1,
        maxMarks: 4,
        isCorrect: false,
        mistakeType: 'Incomplete Working',
        handwritingObservation: 'Calculated ∠OBC = 52° and ∠BAC = 38° correctly with no geometric property statements.',
        whyItHappened: 'Paper 1 rubric requires explicit reasons (e.g., "angle at centre = 2 × angle at circumference") for full method marks.',
        targetedCorrection: 'Write a concise reason in brackets beside every angle step.',
      },
      {
        qNumber: 'Q21(c)',
        topic: 'Vectors',
        marksAwarded: 2,
        maxMarks: 6,
        isCorrect: false,
        mistakeType: 'Conceptual Error',
        handwritingObservation: 'Reversed sign on vector BC and equated non-similar triangle ratio to k².',
        whyItHappened: 'Did not draw quick directional arrows on the diagram before forming vector path.',
        targetedCorrection: 'Trace head-to-tail arrows on the figure and verify common-height vs. similarity conditions.',
      },
    ],
    contextNotes: '',
    createdAt: '2026-11-27T16:45:00.000Z',
  },
];

export const SEED_OVERALL_FEEDBACK: Record<SubjectFilter, OverallFeedback> = {
  Combined: {
    filter: 'Combined',
    paperCountSignature: 'Combined:4:seed_amath_01:73',
    headline:
      'Eliminate recurring Trigonometry domain misses and Differentiation sign slips in A Maths, plus Vectors area-ratio errors in E Maths.',
    allAroundSummary:
      'Across 4 logged papers (2 E Maths, 2 A Maths), your recent accuracy is trending upward (+7.8% across latest papers), placing you squarely on an A1 trajectory. Your primary drag is no longer conceptual breadth—it is three recurring, high-frequency error patterns that reappear across consecutive papers.',
    topWeakChapters: [
      {
        chapter: 'Differentiation',
        subject: 'A Maths',
        mistakeCount: 3,
        primaryMistakeType: 'Algebraic Slip',
        actionableAdvice:
          'Isolate every subtracted product inside square brackets during quotient/product rule expansion before collecting like terms.',
      },
      {
        chapter: 'Vectors',
        subject: 'E Maths',
        mistakeCount: 3,
        primaryMistakeType: 'Conceptual Error',
        actionableAdvice:
          'Drill 10 past-paper vector area-ratio questions, explicitly distinguishing similar triangles (k²) from common-height triangles (k).',
      },
      {
        chapter: 'Trigonometry',
        subject: 'A Maths',
        mistakeCount: 2,
        primaryMistakeType: 'Conceptual Error',
        actionableAdvice:
          'Write the transformed domain inequality (e.g., -α ≤ 2x - α ≤ 720° - α) as Line 1 before solving any R-formula or double-angle equation.',
      },
    ],
    longitudinalTrends: [
      'E Maths Paper 2 accuracy climbed from 81.1% to 87.8% as careless arithmetic slips dropped to zero.',
      'A Maths Differentiation sign slips improved in frequency (2 down to 1) but still recurred on quotient rule expansion.',
      'Trigonometry domain shifting and Vectors area ratios persisted across 2 consecutive papers and need targeted correction.',
    ],
    studyPlan: [
      'Complete a 30-minute bracketed quotient/product rule drill (8 A Maths questions) checking every minus sign before advancing.',
      'Rework Q9(c) (A Maths) and Q8(d) (E Maths) from scratch without notes to cement domain transformation and common-height ratios.',
      'Sit one timed A Maths Paper 2 next, applying the 5 s.f. intermediate retention rule on every non-exact calculation.',
    ],
    updatedAt: '2026-12-12T09:16:00.000Z',
  },
  'E Maths': {
    filter: 'E Maths',
    paperCountSignature: 'E Maths:2:seed_emath_01:79',
    headline:
      'Lock down Vectors area-ratio reasoning and 5 s.f. intermediate rounding to push E Maths consistently above 90%.',
    allAroundSummary:
      'Your E Maths performance rose +6.7% between NYGH Prelim Paper 1 (81.1%) and O-Level Paper 2 (87.8%). Algebra, Statistics, and Probability are rock solid; marks are lost almost exclusively in Vectors, Mensuration rounding precision, and Circle Properties justification.',
    topWeakChapters: [
      {
        chapter: 'Vectors',
        subject: 'E Maths',
        mistakeCount: 3,
        primaryMistakeType: 'Conceptual Error',
        actionableAdvice:
          'Draw head-to-tail directional arrows first and verify whether paired triangles are similar (k²) or share a common height (k).',
      },
      {
        chapter: 'Mensuration',
        subject: 'E Maths',
        mistakeCount: 2,
        primaryMistakeType: 'Rounding / Units Error',
        actionableAdvice:
          'Keep 5 significant figures (or exact √ / π expressions) through every intermediate step and round to 3 s.f. only on the final line.',
      },
      {
        chapter: 'Circle Properties',
        subject: 'E Maths',
        mistakeCount: 2,
        primaryMistakeType: 'Incomplete Working',
        actionableAdvice:
          'Attach the exact geometric theorem in brackets after every angle equation.',
      },
    ],
    longitudinalTrends: [
      'Careless Paper 1 calculation slips did not recur in your newer Paper 2 script.',
      'Vectors area-ratio confusion appeared in both logged E Maths scripts and is your #1 priority chapter.',
    ],
    studyPlan: [
      'Solve 6 E Maths Paper 2 Vectors questions focusing strictly on collinearity proofs and area ratios.',
      'Practice 4 Mensuration composite-solid questions retaining full calculator memory until the final 3 s.f. step.',
      'Upload one full timed E Maths Paper 1 next to verify Circle Properties reason completeness.',
    ],
    updatedAt: '2026-12-08T14:35:00.000Z',
  },
  'A Maths': {
    filter: 'A Maths',
    paperCountSignature: 'A Maths:2:seed_amath_01:73',
    headline:
      'Fix recurring Trigonometry domain shifts and bracketed quotient-rule signs to secure an A1 in A Maths.',
    allAroundSummary:
      'Your A Maths scores climbed +8.9% from RI Prelim Paper 2 (72.2%) to ACS(I) Prelim Paper 1 (81.1%). Core calculus and algebraic methods are strong, while recurring sign slips in Differentiation and missed shifted ranges in Trigonometry remain the main barriers to 88%+.',
    topWeakChapters: [
      {
        chapter: 'Differentiation',
        subject: 'A Maths',
        mistakeCount: 3,
        primaryMistakeType: 'Algebraic Slip',
        actionableAdvice:
          'Wrap subtracted products in explicit brackets — e.g. -(4x² - 2x) — before simplifying numerators.',
      },
      {
        chapter: 'Trigonometry',
        subject: 'A Maths',
        mistakeCount: 2,
        primaryMistakeType: 'Conceptual Error',
        actionableAdvice:
          'Always adjust the angle interval (2x ± α) before finding basic angles so no principal solutions are dropped.',
      },
      {
        chapter: 'Integration',
        subject: 'A Maths',
        mistakeCount: 1,
        primaryMistakeType: 'Careless Calculation',
        actionableAdvice:
          'Explicitly evaluate F(0) for cosine and exponential integrals instead of assuming lower-limit terms equal zero.',
      },
    ],
    longitudinalTrends: [
      'Overall A Maths score jumped +8.9% across consecutive top-school prelims.',
      'Differentiation algebraic slips and Trigonometry domain errors recurred in both papers and are the highest-ROI fixes.',
    ],
    studyPlan: [
      'Complete 8 timed R-formula and double-angle equations, writing the adjusted range on Line 1 of every solution.',
      'Re-drill 6 quotient/product rule differentiation questions checking every expanded sign line by line.',
      'Attempt a full A Maths Paper 2 next and inspect logarithmic domain rejections on every equation.',
    ],
    updatedAt: '2026-12-12T09:16:00.000Z',
  },
};
