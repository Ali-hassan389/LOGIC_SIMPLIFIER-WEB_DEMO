import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Plus, Trash2, Play } from 'lucide-react';
import {
  BUILTIN_INFERENCE_RULES,
  InferenceArgument,
  MAX_PREMISES,
  SAMPLE_CUSTOM_ARGUMENT,
  testInferenceArgument,
} from '../logic/inference';

const INVALID_FALLACY_SAMPLE: InferenceArgument = {
  id: 'affirming-consequent',
  name: 'Affirming the Consequent (Invalid)',
  premises: ['p -> q', 'q'],
  conclusion: 'p',
};

export const InferenceTesterView: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(BUILTIN_INFERENCE_RULES[0].id);
  const [argumentName, setArgumentName] = useState<string>(BUILTIN_INFERENCE_RULES[0].name);
  const [premises, setPremises] = useState<string[]>([...BUILTIN_INFERENCE_RULES[0].premises]);
  const [conclusion, setConclusion] = useState<string>(BUILTIN_INFERENCE_RULES[0].conclusion);
  const [activeArgument, setActiveArgument] = useState<InferenceArgument>(
    BUILTIN_INFERENCE_RULES[0]
  );

  const outcome = useMemo(() => testInferenceArgument(activeArgument), [activeArgument]);

  const loadArgument = (arg: InferenceArgument) => {
    setSelectedId(arg.id);
    setArgumentName(arg.name);
    setPremises([...arg.premises]);
    setConclusion(arg.conclusion);
    setActiveArgument(arg);
  };

  const handleUpdatePremise = (idx: number, val: string) => {
    const next = [...premises];
    next[idx] = val;
    setPremises(next);
    setSelectedId('custom');
    setArgumentName('Custom Argument');
  };

  const handleAddPremise = () => {
    if (premises.length >= MAX_PREMISES) return;
    setPremises([...premises, '']);
    setSelectedId('custom');
    setArgumentName('Custom Argument');
  };

  const handleRemovePremise = (idx: number) => {
    if (premises.length <= 1) return;
    setPremises(premises.filter((_, i) => i !== idx));
    setSelectedId('custom');
    setArgumentName('Custom Argument');
  };

  const handleRunCustom = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveArgument({
      id: selectedId,
      name: argumentName,
      premises,
      conclusion,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Interactive Stage */}
      <div className="space-y-6 lg:col-span-8">
        <section className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="mb-4">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Rules of Inference Tester
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Select one of the 9 standard rules of inference or construct a custom argument (up to {MAX_PREMISES} premises) to evaluate every critical row.
            </p>
          </div>

          <form onSubmit={handleRunCustom} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Premises ({premises.length}/{MAX_PREMISES})
                </label>
                <button
                  type="button"
                  onClick={handleAddPremise}
                  disabled={premises.length >= MAX_PREMISES}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add premise
                </button>
              </div>

              {premises.map((p, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-8 shrink-0 font-mono text-xs font-semibold text-slate-500">
                    P{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={p}
                    onChange={(e) => handleUpdatePremise(idx, e.target.value)}
                    placeholder="e.g. p -> q"
                    aria-label={`Premise ${idx + 1}`}
                    className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePremise(idx)}
                    disabled={premises.length <= 1}
                    aria-label={`Remove premise ${idx + 1}`}
                    className="rounded p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 pt-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <span className="w-20 shrink-0 font-mono text-xs font-semibold text-slate-700">
                  ∴ Conclusion
                </span>
                <input
                  type="text"
                  value={conclusion}
                  onChange={(e) => {
                    setConclusion(e.target.value);
                    setSelectedId('custom');
                    setArgumentName('Custom Argument');
                  }}
                  placeholder="e.g. q"
                  aria-label="Conclusion"
                  className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-sky-600 px-5 py-2 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-sky-700"
                >
                  <Play className="h-4 w-4" />
                  Test Argument
                </button>
              </div>
            </div>
          </form>

          {!outcome.ok && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{outcome.error}</span>
            </div>
          )}
        </section>

        {outcome.ok && (
          <>
            {/* Verdict Summary */}
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-500">
                    Testing: {outcome.result.argument.name}
                  </div>
                  <div className="mt-1.5 font-mono text-sm text-slate-900">
                    {outcome.result.formattedPremises.join(', ')} ⊢{' '}
                    <span className="font-semibold">{outcome.result.formattedConclusion}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                    <span>{outcome.result.variables.length} variables</span>
                    <span aria-hidden="true">·</span>
                    <span>{outcome.result.rows.length} rows</span>
                    <span aria-hidden="true">·</span>
                    <span>{outcome.result.criticalRowCount} critical rows</span>
                  </div>
                </div>

                <div
                  className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-semibold ${
                    outcome.result.valid
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {outcome.result.valid ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600" />
                  )}
                  <span>{outcome.result.valid ? 'Valid Argument' : 'Invalid (False)'}</span>
                </div>
              </div>

              {!outcome.result.valid && outcome.result.counterexamples.length > 0 && (
                <div className="mt-4 rounded-md border border-red-200 bg-red-50/60 p-4">
                  <div className="text-xs font-semibold text-red-900">
                    Counterexample Row{outcome.result.counterexamples.length > 1 ? 's' : ''} (all premises True, conclusion False)
                  </div>
                  <div className="mt-2 space-y-1 font-mono text-xs text-red-800">
                    {outcome.result.counterexamples.map((ce, i) => (
                      <div key={i}>
                        {outcome.result.variables
                          .map((v) => `${v} = ${ce[v] ? 'T' : 'F'}`)
                          .join(', ')}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Truth Table */}
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Argument Truth Table
                </h2>
                <span className="text-xs text-slate-500">
                  Critical rows have every premise evaluate to T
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
                      {outcome.result.formattedPremises.map((expr, idx) => (
                        <th
                          key={idx}
                          title={expr}
                          className={`px-3 py-2 font-semibold text-slate-700 ${
                            idx === 0 ? 'border-l border-slate-200' : ''
                          }`}
                        >
                          P{idx + 1}
                        </th>
                      ))}
                      <th className="border-l border-slate-200 px-3 py-2 font-semibold text-slate-900">
                        Conclusion
                      </th>
                      <th className="px-3 py-2 font-semibold text-slate-700">Critical</th>
                    </tr>
                  </thead>
                  <tbody>
                    {outcome.result.rows.map((row, idx) => {
                      let rowClass = 'border-b border-slate-100 last:border-b-0';
                      if (row.isCounterexample) {
                        rowClass += ' bg-red-50';
                      } else if (row.critical) {
                        rowClass += ' bg-emerald-50/60';
                      }
                      return (
                        <tr key={idx} className={rowClass}>
                          {outcome.result.variables.map((v) => (
                            <td key={v} className="px-3 py-2 text-slate-700">
                              {row.assignment[v] ? 'T' : 'F'}
                            </td>
                          ))}
                          {row.premiseValues.map((val, pIdx) => (
                            <td
                              key={pIdx}
                              className={`px-3 py-2 text-slate-800 ${
                                pIdx === 0 ? 'border-l border-slate-200' : ''
                              }`}
                            >
                              {val ? 'T' : 'F'}
                            </td>
                          ))}
                          <td className="border-l border-slate-200 px-3 py-2 font-semibold text-slate-900">
                            {row.conclusionValue ? 'T' : 'F'}
                          </td>
                          <td className="px-3 py-2 font-sans text-xs font-medium">
                            {row.isCounterexample ? (
                              <span className="text-red-700">Yes — Counterexample</span>
                            ) : row.critical ? (
                              <span className="text-emerald-700">Yes</span>
                            ) : (
                              <span className="text-slate-400">No</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Rules Selector Deck */}
      <aside className="space-y-6 lg:col-span-4">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            9 Standard Rules of Inference
          </h2>
          <div className="mt-3 space-y-2">
            {BUILTIN_INFERENCE_RULES.map((rule, idx) => {
              const active = selectedId === rule.id;
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() => loadArgument(rule)}
                  className={`w-full rounded-md border p-3 text-left transition-colors ${
                    active
                      ? 'border-sky-300 bg-sky-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">
                    {idx + 1}. {rule.name}
                  </div>
                  <div className="mt-1 font-mono text-xs text-slate-600">
                    {rule.premises.join(', ')} ⊢ {rule.conclusion}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Additional Examples</h2>
          <div className="mt-3 space-y-2">
            {[SAMPLE_CUSTOM_ARGUMENT, INVALID_FALLACY_SAMPLE].map((sample) => {
              const active = selectedId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => loadArgument(sample)}
                  className={`w-full rounded-md border p-3 text-left transition-colors ${
                    active
                      ? 'border-sky-300 bg-sky-50/70'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold text-slate-900">{sample.name}</div>
                  <div className="mt-1 font-mono text-xs text-slate-600">
                    {sample.premises.join(', ')} ⊢ {sample.conclusion}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </aside>
    </div>
  );
};
