import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Play, RotateCcw } from 'lucide-react';
import {
  ALL_LOGIC_LAW_NAMES,
  runSimplifier,
  showEq,
} from '../logic/simplifier';

interface PresetEquation {
  title: string;
  formula: string;
  note: string;
}

const PRESET_EQUATIONS: PresetEquation[] = [
  {
    title: 'INPUT.txt Assignment Sample (Unicode)',
    formula: '((p ∧ p) ∨ (q ∧ ¬q)) ↔ ((p ∨ q) ∧ (p ∨ ¬q))',
    note: '17 tokens · 2 variables',
  },
  {
    title: 'INPUT.txt Assignment Sample (ASCII)',
    formula: '((p&p)|(q&!q))=((p|q)&(p|!q))',
    note: '17 tokens · 2 variables',
  },
  {
    title: 'De Morgan & Absorption Chain',
    formula: '!( !p | (p & q) ) | (p & (q | !q))',
    note: '15 tokens · 2 variables',
  },
  {
    title: 'Contrapositive & Conditional',
    formula: '((p -> q) & (!q -> !p)) & (p | !p)',
    note: '14 tokens · 2 variables',
  },
];

const SYMBOL_BUTTONS = [
  { label: '¬', title: 'Negation (NOT)' },
  { label: '∧', title: 'Conjunction (AND)' },
  { label: '∨', title: 'Disjunction (OR)' },
  { label: '→', title: 'Implication (IF-THEN)' },
  { label: '↔', title: 'Biconditional (IFF)' },
  { label: '(', title: 'Left parenthesis' },
  { label: ')', title: 'Right parenthesis' },
];

export const LogicSimplifierView: React.FC = () => {
  const [equation, setEquation] = useState(PRESET_EQUATIONS[0].formula);
  const [submitted, setSubmitted] = useState(PRESET_EQUATIONS[0].formula);
  const [useUnicode, setUseUnicode] = useState(true);
  const [enforceLimits, setEnforceLimits] = useState(true);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const outcome = useMemo(
    () => runSimplifier(submitted, enforceLimits),
    [submitted, enforceLimits]
  );

  const appliedLaws = useMemo(() => {
    if (!outcome.ok) return new Set<string>();
    return new Set(outcome.result.steps.map((s) => s.lawName));
  }, [outcome]);

  const insertSymbol = (sym: string) => {
    const el = inputRef.current;
    if (!el) {
      setEquation((prev) => prev + sym);
      return;
    }
    const start = el.selectionStart ?? equation.length;
    const end = el.selectionEnd ?? equation.length;
    const next = equation.slice(0, start) + sym + equation.slice(end);
    setEquation(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + sym.length, start + sym.length);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(equation);
  };

  const loadPreset = (formula: string) => {
    setEquation(formula);
    setSubmitted(formula);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Interactive Stage */}
      <div className="space-y-6 lg:col-span-8">
        <section className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Logic Law Simplifier
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Enter a propositional logic formula using lowercase variables (a–z), constants (T, F), and Unicode or ASCII operators.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setUseUnicode(true)}
                className={`rounded px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  useUnicode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Unicode (¬ ∧ ∨)
              </button>
              <button
                type="button"
                onClick={() => setUseUnicode(false)}
                className={`rounded px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  !useUnicode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ASCII (! &amp; |)
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={inputRef}
                type="text"
                value={equation}
                onChange={(e) => setEquation(e.target.value)}
                placeholder="e.g. ((p ∧ p) ∨ (q ∧ ¬q)) ↔ ((p ∨ q) ∧ (p ∨ ¬q))"
                aria-label="Propositional logic equation"
                className="flex-1 rounded-md border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-sky-600 px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
              >
                <Play className="h-4 w-4" />
                Simplify
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-slate-500">Insert:</span>
                {SYMBOL_BUTTONS.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    title={s.title}
                    onClick={() => insertSymbol(s.label)}
                    className="h-8 min-w-8 rounded border border-slate-200 bg-slate-50 px-2 font-mono text-sm text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-100"
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={enforceLimits}
                  onChange={(e) => setEnforceLimits(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
                />
                <span>Strict Q1a limits (10–20 tokens, ≤ 4 variables)</span>
              </label>
            </div>
          </form>

          {!outcome.ok && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="font-medium">Invalid expression</p>
                <p className="mt-0.5 text-red-700">{outcome.error}</p>
                <p className="mt-1 text-xs text-red-600">
                  Detected {outcome.tokenCount} tokens · {outcome.variableCount} distinct variables
                </p>
              </div>
            </div>
          )}
        </section>

        {outcome.ok && (
          <>
            {/* Step-by-step Derivation */}
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base font-semibold text-slate-900">
                  Step-by-Step Derivation
                </h2>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                  <span>{outcome.result.tokenCount} tokens</span>
                  <span aria-hidden="true">·</span>
                  <span>{outcome.result.variableCount} variables</span>
                  <span aria-hidden="true">·</span>
                  <span>{outcome.result.steps.length} steps</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-col justify-between gap-1 border-b border-slate-100 pb-2.5 sm:flex-row sm:items-baseline">
                  <div className="flex items-baseline gap-3">
                    <span className="w-16 shrink-0 text-xs font-medium text-slate-500">
                      Original
                    </span>
                    <span className="font-mono text-sm text-slate-900 break-all">
                      {showEq(outcome.result.startBracketed, useUnicode)}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">Parsed input</span>
                </div>

                {outcome.result.steps.length === 0 ? (
                  <p className="py-2 text-sm text-slate-600">
                    No law applies; the equation is already in its simplest form.
                  </p>
                ) : (
                  outcome.result.steps.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="flex flex-col justify-between gap-1 border-b border-slate-100 pb-2.5 last:border-b-0 sm:flex-row sm:items-baseline"
                    >
                      <div className="flex items-baseline gap-3">
                        <span className="w-16 shrink-0 font-mono text-xs text-slate-500 tabular-nums">
                          Step {step.stepNumber}
                        </span>
                        <span className="font-mono text-sm text-slate-900 break-all">
                          {useUnicode ? step.unicodeExpression : step.asciiExpression}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs font-medium text-sky-700">
                        {step.lawName}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
                <div>
                  <span className="text-xs font-medium text-slate-500">Final Simplified Form</span>
                  <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                    {useUnicode ? outcome.result.finalUnicode : outcome.result.finalAscii}
                  </p>
                </div>
                <div
                  className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                    outcome.result.equivalent ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {outcome.result.equivalent ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <AlertCircle className="h-4 w-4" />
                  )}
                  <span>
                    Truth-table check:{' '}
                    {outcome.result.equivalent ? 'EQUIVALENT' : 'NOT EQUIVALENT'}
                  </span>
                </div>
              </div>
            </section>

            {/* Truth Table Equivalence Check */}
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Truth-Table Equivalence Verification
                </h2>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {outcome.result.truthTable.length} rows
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left font-mono text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      {outcome.result.variables.map((v) => (
                        <th key={v} className="px-3 py-2 font-semibold text-slate-700">
                          {v}
                        </th>
                      ))}
                      <th className="border-l border-slate-200 px-3 py-2 font-semibold text-slate-700">
                        Original
                      </th>
                      <th className="px-3 py-2 font-semibold text-slate-700">Simplified</th>
                      <th className="px-3 py-2 font-semibold text-slate-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outcome.result.truthTable.map((row, idx) => (
                      <tr
                        key={idx}
                        className={`border-b border-slate-100 last:border-b-0 ${
                          row.matches ? '' : 'bg-red-50'
                        }`}
                      >
                        {outcome.result.variables.map((v) => (
                          <td key={v} className="px-3 py-2 text-slate-700">
                            {row.assignment[v] ? 'T' : 'F'}
                          </td>
                        ))}
                        <td className="border-l border-slate-200 px-3 py-2 font-medium text-slate-900">
                          {row.original ? 'T' : 'F'}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {row.simplified ? 'T' : 'F'}
                        </td>
                        <td
                          className={`px-3 py-2 text-xs font-sans font-medium ${
                            row.matches ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {row.matches ? 'Match' : 'Mismatch'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Concept & Presets Sidebar */}
      <aside className="space-y-6 lg:col-span-4">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Sample Equations</h2>
            <button
              type="button"
              onClick={() => loadPreset(PRESET_EQUATIONS[0].formula)}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Default
            </button>
          </div>
          <div className="space-y-2.5">
            {PRESET_EQUATIONS.map((preset) => {
              const active = submitted === preset.formula;
              return (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => loadPreset(preset.formula)}
                  className={`w-full rounded-md border p-3 text-left transition-colors ${
                    active
                      ? 'border-sky-300 bg-sky-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">{preset.title}</div>
                  <div className="mt-1 font-mono text-xs text-slate-700 break-all">
                    {preset.formula}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">{preset.note}</div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Law Priority Order (1–13)
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            The simplifier scans top-down in exact priority order until no further reduction applies.
          </p>
          <ol className="mt-3 space-y-1.5 text-xs">
            {ALL_LOGIC_LAW_NAMES.map((name, idx) => {
              const used = appliedLaws.has(name);
              return (
                <li
                  key={name}
                  className={`flex items-center justify-between py-1 ${
                    used ? 'font-semibold text-sky-800' : 'text-slate-600'
                  }`}
                >
                  <span>
                    <span className="mr-2 inline-block w-5 font-mono text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {name}
                  </span>
                  {used && <span className="text-[11px] text-sky-700">Applied</span>}
                </li>
              );
            })}
          </ol>
        </section>
      </aside>
    </div>
  );
};
