import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  GitBranch,
  Route,
  Network,
  RotateCcw,
  Plus,
} from 'lucide-react';
import {
  addEdge,
  addVertex,
  BipartiteReport,
  cloneGraph,
  createEmptyGraph,
  findVertex,
  GraphData,
  HamiltonianReport,
  KruskalReport,
  makeTestGraphOne,
  makeTestGraphTwo,
  MAX_VERTICES,
  runBipartitePart,
  runHamiltonianPart,
  runKruskalPart,
} from '../logic/graph';
import { GraphCanvas } from './GraphCanvas';

type GraphSource = 'test1' | 'test2' | 'custom';
type ActiveOperation = 'none' | 'bipartite' | 'hamiltonian' | 'kruskal';
type MatrixTab = 'adjacency' | 'weighted';

export const GraphAnalyzerView: React.FC = () => {
  const [source, setSource] = useState<GraphSource>('test1');
  const [graph, setGraph] = useState<GraphData>(() => makeTestGraphOne());
  const [activeOp, setActiveOp] = useState<ActiveOperation>('none');
  const [matrixTab, setMatrixTab] = useState<MatrixTab>('adjacency');

  const [bipartiteReport, setBipartiteReport] = useState<BipartiteReport | null>(null);
  const [hamiltonianReport, setHamiltonianReport] = useState<HamiltonianReport | null>(null);
  const [kruskalReport, setKruskalReport] = useState<KruskalReport | null>(null);

  // Custom graph builder form state
  const [customVerticesInput, setCustomVerticesInput] = useState('A, B, C, D, E');
  const [customEdgesInput, setCustomEdgesInput] = useState('A-B:3\nB-C:2\nC-D:4\nD-E:5\nE-A:6\nA-C:7');
  const [customError, setCustomError] = useState<string | null>(null);

  const clearReports = () => {
    setActiveOp('none');
    setBipartiteReport(null);
    setHamiltonianReport(null);
    setKruskalReport(null);
  };

  const loadGraphOne = () => {
    setSource('test1');
    setGraph(makeTestGraphOne());
    setMatrixTab('adjacency');
    clearReports();
  };

  const loadGraphTwo = () => {
    setSource('test2');
    setGraph(makeTestGraphTwo());
    setMatrixTab('adjacency');
    clearReports();
  };

  const handleResetCurrent = () => {
    if (source === 'test1') loadGraphOne();
    else if (source === 'test2') loadGraphTwo();
    else handleApplyCustomGraph();
  };

  const handleApplyCustomGraph = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setCustomError(null);
    const names = customVerticesInput
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const uniqueNames = Array.from(new Set(names));
    if (uniqueNames.length < 1 || uniqueNames.length > MAX_VERTICES) {
      setCustomError(`Enter between 1 and ${MAX_VERTICES} unique vertex names.`);
      return;
    }

    const g = createEmptyGraph();
    for (const name of uniqueNames) addVertex(g, name);

    const lines = customEdgesInput
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);

    let skipped = 0;
    for (const line of lines) {
      // Accept "A-B:5", "A B 5", or "A-B"
      const [pairPart, weightPart] = line.split(':');
      const tokens = pairPart
        .split(/[\s,-]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (tokens.length < 2) {
        skipped++;
        continue;
      }
      const u = findVertex(g, tokens[0]);
      const v = findVertex(g, tokens[1]);
      if (u === -1 || v === -1 || u === v) {
        skipped++;
        continue;
      }
      const parsedWeight = weightPart
        ? Number.parseInt(weightPart.trim(), 10)
        : tokens[2]
          ? Number.parseInt(tokens[2], 10)
          : 0;
      addEdge(g, u, v, Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0);
    }

    if (skipped > 0) {
      setCustomError(`Loaded graph, but skipped ${skipped} unrecognized edge line(s).`);
    }

    setSource('custom');
    setGraph(g);
    setMatrixTab('adjacency');
    clearReports();
  };

  const handleRunBipartite = () => {
    const report = runBipartitePart(graph);
    setGraph(cloneGraph(report.updatedGraph));
    setBipartiteReport(report);
    setHamiltonianReport(null);
    setKruskalReport(null);
    setActiveOp('bipartite');
    setMatrixTab('adjacency');
  };

  const handleRunHamiltonian = () => {
    const report = runHamiltonianPart(graph);
    setGraph(cloneGraph(report.updatedGraph));
    setHamiltonianReport(report);
    setBipartiteReport(null);
    setKruskalReport(null);
    setActiveOp('hamiltonian');
    setMatrixTab('adjacency');
  };

  const handleRunKruskal = () => {
    const report = runKruskalPart(graph);
    setGraph(cloneGraph(report.updatedGraph));
    setKruskalReport(report);
    setBipartiteReport(null);
    setHamiltonianReport(null);
    setActiveOp('kruskal');
    setMatrixTab('weighted');
  };

  const mstEdgeKeys = useMemo(() => {
    if (activeOp !== 'kruskal' || !kruskalReport) return null;
    const set = new Set<string>();
    for (const edge of kruskalReport.mstEdges) {
      const a = Math.min(edge.fromIndex, edge.toIndex);
      const b = Math.max(edge.fromIndex, edge.toIndex);
      set.add(`${a}-${b}`);
    }
    return set;
  }, [activeOp, kruskalReport]);

  const activeBipartiteColors = useMemo(() => {
    if (activeOp === 'bipartite' && bipartiteReport) {
      return bipartiteReport.afterColors;
    }
    if (activeOp === 'hamiltonian' && hamiltonianReport && hamiltonianReport.stillBipartite) {
      return hamiltonianReport.bipartiteColors;
    }
    return null;
  }, [activeOp, bipartiteReport, hamiltonianReport]);

  const activeRoute = useMemo(() => {
    if (activeOp === 'hamiltonian' && hamiltonianReport) {
      return hamiltonianReport.afterCircuit ?? hamiltonianReport.beforePath;
    }
    return null;
  }, [activeOp, hamiltonianReport]);

  const hasWeights = useMemo(
    () => graph.weight.some((row) => row.some((w) => w > 0)),
    [graph]
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Interactive Stage */}
      <div className="space-y-6 lg:col-span-8">
        <section className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Graph Theory Analyzer
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Inspect and mutate the graph across bipartite 2-coloring, Hamiltonian circuit construction, and Kruskal minimum spanning tree extraction.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetCurrent}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Graph
            </button>
          </div>

          <GraphCanvas
            graph={graph}
            bipartiteColors={activeBipartiteColors}
            highlightRoute={activeRoute}
            mstEdgeKeys={mstEdgeKeys}
            showWeights={activeOp === 'kruskal' || hasWeights}
          />
        </section>

        {/* Active Operation Output */}
        {activeOp === 'bipartite' && bipartiteReport && (
          <section className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Bipartite Check &amp; Subdivision Repair
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                  bipartiteReport.afterBipartite ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {bipartiteReport.afterBipartite ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                {bipartiteReport.afterBipartite ? 'Bipartite' : 'Still Not Bipartite'}
              </span>
            </div>

            <div className="mt-4 space-y-2 text-sm text-slate-700">
              {bipartiteReport.logs.map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>

            {bipartiteReport.afterBipartite && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-sky-200 bg-sky-50/60 p-3">
                  <div className="text-xs font-semibold text-sky-900">Partition Set 1</div>
                  <div className="mt-1 font-mono text-sm text-sky-800">
                    {'{' + bipartiteReport.set1.join(', ') + '}'}
                  </div>
                </div>
                <div className="rounded-md border border-amber-200 bg-amber-50/60 p-3">
                  <div className="text-xs font-semibold text-amber-900">Partition Set 2</div>
                  <div className="mt-1 font-mono text-sm text-amber-800">
                    {'{' + bipartiteReport.set2.join(', ') + '}'}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {activeOp === 'hamiltonian' && hamiltonianReport && (
          <section className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Hamiltonian Path &amp; Circuit Analysis
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                  hamiltonianReport.afterCircuit ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {hamiltonianReport.afterCircuit ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                {hamiltonianReport.afterCircuit ? 'Hamiltonian Circuit Found' : 'No Circuit Found'}
              </span>
            </div>

            <div className="mt-4 space-y-2 text-sm text-slate-700">
              {hamiltonianReport.logs.map((line, i) => (
                <p key={i} className="font-mono text-xs sm:text-sm">
                  {line}
                </p>
              ))}
            </div>
          </section>
        )}

        {activeOp === 'kruskal' && kruskalReport && (
          <section className="rounded-lg border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Kruskal&apos;s Minimum Spanning Tree
              </h2>
              <div className="flex items-center gap-2 font-mono text-xs text-slate-600 tabular-nums">
                <span>Total weight: {kruskalReport.totalWeight}</span>
                <span aria-hidden="true">·</span>
                <span>{kruskalReport.mstEdgeCount} MST edges</span>
              </div>
            </div>

            {(kruskalReport.preparedGraph1 || kruskalReport.wasDisconnected) && (
              <div className="mt-3 space-y-1 text-xs text-slate-600">
                {kruskalReport.preparedGraph1 && (
                  <p>Prepared Test Graph 1 by subdividing E-G (vertex H) and adding edge F-C.</p>
                )}
                {kruskalReport.wasDisconnected && kruskalReport.connectingEdge && (
                  <p>
                    Graph was disconnected — added bridge edge{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {kruskalReport.connectingEdge.fromName}-{kruskalReport.connectingEdge.toName}
                    </span>{' '}
                    (weight {kruskalReport.connectingEdge.weight}).
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="px-3 py-2 font-semibold text-slate-700">Edge</th>
                    <th className="px-3 py-2 font-semibold text-slate-700">Weight</th>
                    <th className="px-3 py-2 font-semibold text-slate-700">Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {kruskalReport.decisions.map((d, idx) => (
                    <tr
                      key={`${d.fromName}-${d.toName}-${idx}`}
                      className={`border-b border-slate-100 last:border-b-0 ${
                        d.accepted ? 'bg-emerald-50/40' : ''
                      }`}
                    >
                      <td className="px-3 py-2 font-mono font-medium text-slate-900">
                        {d.fromName} – {d.toName}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-700 tabular-nums">
                        {d.weight}
                      </td>
                      <td
                        className={`px-3 py-2 text-xs font-medium ${
                          d.accepted ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {d.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Adjacency & Weighted Matrices */}
        <section className="rounded-lg border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Graph Matrices</h2>
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMatrixTab('adjacency')}
                className={`rounded px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  matrixTab === 'adjacency'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Adjacency Matrix
              </button>
              <button
                type="button"
                onClick={() => setMatrixTab('weighted')}
                className={`rounded px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  matrixTab === 'weighted'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Weighted Matrix
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="border-collapse font-mono text-xs tabular-nums">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="px-2.5 py-2 text-left text-slate-400">V</th>
                  {graph.names.map((name) => (
                    <th key={name} className="px-2.5 py-2 text-center font-semibold text-slate-700">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {graph.names.map((rowName, i) => {
                  const row = matrixTab === 'adjacency' ? graph.matrix[i] : graph.weight[i];
                  return (
                    <tr key={rowName} className="border-b border-slate-100 last:border-b-0">
                      <th className="border-r border-slate-200 px-2.5 py-2 text-left font-semibold text-slate-700">
                        {rowName}
                      </th>
                      {row.map((val, j) => (
                        <td
                          key={j}
                          className={`px-2.5 py-2 text-center ${
                            val > 0 ? 'font-semibold text-sky-700' : 'text-slate-300'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Control Deck */}
      <aside className="space-y-6 lg:col-span-4">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">1. Choose Graph</h2>
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={loadGraphOne}
              className={`w-full rounded-md border p-3 text-left transition-colors ${
                source === 'test1'
                  ? 'border-sky-300 bg-sky-50/70'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-semibold text-slate-900">Test Graph 1</div>
              <div className="mt-0.5 text-xs text-slate-600">
                7 vertices (A–G), 8 edges · Contains E–F–G odd cycle and D–E bridge
              </div>
            </button>

            <button
              type="button"
              onClick={loadGraphTwo}
              className={`w-full rounded-md border p-3 text-left transition-colors ${
                source === 'test2'
                  ? 'border-sky-300 bg-sky-50/70'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-semibold text-slate-900">Test Graph 2</div>
              <div className="mt-0.5 text-xs text-slate-600">
                7 vertices (S1–S3, C1–C4), 5 edges · Bipartite &amp; disconnected
              </div>
            </button>
          </div>

          <form onSubmit={handleApplyCustomGraph} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
            <div className="text-xs font-semibold text-slate-900">Custom Graph Builder</div>
            <div>
              <label className="block text-xs text-slate-600" htmlFor="custom-vertices">
                Vertices (comma or space separated, max 20)
              </label>
              <input
                id="custom-vertices"
                type="text"
                value={customVerticesInput}
                onChange={(e) => setCustomVerticesInput(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600" htmlFor="custom-edges">
                Edges (one per line: <span className="font-mono">U-V</span> or{' '}
                <span className="font-mono">U-V:weight</span>)
              </label>
              <textarea
                id="custom-edges"
                rows={4}
                value={customEdgesInput}
                onChange={(e) => setCustomEdgesInput(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
              />
            </div>
            {customError && <p className="text-xs text-red-600">{customError}</p>}
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Load Custom Graph
            </button>
          </form>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">2. Run Graph Operations</h2>
          <p className="mt-1 text-xs text-slate-500">
            Operations mutate the active graph in sequence, matching the Q2 menu flow.
          </p>
          <div className="mt-3 space-y-2.5">
            <button
              type="button"
              onClick={handleRunBipartite}
              className={`flex w-full items-start gap-3 rounded-md border p-3 text-left transition-colors ${
                activeOp === 'bipartite'
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <GitBranch className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="text-xs font-semibold">Check &amp; Fix Bipartite Graph</div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    activeOp === 'bipartite' ? 'text-sky-100' : 'text-slate-500'
                  }`}
                >
                  BFS 2-coloring and edge subdivision on odd cycles
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleRunHamiltonian}
              className={`flex w-full items-start gap-3 rounded-md border p-3 text-left transition-colors ${
                activeOp === 'hamiltonian'
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Route className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="text-xs font-semibold">Check &amp; Make Hamiltonian Graph</div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    activeOp === 'hamiltonian' ? 'text-sky-100' : 'text-slate-500'
                  }`}
                >
                  Search path/circuit, add F–C chord, re-verify bipartiteness
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleRunKruskal}
              className={`flex w-full items-start gap-3 rounded-md border p-3 text-left transition-colors ${
                activeOp === 'kruskal'
                  ? 'border-sky-500 bg-sky-600 text-white'
                  : 'border-slate-200 bg-white text-slate-900 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <Network className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="text-xs font-semibold">Prepare &amp; Find MST (Kruskal)</div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    activeOp === 'kruskal' ? 'text-sky-100' : 'text-slate-500'
                  }`}
                >
                  Assign weights, connect components, run Union-Find MST
                </div>
              </div>
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
};
