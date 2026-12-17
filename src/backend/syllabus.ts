import type { MathSubject, Paper, WeakChapterStat } from './types';

export type SubjectCode = 'K310' | 'K341';

export interface SyllabusChapter {
  name: string;
  code: SubjectCode;
  subject: MathSubject;
  concepts: string[];
  formulas: string[];
  keywords: string[];
}

export interface SyllabusSubjectGroup {
  code: SubjectCode;
  subject: MathSubject;
  shortName: string;
  fullName: string;
  strands: string[];
  chapters: SyllabusChapter[];
}

export function getSubjectCode(subject: MathSubject): SubjectCode {
  return subject === 'A Maths' ? 'K341' : 'K310';
}

export function getSubjectShortLabel(subject: MathSubject): string {
  return subject === 'A Maths' ? 'A-Math' : 'E-Math';
}

export const SEC_SYLLABUS: readonly SyllabusSubjectGroup[] = [
  {
    code: 'K310',
    subject: 'E Maths',
    shortName: 'E-Math',
    fullName: 'Mathematics',
    strands: [
      'Number and algebra',
      'Geometry and measurement',
      'Statistics and probability',
    ],
    chapters: [
      {
        name: 'Numbers and their Operations',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Prime factorisation, HCF and LCM',
          'Standard form A × 10ⁿ where 1 ≤ A < 10',
          'Laws of indices including zero, negative and fractional indices',
          'Approximation to significant figures and decimal places',
        ],
        formulas: ['aᵐ × aⁿ = aᵐ⁺ⁿ', 'a⁻ⁿ = 1 / aⁿ', 'a^(m/n) = (ⁿ√a)ᵐ'],
        keywords: ['number', 'prime', 'hcf', 'lcm', 'indices', 'standard form', 'rounding'],
      },
      {
        name: 'Ratio and Proportion',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Direct and inverse proportion with powers and roots',
          'Map scales: linear scale vs area scale (1 : n²)',
          'Compound interest, hire purchase and currency exchange',
        ],
        formulas: ['A = P(1 + r/100)ⁿ', 'y = kxⁿ', 'y = k / xⁿ'],
        keywords: ['ratio', 'proportion', 'scale', 'percentage', 'interest', 'rate'],
      },
      {
        name: 'Algebraic Expressions and Formulae',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Expansion and factorisation including grouping and difference of squares',
          'Simplifying algebraic fractions with common denominators',
          'Changing the subject of a formula and substitution',
        ],
        formulas: ['(a ± b)² = a² ± 2ab + b²', 'a² − b² = (a + b)(a − b)'],
        keywords: ['algebra', 'expression', 'factoris', 'formula', 'fraction', 'matrices', 'matrix'],
      },
      {
        name: 'Functions and Graphs',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Sketching quadratic graphs by completing the square',
          'Power graphs (x³, 1/x, 1/x²) and exponential graphs (aˣ)',
          'Estimating gradients using tangents and solving equations graphically',
        ],
        formulas: ['y = (x − h)² + k', 'Gradient = (y₂ − y₁) / (x₂ − x₁)'],
        keywords: ['function', 'graph', 'tangent', 'kinematics', 'speed-time', 'distance-time'],
      },
      {
        name: 'Equations and Inequalities',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Solving linear, simultaneous and fractional equations',
          'Quadratic formula and completing the square',
          'Linear inequalities and representing solutions on a number line',
        ],
        formulas: ['x = (−b ± √(b² − 4ac)) / 2a'],
        keywords: ['equation', 'inequalit', 'simultaneous', 'quadratic'],
      },
      {
        name: 'Congruence and Similarity',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Congruency tests: SSS, SAS, ASA, AAS and RHS',
          'Similarity tests: AA, SSS and SAS ratios',
          'Area and volume ratios of similar figures and solids',
        ],
        formulas: ['A₁ / A₂ = (l₁ / l₂)²', 'V₁ / V₂ = (l₁ / l₂)³'],
        keywords: ['congruen', 'similar', 'polygon', 'angle'],
      },
      {
        name: 'Properties of Circles',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Symmetric properties of chords and tangents from an external point',
          'Angle at centre is twice angle at circumference; angle in a semicircle is 90°',
          'Angles in the same segment and opposite angles in a cyclic quadrilateral',
        ],
        formulas: ['∠ at centre = 2 × ∠ at circumference', 'Opposite ∠s in cyclic quad = 180°'],
        keywords: ['circle', 'chord', 'tangent', 'cyclic', 'segment', 'semicircle'],
      },
      {
        name: 'Pythagoras’ Theorem and Trigonometry',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Sine rule',
          'Cosine rule',
          'Area of a triangle',
          'Bearings and 3D angles of elevation and depression',
        ],
        formulas: ['a² = b² + c² − 2bc cos A', 'Area = ½ ab sin C', 'a / sin A = b / sin B'],
        keywords: ['pythagoras', 'trigonometr', 'bearing', 'sine rule', 'cosine rule', 'elevation'],
      },
      {
        name: 'Mensuration',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Arc length and sector area in degrees and radians',
          'Surface area and volume of pyramids, cones, spheres and composite solids',
          'Retaining 5 significant figures in intermediate working before rounding to 3 s.f.',
        ],
        formulas: ['s = rθ', 'A = ½ r²θ', 'V_sphere = 4/3 πr³', 'V_cone = 1/3 πr²h'],
        keywords: ['mensuration', 'volume', 'surface area', 'sector', 'arc', 'radian', 'cone', 'sphere'],
      },
      {
        name: 'Coordinate Geometry',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Gradient, length and equation of a straight line y = mx + c',
          'Parallel lines have equal gradients; intercepts and intersections',
          'Using coordinates to find areas of triangles and trapeziums',
        ],
        formulas: ['d = √((x₂ − x₁)² + (y₂ − y₁)²)', 'y = mx + c'],
        keywords: ['coordinate', 'gradient', 'straight line'],
      },
      {
        name: 'Vectors in Two Dimensions',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Column vectors and notation',
          'Magnitude of a vector',
          'Position vectors and geometric path addition',
          'Parallel vectors, collinear points and triangle area ratios',
        ],
        formulas: ['|a| = √(x² + y²)', 'a = kb ⇒ a ∥ b'],
        keywords: ['vector', 'collinear', 'position vector'],
      },
      {
        name: 'Probability',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Sample space and possibility diagrams',
          'Tree diagrams with and without replacement',
          'Mutually exclusive and independent events',
        ],
        formulas: ['P(A or B) = P(A) + P(B)', 'P(A and B) = P(A) × P(B)'],
        keywords: ['probabilit', 'tree diagram', 'sample space'],
      },
      {
        name: 'Statistics',
        code: 'K310',
        subject: 'E Maths',
        concepts: [
          'Dot diagrams, stem-and-leaf diagrams, histograms and box-and-whisker plots',
          'Cumulative frequency curves, median and interquartile range',
          'Mean and standard deviation for ungrouped and grouped data',
        ],
        formulas: ['IQR = Q₃ − Q₁', 'σ = √(Σfx²/Σf − x̄²)'],
        keywords: ['statistic', 'mean', 'median', 'standard deviation', 'cumulative', 'box', 'quartile'],
      },
    ],
  },
  {
    code: 'K341',
    subject: 'A Maths',
    shortName: 'A-Math',
    fullName: 'Additional Mathematics',
    strands: ['Algebra', 'Geometry and trigonometry', 'Calculus'],
    chapters: [
      {
        name: 'Quadratic Functions',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Completing the square to identify turning points',
          'Maximum and minimum values of quadratic expressions',
          'Nature of roots and always-positive / always-negative conditions',
        ],
        formulas: ['b² − 4ac', 'y = a(x − h)² + k'],
        keywords: ['quadratic', 'discriminant', 'roots', 'completing the square'],
      },
      {
        name: 'Equations and Inequalities',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Simultaneous linear and non-linear equations via substitution',
          'Solving quadratic inequalities using sketch curves and critical values',
          'Line-and-curve intersection conditions via the discriminant',
        ],
        formulas: ['(x − α)(x − β) < 0 ⇒ α < x < β'],
        keywords: ['inequalit', 'simultaneous'],
      },
      {
        name: 'Surds',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Operations with surds and simplifying radical expressions',
          'Rationalising denominators using conjugate surds',
          'Solving surd equations and checking for extraneous roots',
        ],
        formulas: ['(a + b√c)(a − b√c) = a² − b²c'],
        keywords: ['surd', 'rationalis', 'radical'],
      },
      {
        name: 'Polynomials and Partial Fractions',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Remainder and factor theorems',
          'Solving cubic equations and polynomial long division',
          'Partial fractions with linear, repeated linear and quadratic factors',
        ],
        formulas: ['f(a) = 0 ⇔ (x − a) is a factor', 'a³ ± b³ = (a ± b)(a² ∓ ab + b²)'],
        keywords: ['polynomial', 'partial fraction', 'factor theorem', 'remainder', 'cubic'],
      },
      {
        name: 'Binomial Expansions',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Binomial theorem for positive integer n',
          'General term T_(r+1) to isolate specific powers or independent terms',
          'Product of two expansions up to a given power of x',
        ],
        formulas: ['T_(r+1) = ⁿCᵣ aⁿ⁻ʳ bʳ'],
        keywords: ['binomial', 'expansion'],
      },
      {
        name: 'Exponential and Logarithmic Functions',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Laws of logarithms and domain restriction x > 0',
          'Change of base and natural logarithms (ln x, eˣ)',
          'Solving exponential and logarithmic equations and linear law graphs',
        ],
        formulas: ['logₐ(xy) = logₐx + logₐy', 'logₐx = log x / log a', 'e^(ln x) = x'],
        keywords: ['log', 'exponential', 'ln', 'linear law'],
      },
      {
        name: 'Trigonometric Functions, Identities and Equations',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Six trigonometric ratios and their graphs',
          'Amplitude, period and transformations',
          'Proving identities: start from one side',
          'Solving equations within a given range',
        ],
        formulas: ['sin²x + cos²x = 1', 'sec²x = 1 + tan²x', 'sin 2A = 2 sin A cos A', 'R cos(x − α)'],
        keywords: ['trig', 'identit', 'r-formula', 'double angle', 'sin', 'cos', 'tan'],
      },
      {
        name: 'Coordinate Geometry in Two Dimensions',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Midpoint, perpendicular gradients (m₁m₂ = −1) and perpendicular bisectors',
          'Shoelace formula for areas of rectilinear figures',
          'Equation of a circle in standard and general form, tangents and normals',
        ],
        formulas: ['(x − a)² + (y − b)² = r²', 'm₁ × m₂ = −1'],
        keywords: ['coordinate', 'circle', 'midpoint', 'perpendicular', 'shoelace'],
      },
      {
        name: 'Proofs in Plane Geometry',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Congruency and similarity geometric proofs with explicit reasons',
          'Midpoint theorem and intercept theorem',
          'Tangent-chord theorem (alternate segment theorem) and circle proofs',
        ],
        formulas: ['Alternate segment theorem', 'Midpoint theorem: DE ∥ BC, DE = ½ BC'],
        keywords: ['plane geometry', 'proof', 'alternate segment'],
      },
      {
        name: 'Differentiation and Integration',
        code: 'K341',
        subject: 'A Maths',
        concepts: [
          'Gradient, chain/product/quotient rules and rate of change',
          'Stationary points and verifying their nature (d²y/dx² or sign test)',
          'Connected rates of change and maxima/minima problems',
          'Indefinite & definite integration, area under a curve and kinematics',
        ],
        formulas: ['d/dx (xⁿ) = nxⁿ⁻¹', '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + c'],
        keywords: ['differenti', 'integrat', 'calculus', 'stationary', 'kinematic', 'area under', 'rate of change'],
      },
    ],
  },
] as const;

/**
 * Maps an arbitrary chapter/topic label from a graded paper to its canonical 2027 SEC syllabus chapter name.
 */
export function matchCanonicalChapter(rawTopic: string, subject: MathSubject): SyllabusChapter | null {
  const group = SEC_SYLLABUS.find((g) => g.subject === subject);
  if (!group) return null;
  const normalized = rawTopic.trim().toLowerCase();
  if (!normalized) return null;

  // 1. Exact or substring match on canonical chapter name
  for (const ch of group.chapters) {
    const chLower = ch.name.toLowerCase();
    if (chLower === normalized || chLower.includes(normalized) || normalized.includes(chLower)) {
      return ch;
    }
  }

  // 2. Keyword match
  for (const ch of group.chapters) {
    if (ch.keywords.some((kw) => normalized.includes(kw))) {
      return ch;
    }
  }

  return null;
}

/**
 * Computes which canonical syllabus chapters currently need focus based on logged papers and API stats.
 */
export function getFocusChapterNames(
  papers: Paper[],
  weakChapters: ReadonlyArray<WeakChapterStat> = []
): Set<string> {
  const focus = new Set<string>();

  for (const weak of weakChapters) {
    for (const subject of ['A Maths', 'E Maths'] as const) {
      const matched = matchCanonicalChapter(weak.chapter, subject);
      if (matched) {
        focus.add(`${matched.code}::${matched.name}`);
      }
    }
  }

  for (const paper of papers) {
    for (const q of paper.questions || []) {
      const lostMarks =
        q.marks !== null && q.max !== null && q.max > 0
          ? q.marks < q.max
          : q.stepChecks.includes('wrong');
      if (lostMarks && q.chapter) {
        const matched = matchCanonicalChapter(q.chapter, paper.subject);
        if (matched) {
          focus.add(`${matched.code}::${matched.name}`);
        }
      }
    }
  }
  return focus;
}
