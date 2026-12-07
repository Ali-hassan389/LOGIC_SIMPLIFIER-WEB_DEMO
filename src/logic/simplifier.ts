export const NOT = '!';
export const AND = '&';
export const OR = '|';
export const IMP = '>';
export const IFF = '=';

export const NOT_U = '¬';
export const AND_U = '∧';
export const OR_U = '∨';
export const IMP_U = '→';
export const IFF_U = '↔';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface LimitsResult {
  valid: boolean;
  tokens: number;
  variables: number;
  error?: string;
}

export interface SimplificationStep {
  stepNumber: number;
  rawExpression: string;
  unicodeExpression: string;
  asciiExpression: string;
  lawName: string;
}

export interface TruthTableRow {
  assignment: Record<string, boolean>;
  original: boolean;
  simplified: boolean;
  matches: boolean;
}

export interface SimplificationResult {
  entered: string;
  cleaned: string;
  startBracketed: string;
  steps: SimplificationStep[];
  finalRaw: string;
  finalUnicode: string;
  finalAscii: string;
  variables: string[];
  truthTable: TruthTableRow[];
  equivalent: boolean;
  tokenCount: number;
  variableCount: number;
}

export function isOperator(c: string): boolean {
  return c === AND || c === OR || c === NOT || c === IMP || c === IFF;
}

export function isBinary(c: string): boolean {
  return c === AND || c === OR || c === IMP || c === IFF;
}

export function removeSpaces(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    if (input[i] !== ' ' && input[i] !== '\t' && input[i] !== '\r' && input[i] !== '\n') {
      out += input[i];
    }
  }
  return out;
}

export function matchParen(input: string, start: number): number {
  let deep = 0;
  for (let i = start; i < input.length; i++) {
    if (input[i] === '(') deep++;
    if (input[i] === ')') deep--;
    if (deep === 0) return i;
  }
  return -1;
}

export function precedence(c: string): number {
  if (c === IFF) return 1;
  if (c === IMP) return 2;
  if (c === OR) return 3;
  return 4;
}

export function addBrackets(input: string): string {
  let s = input;
  while (s.length >= 2 && s[0] === '(' && matchParen(s, 0) === s.length - 1) {
    s = s.slice(1, s.length - 1);
  }
  let deep = 0;
  let operatorIndex = -1;
  let minPrecedence = 100;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') {
      deep++;
    } else if (c === ')') {
      deep--;
    } else if (deep === 0 && isBinary(c)) {
      const p = precedence(c);
      if (p < minPrecedence || (p === minPrecedence && c !== IMP)) {
        minPrecedence = p;
        operatorIndex = i;
      }
    }
  }

  if (operatorIndex === -1) {
    if (s.length > 0 && s[0] === NOT) {
      return NOT + addBrackets(s.slice(1));
    }
    return s;
  }

  const left = addBrackets(s.slice(0, operatorIndex));
  const right = addBrackets(s.slice(operatorIndex + 1));
  return '(' + left + s[operatorIndex] + right + ')';
}

export function splitExpression(s: string): { op: string; left: string; right: string } | null {
  if (s.length < 3 || s[0] !== '(') return null;
  let deep = 0;
  for (let i = 1; i < s.length - 1; i++) {
    if (s[i] === '(') {
      deep++;
    } else if (s[i] === ')') {
      deep--;
    } else if (deep === 0 && isBinary(s[i])) {
      return {
        op: s[i],
        left: s.slice(1, i),
        right: s.slice(i + 1, s.length - 1),
      };
    }
  }
  return null;
}

function isComp(a: string, b: string): boolean {
  return a === NOT + b || b === NOT + a;
}

function flipNeg(s: string): string {
  return s.length > 0 && s[0] === NOT ? s.slice(1) : NOT + s;
}

function hasOpChild(target: string, op: string, sub: string): boolean {
  const split = splitExpression(target);
  if (!split) return false;
  return split.op === op && (split.left === sub || split.right === sub);
}

export function convertExpression(input: string): string {
  return input
    .replaceAll('<->', IFF)
    .replaceAll('->', IMP)
    .replaceAll('~', NOT)
    .replaceAll(IFF_U, IFF)
    .replaceAll(IMP_U, IMP)
    .replaceAll(NOT_U, NOT)
    .replaceAll(AND_U, AND)
    .replaceAll(OR_U, OR);
}

function isLetter(c: string): boolean {
  return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

function isDigit(c: string): boolean {
  return c >= '0' && c <= '9';
}

export function isOperand(c: string): boolean {
  return (c >= 'a' && c <= 'z') || c === 'T' || c === 'F';
}

export function balancedBrackets(s: string): ValidationResult {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') {
      if (depth >= 200) {
        return { valid: false, error: 'Too many opening brackets used (maximum nesting depth 200).' };
      }
      depth++;
    } else if (s[i] === ')') {
      if (depth === 0) {
        return { valid: false, error: 'Unbalanced brackets found.' };
      }
      depth--;
    }
  }
  if (depth !== 0) {
    return { valid: false, error: 'Unbalanced brackets found.' };
  }
  return { valid: true };
}

export function validateExpression(s: string): ValidationResult {
  // Check 1: multi-character variable names (e.g. pq, p1)
  for (let i = 0; i < s.length; i++) {
    if (isLetter(s[i])) {
      let j = i;
      while (j < s.length && (isLetter(s[j]) || isDigit(s[j]))) {
        j++;
      }
      if (j - i > 1) {
        return {
          valid: false,
          error: `Variable "${s.slice(i, j)}" is rejected: variable names must be a single character.`,
        };
      }
    }
  }

  // Check 2: allowed symbols only
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const ok =
      isOperand(c) ||
      isOperator(c) ||
      c === NOT ||
      c === '(' ||
      c === ')' ||
      c === ' ' ||
      c === '\t';
    if (!ok) {
      if (c.charCodeAt(0) >= 128) {
        return { valid: false, error: `Unsupported non-ASCII symbol "${c}" used.` };
      }
      if (isLetter(c)) {
        return {
          valid: false,
          error: `Invalid symbol "${c}": variables must be lowercase (a–z), while T and F are boolean constants.`,
        };
      }
      return { valid: false, error: `Unknown symbol "${c}" used. Use a–z, T, F, and logic operators.` };
    }
  }

  // Check 3: empty expression
  const t = removeSpaces(s);
  if (t.length === 0) {
    return { valid: false, error: 'Empty equation detected.' };
  }

  // Check 4: balanced brackets
  const brackets = balancedBrackets(t);
  if (!brackets.valid) return brackets;

  // Check 5: operator/operand adjacency
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    const previous = i === 0 ? '' : t[i - 1];
    const isPrevOperand = previous !== '' && (isOperand(previous) || previous === ')');

    if (isOperand(c) || c === NOT || c === '(') {
      if (isPrevOperand) {
        return { valid: false, error: 'Missing binary operator between operands or sub-expressions.' };
      }
    } else if (isOperator(c)) {
      if (!isPrevOperand) {
        return {
          valid: false,
          error: 'Two operators in a row, missing operand, or expression starts with a binary operator.',
        };
      }
    } else {
      if (!isPrevOperand) {
        return { valid: false, error: 'Missing end operand or empty brackets "()".' };
      }
    }
  }

  const last = t[t.length - 1];
  if (!(isOperand(last) || last === ')')) {
    return { valid: false, error: 'Equation ends with an operator.' };
  }

  return { valid: true };
}

export function countTokens(s: string): number {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    if (isOperand(s[i]) || isOperator(s[i])) count++;
  }
  return count;
}

export function countVariables(s: string): number {
  const seen = new Set<string>();
  for (let i = 0; i < s.length; i++) {
    if (s[i] >= 'a' && s[i] <= 'z') {
      seen.add(s[i]);
    }
  }
  return seen.size;
}

export function checkLimits(s: string): LimitsResult {
  const tokens = countTokens(s);
  const variables = countVariables(s);
  if (tokens < 10) {
    return {
      valid: false,
      tokens,
      variables,
      error: `Equation has ${tokens} tokens; minimum 10 tokens required in strict assignment mode.`,
    };
  }
  if (tokens > 20) {
    return {
      valid: false,
      tokens,
      variables,
      error: `Equation has ${tokens} tokens; maximum 20 tokens allowed in strict assignment mode.`,
    };
  }
  if (variables > 4) {
    return {
      valid: false,
      tokens,
      variables,
      error: `Equation has ${variables} distinct variables; maximum 4 variables allowed.`,
    };
  }
  return { valid: true, tokens, variables };
}

// 13 Logical Equivalence Laws (exact priority order from Q1a.cpp)
function lawBiconditional(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || sp.op !== IFF) return null;
  return `((${sp.left}${IMP}${sp.right})${AND}(${sp.right}${IMP}${sp.left}))`;
}

function lawContrapositive(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || (sp.op !== AND && sp.op !== OR)) return null;
  const spL = splitExpression(sp.left);
  const spR = splitExpression(sp.right);
  if (!spL || spL.op !== IMP || !spR || spR.op !== IMP) return null;
  if (sp.left === sp.right) return null;
  if (spR.left === flipNeg(spL.right) && spR.right === flipNeg(spL.left)) {
    return `(${sp.left}${sp.op}${sp.left})`;
  }
  return null;
}

function lawConditional(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || sp.op !== IMP) return null;
  return `(${NOT}${sp.left}${OR}${sp.right})`;
}

function lawDoubleNegation(s: string): string | null {
  if (s.length >= 3 && s[0] === NOT && s[1] === NOT) {
    return s.slice(2);
  }
  return null;
}

function lawDeMorgan(s: string): string | null {
  if (s.length < 2 || s[0] !== NOT || s[1] !== '(') return null;
  const sp = splitExpression(s.slice(1));
  if (!sp) return null;
  if (sp.op === AND) return `(${NOT}${sp.left}${OR}${NOT}${sp.right})`;
  if (sp.op === OR) return `(${NOT}${sp.left}${AND}${NOT}${sp.right})`;
  return null;
}

function lawNegation(s: string): string | null {
  if (s === '!T') return 'F';
  if (s === '!F') return 'T';
  const sp = splitExpression(s);
  if (!sp || (sp.op !== AND && sp.op !== OR)) return null;
  if (!isComp(sp.left, sp.right)) return null;
  return sp.op === AND ? 'F' : 'T';
}

function lawDomination(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp) return null;
  if (sp.op === AND && (sp.left === 'F' || sp.right === 'F')) return 'F';
  if (sp.op === OR && (sp.left === 'T' || sp.right === 'T')) return 'T';
  return null;
}

function lawIdentity(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || (sp.op !== AND && sp.op !== OR)) return null;
  const neutral = sp.op === AND ? 'T' : 'F';
  if (sp.left === neutral) return sp.right;
  if (sp.right === neutral) return sp.left;
  return null;
}

function lawIdempotent(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || (sp.op !== AND && sp.op !== OR)) return null;
  if (sp.left !== sp.right) return null;
  return sp.left;
}

function lawAbsorption(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || (sp.op !== AND && sp.op !== OR)) return null;
  const inner = sp.op === OR ? AND : OR;
  if (hasOpChild(sp.right, inner, sp.left)) return sp.left;
  if (hasOpChild(sp.left, inner, sp.right)) return sp.right;
  return null;
}

function lawDistributive(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || (sp.op !== AND && sp.op !== OR)) return null;
  const inner = sp.op === OR ? AND : OR;

  const spL = splitExpression(sp.left);
  const spR = splitExpression(sp.right);
  if (spL && spL.op === inner && spR && spR.op === inner) {
    if (spL.left === spR.left && isComp(spL.right, spR.right)) {
      return `(${spL.left}${inner}(${spL.right}${sp.op}${spR.right}))`;
    }
    if (spL.left === spR.right && isComp(spL.right, spR.left)) {
      return `(${spL.left}${inner}(${spL.right}${sp.op}${spR.left}))`;
    }
    if (spL.right === spR.left && isComp(spL.left, spR.right)) {
      return `(${spL.right}${inner}(${spL.left}${sp.op}${spR.right}))`;
    }
    if (spL.right === spR.right && isComp(spL.left, spR.left)) {
      return `(${spL.right}${inner}(${spL.left}${sp.op}${spR.left}))`;
    }
  }

  if (spR && spR.op === inner && (isComp(sp.left, spR.left) || isComp(sp.left, spR.right))) {
    return `((${sp.left}${sp.op}${spR.left})${inner}(${sp.left}${sp.op}${spR.right}))`;
  }
  if (spL && spL.op === inner && (isComp(sp.right, spL.left) || isComp(sp.right, spL.right))) {
    return `((${spL.left}${sp.op}${sp.right})${inner}(${spL.right}${sp.op}${sp.right}))`;
  }
  return null;
}

function lawAssociative(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || (sp.op !== AND && sp.op !== OR)) return null;
  const spL = splitExpression(sp.left);
  if (!spL || spL.op !== sp.op) return null;
  return `(${spL.left}${sp.op}(${spL.right}${sp.op}${sp.right}))`;
}

function lawCommutative(s: string): string | null {
  const sp = splitExpression(s);
  if (!sp || (sp.op !== AND && sp.op !== OR)) return null;
  if (sp.left.includes('(') || sp.right.includes('(')) return null;
  if (sp.left > sp.right) {
    return `(${sp.right}${sp.op}${sp.left})`;
  }
  return null;
}

const LAW_DEFINITIONS: { name: string; fn: (s: string) => string | null }[] = [
  { name: 'Biconditional Law', fn: lawBiconditional },
  { name: 'Contrapositive Law', fn: lawContrapositive },
  { name: 'Conditional Law', fn: lawConditional },
  { name: 'Double Negation Law', fn: lawDoubleNegation },
  { name: "De Morgan's Law", fn: lawDeMorgan },
  { name: 'Negation (Complement) Law', fn: lawNegation },
  { name: 'Domination Law', fn: lawDomination },
  { name: 'Identity Law', fn: lawIdentity },
  { name: 'Idempotent Law', fn: lawIdempotent },
  { name: 'Absorption Law', fn: lawAbsorption },
  { name: 'Distributive Law', fn: lawDistributive },
  { name: 'Associative Law', fn: lawAssociative },
  { name: 'Commutative Law', fn: lawCommutative },
];

export const ALL_LOGIC_LAW_NAMES = LAW_DEFINITIONS.map((l) => l.name);

function applyFirst(lawIndex: number, s: string): string | null {
  const direct = LAW_DEFINITIONS[lawIndex].fn(s);
  if (direct !== null) return direct;

  if (s.length > 0 && s[0] === NOT) {
    const inner = applyFirst(lawIndex, s.slice(1));
    if (inner !== null) return NOT + inner;
    return null;
  }

  const sp = splitExpression(s);
  if (sp) {
    const leftApplied = applyFirst(lawIndex, sp.left);
    if (leftApplied !== null) return `(${leftApplied}${sp.op}${sp.right})`;
    const rightApplied = applyFirst(lawIndex, sp.right);
    if (rightApplied !== null) return `(${sp.left}${sp.op}${rightApplied})`;
  }
  return null;
}

export function evalExpression(s: string, val: Record<string, boolean>): boolean {
  if (s === 'T') return true;
  if (s === 'F') return false;
  if (s.length > 0 && s[0] === NOT) return !evalExpression(s.slice(1), val);
  const sp = splitExpression(s);
  if (sp) {
    const a = evalExpression(sp.left, val);
    const b = evalExpression(sp.right, val);
    if (sp.op === AND) return a && b;
    if (sp.op === OR) return a || b;
    if (sp.op === IMP) return !a || b;
    return a === b;
  }
  return Boolean(val[s[0]]);
}

export function toDisplay(s: string, unicode: boolean): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === NOT) out += unicode ? NOT_U : '!';
    else if (c === AND) out += unicode ? ` ${AND_U} ` : ' & ';
    else if (c === OR) out += unicode ? ` ${OR_U} ` : ' | ';
    else if (c === IMP) out += unicode ? ` ${IMP_U} ` : ' -> ';
    else if (c === IFF) out += unicode ? ` ${IFF_U} ` : ' <-> ';
    else out += c;
  }
  return out;
}

export function showEq(input: string, unicode: boolean): string {
  let s = input;
  while (s.length >= 2 && s[0] === '(' && matchParen(s, 0) === s.length - 1) {
    s = s.slice(1, s.length - 1);
  }
  return toDisplay(s, unicode);
}

export function checkEquivalent(
  originalBracketed: string,
  simplifiedBracketed: string
): { variables: string[]; rows: TruthTableRow[]; equivalent: boolean } {
  const varSet = new Set<string>();
  for (const ch of originalBracketed + simplifiedBracketed) {
    if (ch >= 'a' && ch <= 'z') varSet.add(ch);
  }
  const variables = Array.from(varSet).sort();
  const n = variables.length;
  const rows: TruthTableRow[] = [];
  let equivalent = true;

  const total = 1 << n;
  for (let mask = 0; mask < total; mask++) {
    const assignment: Record<string, boolean> = {};
    for (let i = 0; i < n; i++) {
      assignment[variables[i]] = ((mask >> (n - 1 - i)) & 1) === 0;
    }
    const orig = evalExpression(originalBracketed, assignment);
    const simp = evalExpression(simplifiedBracketed, assignment);
    const matches = orig === simp;
    if (!matches) equivalent = false;
    rows.push({ assignment, original: orig, simplified: simp, matches });
  }

  return { variables, rows, equivalent };
}

export function runSimplifier(
  entered: string,
  enforceLimits = true
): { ok: true; result: SimplificationResult } | { ok: false; error: string; tokenCount: number; variableCount: number } {
  const cleaned = removeSpaces(convertExpression(entered));
  const tokenCount = countTokens(cleaned);
  const variableCount = countVariables(cleaned);

  const v = validateExpression(cleaned);
  if (!v.valid) {
    return { ok: false, error: v.error ?? 'Invalid expression.', tokenCount, variableCount };
  }

  if (enforceLimits) {
    const lim = checkLimits(cleaned);
    if (!lim.valid) {
      return { ok: false, error: lim.error ?? 'Expression outside assignment limits.', tokenCount, variableCount };
    }
  } else if (variableCount > 8) {
    return {
      ok: false,
      error: `Too many distinct variables (${variableCount}). Maximum 8 supported for browser truth tables.`,
      tokenCount,
      variableCount,
    };
  }

  const startBracketed = addBrackets(cleaned);
  const steps: SimplificationStep[] = [];
  const seen = new Set<string>([startBracketed]);
  let current = startBracketed;
  const maxSteps = 100;

  while (steps.length < maxSteps) {
    let changed = false;
    for (let law = 0; law < LAW_DEFINITIONS.length; law++) {
      const nextEq = applyFirst(law, current);
      if (nextEq !== null) {
        if (seen.has(nextEq)) {
          changed = false;
          break;
        }
        seen.add(nextEq);
        steps.push({
          stepNumber: steps.length + 1,
          rawExpression: nextEq,
          unicodeExpression: showEq(nextEq, true),
          asciiExpression: showEq(nextEq, false),
          lawName: LAW_DEFINITIONS[law].name,
        });
        current = nextEq;
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }

  const finalRaw = steps.length === 0 ? startBracketed : steps[steps.length - 1].rawExpression;
  const equiv = checkEquivalent(startBracketed, finalRaw);

  return {
    ok: true,
    result: {
      entered,
      cleaned,
      startBracketed,
      steps,
      finalRaw,
      finalUnicode: showEq(finalRaw, true),
      finalAscii: showEq(finalRaw, false),
      variables: equiv.variables,
      truthTable: equiv.rows,
      equivalent: equiv.equivalent,
      tokenCount,
      variableCount,
    },
  };
}
