import React, { useState } from 'react';
import { LogicSimplifierView } from './components/LogicSimplifierView';
import { InferenceTesterView } from './components/InferenceTesterView';
import { GraphAnalyzerView } from './components/GraphAnalyzerView';

type ModuleTab = 'simplifier' | 'inference' | 'graph';

const NAV_ITEMS: { id: ModuleTab; label: string }[] = [
  { id: 'simplifier', label: 'Logic Simplifier' },
  { id: 'inference', label: 'Rules of Inference' },
  { id: 'graph', label: 'Graph Analyzer' },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ModuleTab>('simplifier');
  const [resetKey, setResetKey] = useState(0);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('simplifier');
            }}
            className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Discrete Structures
          </a>

          <nav
            aria-label="Primary modules"
            className="flex items-center gap-6 overflow-x-auto text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`border-b-2 py-1 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-sky-600 text-slate-900'
                      : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setResetKey((k) => k + 1)}
              className="rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-slate-800"
            >
              Reset View
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        {activeTab === 'simplifier' && <LogicSimplifierView key={`q1a-${resetKey}`} />}
        {activeTab === 'inference' && <InferenceTesterView key={`q1b-${resetKey}`} />}
        {activeTab === 'graph' && <GraphAnalyzerView key={`q2-${resetKey}`} />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:px-6">
          <span>Abdur Rehman and Ali — Discrete Structures Semester Project</span>
          <span>Q1a Logic Law Simplifier · Q1b Rules of Inference · Q2 Graph Theory</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
