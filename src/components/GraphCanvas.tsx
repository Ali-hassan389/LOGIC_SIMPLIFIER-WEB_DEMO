import React from 'react';
import { GraphData } from '../logic/graph';

interface GraphCanvasProps {
  graph: GraphData;
  bipartiteColors?: number[] | null;
  conflictEdge?: [number, number] | null;
  highlightRoute?: number[] | null;
  mstEdgeKeys?: Set<string> | null;
  showWeights?: boolean;
}

interface Point {
  x: number;
  y: number;
}

function edgeKey(u: number, v: number): string {
  return u < v ? `${u}-${v}` : `${v}-${u}`;
}

function computePositions(names: string[]): Point[] {
  const n = names.length;
  const presetGraph1: Record<string, Point> = {
    A: { x: 95, y: 185 },
    B: { x: 205, y: 95 },
    C: { x: 205, y: 275 },
    D: { x: 325, y: 185 },
    E: { x: 455, y: 185 },
    F: { x: 565, y: 95 },
    G: { x: 565, y: 275 },
    H: { x: 495, y: 275 },
  };

  const presetGraph2: Record<string, Point> = {
    S1: { x: 180, y: 80 },
    S2: { x: 180, y: 185 },
    S3: { x: 180, y: 290 },
    C1: { x: 480, y: 60 },
    C2: { x: 480, y: 145 },
    C3: { x: 480, y: 230 },
    C4: { x: 480, y: 315 },
  };

  const isGraph1Like = n >= 7 && names[0] === 'A' && names[3] === 'D' && names[4] === 'E';
  const isGraph2Like = n >= 7 && names[0] === 'S1' && names[3] === 'C1';

  const cx = 330;
  const cy = 185;
  const rx = 235;
  const ry = 135;

  return names.map((name, i) => {
    if (isGraph1Like && presetGraph1[name]) {
      return presetGraph1[name];
    }
    if (isGraph2Like && presetGraph2[name]) {
      return presetGraph2[name];
    }
    const angle = (2 * Math.PI * i) / Math.max(n, 1) - Math.PI / 2;
    return {
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    };
  });
}

export const GraphCanvas: React.FC<GraphCanvasProps> = ({
  graph,
  bipartiteColors,
  conflictEdge,
  highlightRoute,
  mstEdgeKeys,
  showWeights = false,
}) => {
  const n = graph.names.length;
  const positions = computePositions(graph.names);

  const routeEdges = new Set<string>();
  if (highlightRoute && highlightRoute.length > 1) {
    for (let i = 0; i < highlightRoute.length - 1; i++) {
      routeEdges.add(edgeKey(highlightRoute[i], highlightRoute[i + 1]));
    }
  }

  const conflictKey =
    conflictEdge && conflictEdge[0] !== -1 && conflictEdge[1] !== -1
      ? edgeKey(conflictEdge[0], conflictEdge[1])
      : null;

  const edges: { u: number; v: number; weight: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (graph.matrix[i][j] === 1) {
        edges.push({ u: i, v: j, weight: graph.weight[i][j] });
      }
    }
  }

  if (n === 0) {
    return (
      <div className="flex h-[370px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
        No vertices in the current graph. Load a test graph or create a custom graph.
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white">
      <svg
        viewBox="0 0 660 370"
        className="h-[370px] w-full select-none"
        role="img"
        aria-label={`Graph diagram with ${n} vertices and ${edges.length} edges`}
      >
        <defs>
          <pattern id="graph-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#F1F5F9" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="660" height="370" fill="url(#graph-grid)" />

        {/* Edges */}
        {edges.map(({ u, v, weight }) => {
          const p1 = positions[u];
          const p2 = positions[v];
          const key = edgeKey(u, v);
          const isConflict = conflictKey === key;
          const isRoute = routeEdges.has(key);
          const isMst = mstEdgeKeys ? mstEdgeKeys.has(key) : false;
          const isRejectedInMst = Boolean(mstEdgeKeys && !isMst);

          // Curve long chord edges like F-C slightly so labels don't collide with D-E
          const isFC =
            (graph.names[u] === 'F' && graph.names[v] === 'C') ||
            (graph.names[u] === 'C' && graph.names[v] === 'F');

          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2;
          const ctrlX = isFC ? midX : midX;
          const ctrlY = isFC ? midY - 78 : midY;

          let stroke = '#94A3B8';
          let strokeWidth = 2;
          let dashArray: string | undefined;

          if (isConflict) {
            stroke = '#DC2626';
            strokeWidth = 3.5;
          } else if (isMst) {
            stroke = '#059669';
            strokeWidth = 3.5;
          } else if (isRoute) {
            stroke = '#0284C7';
            strokeWidth = 3.5;
          } else if (isRejectedInMst) {
            stroke = '#CBD5E1';
            strokeWidth = 1.75;
            dashArray = '5 5';
          }

          const labelX = isFC ? (p1.x + 2 * ctrlX + p2.x) / 4 : midX;
          const labelY = isFC ? (p1.y + 2 * ctrlY + p2.y) / 4 : midY;

          return (
            <g key={key}>
              {isFC ? (
                <path
                  d={`M ${p1.x} ${p1.y} Q ${ctrlX} ${ctrlY} ${p2.x} ${p2.y}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dashArray}
                />
              ) : (
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={dashArray}
                />
              )}

              {showWeights && weight > 0 && (
                <g transform={`translate(${labelX}, ${labelY})`}>
                  <rect
                    x="-12"
                    y="-10"
                    width="24"
                    height="20"
                    rx="4"
                    fill={isMst ? '#ECFDF5' : '#FFFFFF'}
                    stroke={isMst ? '#059669' : '#CBD5E1'}
                    strokeWidth="1"
                  />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-mono text-[11px] font-semibold"
                    fill={isMst ? '#047857' : '#475569'}
                  >
                    {weight}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Vertices */}
        {graph.names.map((name, idx) => {
          const p = positions[idx];
          const colorCode = bipartiteColors ? bipartiteColors[idx] : -1;
          const isBadVertex =
            conflictEdge && (conflictEdge[0] === idx || conflictEdge[1] === idx);

          let fill = '#FFFFFF';
          let stroke = '#334155';
          let textFill = '#0F172A';

          if (colorCode === 0) {
            fill = '#E0F2FE';
            stroke = '#0284C7';
            textFill = '#0369A1';
          } else if (colorCode === 1) {
            fill = '#FEF3C7';
            stroke = '#D97706';
            textFill = '#B45309';
          }

          if (isBadVertex) {
            stroke = '#DC2626';
          }

          return (
            <g key={`${name}-${idx}`} transform={`translate(${p.x}, ${p.y})`}>
              <circle
                r="20"
                fill={fill}
                stroke={stroke}
                strokeWidth={isBadVertex ? 3 : 2}
              />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                className="font-mono text-xs font-semibold"
                fill={textFill}
              >
                {name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Quiet inline legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-600">
        <span>
          <strong className="font-semibold text-slate-800">{n}</strong> vertices
        </span>
        <span aria-hidden="true" className="text-slate-300">
          ·
        </span>
        <span>
          <strong className="font-semibold text-slate-800">{edges.length}</strong> edges
        </span>
        {bipartiteColors && (
          <>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-sky-700">Blue: Set 1</span>
            <span className="text-amber-700">Amber: Set 2</span>
          </>
        )}
        {conflictKey && (
          <>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-medium text-red-700">Red edge: Odd-cycle conflict</span>
          </>
        )}
        {highlightRoute && highlightRoute.length > 1 && (
          <>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-medium text-sky-700">Highlighted path: Hamiltonian route</span>
          </>
        )}
        {mstEdgeKeys && (
          <>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-medium text-emerald-700">Solid green: MST edges</span>
            <span className="text-slate-500">Dashed: Rejected (cycle)</span>
          </>
        )}
      </div>
    </div>
  );
};
