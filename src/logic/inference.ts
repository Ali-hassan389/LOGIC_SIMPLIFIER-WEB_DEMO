import {
  addBrackets,
  convertExpression,
  evalExpression,
  removeSpaces,
  showEq,
  validateExpression,
} from './simplifier';

export const MAX_PREMISES = 10;

export interface InferenceArgument {
  id: string;
  name: string;
  premises: string[];
  conclusion: string;
  isPreset?: boolean;
}

export interface InferenceRow {
  assignment: Record<string, boolean>;
  premiseValues: boolean[];
  conclusionValue: boolean;
  critical: boolean;
  isCounterexample: boolean;
}

export interface InferenceResult {
  argument: InferenceArgument;
  formattedPremises: string[];
  formattedConclusion: string;
  variables: string[];
  rows: InferenceRow[];
  valid: boolean;
  criticalRowCount: number;
  counterexamples: Record<string, boolean>[];
}

export const BUILTIN_INFERENCE_RULES: InferenceArgument[] = [
  {
    id: 'modus-ponens',
    name: 'Modus Ponens',
    premises: ['p -> q', 'p'],
    conclusion: 'q',
    isPreset: true,
  },
  {
    id: 'modus-tollens',
    name: 'Modus Tollens',
    premises: ['p -> q', '!q'],
    conclusion: '!p',
    isPreset: true,
  },
  {
    id: 'hypothetical-syllogism',
    name: 'Hypothetical Syllogism',
    premises: ['p -> q', 'q -> r'],
    conclusion: 'p -> r',
    isPreset: true,
  },
  {
    id: 'disjunctive-syllogism',
    name: 'Disjunctive Syllogism',
    premises: ['p | q', '!p'],
    conclusion: 'q',
    isPreset: true,
  },
  {
    id: 'addition',
    name: 'Addition',
    premises: ['p'],
    conclusion: 'p | q',
    isPreset: true,
  },
  {
    id: 'simplification',
    name: 'Simplification',
    premises: ['p & q'],
    conclusion: 'p',
    isPreset: true,
  },
  {
    id: 'conjunction',
    name: 'Conjunction',
    premises: ['p', 'q'],
    conclusion: 'p & q',
    isPreset: true,
  },
  {
    id: 'resolution',
    name: 'Resolution',
    premises: ['p | q', '!p | r'],
    conclusion: 'q | r',
    isPreset: true,
  },
  {
    id: 'constructive-dilemma',
    name: 'Constructive Dilemma',
    premises: ['(p -> q) & (r -> s)', 'p | r'],
    conclusion: 'q | s',
    isPreset: true,
  },
];

export const SAMPLE_CUSTOM_ARGUMENT: InferenceArgument = {
  id: 'input-txt-sample',
  name: 'INPUT.txt Chain Argument',
  premises: ['p → q', 'q → r', 'r → s', 'p'],
  conclusion: 's',
  isPreset: false,
};

export function testInferenceArgument(
  argument: InferenceArgument
): { ok: true; result: InferenceResult } | { ok: false; error: string } {
  const nonEmptyPremises = argument.premises.map((p) => p.trim()).filter(Boolean);
  if (nonEmptyPremises.length === 0 || nonEmptyPremises.length > MAX_PREMISES) {
    return {
      ok: false,
      error: `Provide between 1 and ${MAX_PREMISES} premises.`,
    };
  }

  const cleanedPremises: string[] = [];
  for (let i = 0; i < nonEmptyPremises.length; i++) {
    const cleaned = removeSpaces(convertExpression(nonEmptyPremises[i]));
    const check = validateExpression(cleaned);
    if (!check.valid) {
      return {
        ok: false,
        error: `Premise ${i + 1} is invalid: ${check.error}`,
      };
    }
    cleanedPremises.push(cleaned);
  }

  const cleanedConclusion = removeSpaces(convertExpression(argument.conclusion.trim()));
  const concCheck = validateExpression(cleanedConclusion);
  if (!concCheck.valid) {
    return {
      ok: false,
      error: `Conclusion is invalid: ${concCheck.error}`,
    };
  }

  const varSet = new Set<string>();
  for (const expr of [...cleanedPremises, cleanedConclusion]) {
    for (const ch of expr) {
      if (ch >= 'a' && ch <= 'z') varSet.add(ch);
    }
  }
  const variables = Array.from(varSet).sort();
  if (variables.length > 8) {
    return {
      ok: false,
      error: `Too many distinct variables (${variables.length}). Maximum 8 supported for truth-table generation.`,
    };
  }

  const bracketedPremises = cleanedPremises.map((p) => addBrackets(p));
  const bracketedConclusion = addBrackets(cleanedConclusion);

  const n = variables.length;
  const totalRows = 1 << n;
  const rows: InferenceRow[] = [];
  const counterexamples: Record<string, boolean>[] = [];
  let criticalRowCount = 0;

  for (let mask = 0; mask < totalRows; mask++) {
    const assignment: Record<string, boolean> = {};
    for (let i = 0; i < n; i++) {
      assignment[variables[i]] = ((mask >> (n - 1 - i)) & 1) === 0;
    }
    const premiseValues = bracketedPremises.map((p) => evalExpression(p, assignment));
    const allPremisesTrue = premiseValues.every(Boolean);
    const conclusionValue = evalExpression(bracketedConclusion, assignment);
    const critical = allPremisesTrue;
    if (critical) criticalRowCount++;
    const isCounterexample = allPremisesTrue && !conclusionValue;
    if (isCounterexample) {
      counterexamples.push({ ...assignment });
    }
    rows.push({
      assignment,
      premiseValues,
      conclusionValue,
      critical,
      isCounterexample,
    });
  }

  return {
    ok: true,
    result: {
      argument: {
        ...argument,
        premises: nonEmptyPremises,
        conclusion: argument.conclusion.trim(),
      },
      formattedPremises: bracketedPremises.map((p) => showEq(p, true)),
      formattedConclusion: showEq(bracketedConclusion, true),
      variables,
      rows,
      valid: counterexamples.length === 0,
      criticalRowCount,
      counterexamples,
    },
  };
}
