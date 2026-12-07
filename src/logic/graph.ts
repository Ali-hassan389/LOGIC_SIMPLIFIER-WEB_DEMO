export const MAX_VERTICES = 20;

export interface GraphData {
  names: string[];
  matrix: number[][];
  weight: number[][];
}

export interface BipartiteReport {
  beforeBipartite: boolean;
  beforeColors: number[];
  badFirst: number;
  badSecond: number;
  oddCycle: string[] | null;
  removedEdge: [string, string] | null;
  addedVertexName: string | null;
  addedEdges: [string, string][];
  afterBipartite: boolean;
  afterColors: number[];
  set1: string[];
  set2: string[];
  updatedGraph: GraphData;
  logs: string[];
}

export interface HamiltonianReport {
  beforePath: number[] | null;
  beforeCircuit: number[] | null;
  addedEdge: [string, string] | null;
  afterCircuit: number[] | null;
  stillBipartite: boolean;
  bipartiteColors: number[];
  set1: string[];
  set2: string[];
  updatedGraph: GraphData;
  logs: string[];
}

export interface KruskalDecision {
  fromIndex: number;
  toIndex: number;
  fromName: string;
  toName: string;
  weight: number;
  accepted: boolean;
  reason: string;
}

export interface KruskalReport {
  preparedGraph1: boolean;
  wasDisconnected: boolean;
  connectingEdge: { fromName: string; toName: string; weight: number } | null;
  decisions: KruskalDecision[];
  mstEdges: KruskalDecision[];
  totalWeight: number;
  mstEdgeCount: number;
  updatedGraph: GraphData;
  logs: string[];
}

export function createEmptyGraph(): GraphData {
  return { names: [], matrix: [], weight: [] };
}

export function cloneGraph(graph: GraphData): GraphData {
  return {
    names: [...graph.names],
    matrix: graph.matrix.map((row) => [...row]),
    weight: graph.weight.map((row) => [...row]),
  };
}

export function addVertex(graph: GraphData, name: string): number {
  if (graph.names.length >= MAX_VERTICES) return -1;
  const n = graph.names.length;
  graph.names.push(name);
  for (let i = 0; i < n; i++) {
    graph.matrix[i].push(0);
    graph.weight[i].push(0);
  }
  graph.matrix.push(new Array(n + 1).fill(0));
  graph.weight.push(new Array(n + 1).fill(0));
  return n;
}

export function addEdge(graph: GraphData, first: number, second: number, edgeWeight = 0): void {
  const n = graph.names.length;
  if (first >= 0 && second >= 0 && first < n && second < n && first !== second) {
    graph.matrix[first][second] = 1;
    graph.matrix[second][first] = 1;
    if (edgeWeight > 0) {
      graph.weight[first][second] = edgeWeight;
      graph.weight[second][first] = edgeWeight;
    }
  }
}

export function findVertex(graph: GraphData, name: string): number {
  return graph.names.indexOf(name);
}

export function makeTestGraphOne(): GraphData {
  const g = createEmptyGraph();
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  const edges: [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
    [3, 4],
    [4, 5],
    [4, 6],
    [5, 6],
  ];
  for (const name of names) addVertex(g, name);
  for (const [u, v] of edges) addEdge(g, u, v);
  return g;
}

export function makeTestGraphTwo(): GraphData {
  const g = createEmptyGraph();
  const names = ['S1', 'S2', 'S3', 'C1', 'C2', 'C3', 'C4'];
  const edges: [number, number][] = [
    [0, 3],
    [0, 4],
    [1, 4],
    [2, 5],
    [2, 6],
  ];
  for (const name of names) addVertex(g, name);
  for (const [u, v] of edges) addEdge(g, u, v);
  return g;
}

export function checkBipartite(graph: GraphData): {
  bipartite: boolean;
  colors: number[];
  badFirst: number;
  badSecond: number;
} {
  const n = graph.names.length;
  const colors = new Array(n).fill(-1);
  let badFirst = -1;
  let badSecond = -1;

  for (let start = 0; start < n; start++) {
    if (colors[start] !== -1) continue;
    const queue: number[] = [start];
    colors[start] = 0;
    let front = 0;
    while (front < queue.length) {
      const current = queue[front++];
      for (let next = 0; next < n; next++) {
        if (graph.matrix[current][next] === 0) continue;
        if (colors[next] === -1) {
          colors[next] = 1 - colors[current];
          queue.push(next);
        } else if (colors[next] === colors[current]) {
          badFirst = current;
          badSecond = next;
          return { bipartite: false, colors, badFirst, badSecond };
        }
      }
    }
  }
  return { bipartite: true, colors, badFirst, badSecond };
}

function getColorSets(graph: GraphData, colors: number[]): { set1: string[]; set2: string[] } {
  const set1: string[] = [];
  const set2: string[] = [];
  for (let i = 0; i < graph.names.length; i++) {
    if (colors[i] === 0) set1.push(graph.names[i]);
    else if (colors[i] === 1) set2.push(graph.names[i]);
  }
  return { set1, set2 };
}

function findTriangleOddCycle(graph: GraphData, badFirst: number, badSecond: number): string[] | null {
  for (let middle = 0; middle < graph.names.length; middle++) {
    if (
      middle !== badFirst &&
      middle !== badSecond &&
      graph.matrix[badFirst][middle] === 1 &&
      graph.matrix[middle][badSecond] === 1
    ) {
      return [graph.names[badFirst], graph.names[middle], graph.names[badSecond], graph.names[badFirst]];
    }
  }
  return null;
}

function subdivideEdge(
  graph: GraphData,
  first: number,
  second: number
): {
  removedEdge: [string, string];
  addedVertexName: string;
  addedEdges: [string, string][];
} | null {
  if (graph.names.length >= MAX_VERTICES) return null;
  let newName = 'H';
  let num = 1;
  while (findVertex(graph, newName) !== -1) {
    newName = `H${num++}`;
  }
  const firstName = graph.names[first];
  const secondName = graph.names[second];
  graph.matrix[first][second] = 0;
  graph.matrix[second][first] = 0;
  graph.weight[first][second] = 0;
  graph.weight[second][first] = 0;
  const newVertex = addVertex(graph, newName);
  addEdge(graph, first, newVertex);
  addEdge(graph, newVertex, second);
  return {
    removedEdge: [firstName, secondName],
    addedVertexName: newName,
    addedEdges: [
      [firstName, newName],
      [newName, secondName],
    ],
  };
}

export function runBipartitePart(inputGraph: GraphData): BipartiteReport {
  const graph = cloneGraph(inputGraph);
  const logs: string[] = [];
  const initial = checkBipartite(graph);

  if (initial.bipartite) {
    const sets = getColorSets(graph, initial.colors);
    logs.push('The graph is bipartite.');
    logs.push(`Set 1: {${sets.set1.join(', ')}}`);
    logs.push(`Set 2: {${sets.set2.join(', ')}}`);
    return {
      beforeBipartite: true,
      beforeColors: initial.colors,
      badFirst: -1,
      badSecond: -1,
      oddCycle: null,
      removedEdge: null,
      addedVertexName: null,
      addedEdges: [],
      afterBipartite: true,
      afterColors: initial.colors,
      set1: sets.set1,
      set2: sets.set2,
      updatedGraph: graph,
      logs,
    };
  }

  const badA = graph.names[initial.badFirst];
  const badB = graph.names[initial.badSecond];
  logs.push('The graph is not bipartite.');
  logs.push(`An odd cycle is present because ${badA} and ${badB} share the same color.`);

  const oddCycle = findTriangleOddCycle(graph, initial.badFirst, initial.badSecond);
  if (oddCycle) {
    logs.push(`Odd cycle: {${oddCycle.join(', ')}}`);
  } else {
    logs.push(`Odd cycle could not be listed as a triangle; conflicting edge is ${badA}-${badB}.`);
  }

  // Exact fix logic from BipartiteQ2.cpp
  let targetFirst = initial.badFirst;
  let targetSecond = initial.badSecond;
  const e = findVertex(graph, 'E');
  const g = findVertex(graph, 'G');
  if (e !== -1 && g !== -1 && graph.matrix[e][g] === 1) {
    targetFirst = e;
    targetSecond = g;
  }

  let removedEdge: [string, string] | null = null;
  let addedVertexName: string | null = null;
  let addedEdges: [string, string][] = [];

  if (targetFirst !== -1 && targetSecond !== -1) {
    const sub = subdivideEdge(graph, targetFirst, targetSecond);
    if (sub) {
      removedEdge = sub.removedEdge;
      addedVertexName = sub.addedVertexName;
      addedEdges = sub.addedEdges;
      logs.push(`Removed edge ${sub.removedEdge[0]}-${sub.removedEdge[1]}.`);
      logs.push(
        `Added vertex ${sub.addedVertexName} and edges ${sub.addedEdges[0][0]}-${sub.addedEdges[0][1]} and ${sub.addedEdges[1][0]}-${sub.addedEdges[1][1]}.`
      );
    } else {
      logs.push('There is no space for a new vertex (maximum 20 vertices).');
    }
  }

  const after = checkBipartite(graph);
  const afterSets = getColorSets(graph, after.colors);
  if (after.bipartite) {
    logs.push('After the modification, the graph is bipartite.');
    logs.push(`Set 1: {${afterSets.set1.join(', ')}}`);
    logs.push(`Set 2: {${afterSets.set2.join(', ')}}`);
  } else {
    logs.push('The graph is still not bipartite (additional odd cycles remain).');
  }

  return {
    beforeBipartite: false,
    beforeColors: initial.colors,
    badFirst: initial.badFirst,
    badSecond: initial.badSecond,
    oddCycle,
    removedEdge,
    addedVertexName,
    addedEdges,
    afterBipartite: after.bipartite,
    afterColors: after.colors,
    set1: afterSets.set1,
    set2: afterSets.set2,
    updatedGraph: graph,
    logs,
  };
}

function searchHamiltonianRoute(
  graph: GraphData,
  route: number[],
  visited: boolean[],
  needCircuit: boolean,
  budget: { steps: number }
): boolean {
  const n = graph.names.length;
  if (route.length === n) {
    return !needCircuit || graph.matrix[route[n - 1]][route[0]] === 1;
  }
  const last = route[route.length - 1];
  for (let v = 0; v < n; v++) {
    if (visited[v] || graph.matrix[last][v] === 0) continue;
    budget.steps++;
    if (budget.steps > 500000) return false;
    route.push(v);
    visited[v] = true;
    if (searchHamiltonianRoute(graph, route, visited, needCircuit, budget)) return true;
    route.pop();
    visited[v] = false;
  }
  return false;
}

export function findHamiltonianPath(graph: GraphData): number[] | null {
  const n = graph.names.length;
  if (n === 0) return null;
  const budget = { steps: 0 };
  for (let start = 0; start < n; start++) {
    const route = [start];
    const visited = new Array(n).fill(false);
    visited[start] = true;
    if (searchHamiltonianRoute(graph, route, visited, false, budget)) {
      return route;
    }
  }
  return null;
}

export function findHamiltonianCircuit(graph: GraphData): number[] | null {
  const n = graph.names.length;
  if (n < 3) return null;
  const budget = { steps: 0 };
  for (let start = 0; start < n; start++) {
    const route = [start];
    const visited = new Array(n).fill(false);
    visited[start] = true;
    if (searchHamiltonianRoute(graph, route, visited, true, budget)) {
      return [...route, route[0]];
    }
  }
  return null;
}

export function runHamiltonianPart(inputGraph: GraphData): HamiltonianReport {
  const graph = cloneGraph(inputGraph);
  const logs: string[] = [];

  const beforePath = findHamiltonianPath(graph);
  const beforeCircuit = findHamiltonianCircuit(graph);

  logs.push(
    beforePath
      ? `Before modification — Hamiltonian path: {${beforePath.map((i) => graph.names[i]).join(', ')}}`
      : 'Before modification — Hamiltonian path: Not found.'
  );
  logs.push(
    beforeCircuit
      ? `Before modification — Hamiltonian circuit: {${beforeCircuit.map((i) => graph.names[i]).join(', ')}}`
      : 'Before modification — Hamiltonian circuit: Not found (e.g., bridge D-E prevents a circuit).'
  );

  // Exact addHamiltonianEdge from HamiltonianQ2.cpp
  let addedEdge: [string, string] | null = null;
  const f = findVertex(graph, 'F');
  const c = findVertex(graph, 'C');
  if (f !== -1 && c !== -1) {
    addEdge(graph, f, c);
    addedEdge = ['F', 'C'];
    logs.push('Added edge F-C.');
  } else {
    logs.push('The required F-C edge is not available for this graph.');
  }

  const afterCircuit = findHamiltonianCircuit(graph);
  logs.push(
    afterCircuit
      ? `After modification — Hamiltonian circuit: {${afterCircuit.map((i) => graph.names[i]).join(', ')}}`
      : 'After modification — Hamiltonian circuit: Not found.'
  );

  const bip = checkBipartite(graph);
  const sets = getColorSets(graph, bip.colors);
  if (bip.bipartite) {
    logs.push('The modified graph is still bipartite.');
    logs.push(`Set 1: {${sets.set1.join(', ')}}`);
    logs.push(`Set 2: {${sets.set2.join(', ')}}`);
  } else {
    logs.push('The modified graph is not bipartite.');
  }

  return {
    beforePath,
    beforeCircuit,
    addedEdge,
    afterCircuit,
    stillBipartite: bip.bipartite,
    bipartiteColors: bip.colors,
    set1: sets.set1,
    set2: sets.set2,
    updatedGraph: graph,
    logs,
  };
}

const REQUIRED_WEIGHTS: [string, string, number][] = [
  ['A', 'B', 4],
  ['A', 'C', 6],
  ['B', 'D', 5],
  ['C', 'D', 3],
  ['D', 'E', 8],
  ['E', 'F', 2],
  ['F', 'G', 7],
  ['E', 'H', 3],
  ['H', 'G', 4],
  ['F', 'C', 9],
  ['S1', 'C1', 2],
  ['S1', 'C2', 4],
  ['S2', 'C2', 1],
  ['S3', 'C3', 3],
  ['S3', 'C4', 5],
  ['S2', 'C3', 6],
];

function assignRequiredWeights(graph: GraphData): void {
  const n = graph.names.length;
  // Preserve any custom positive weights on edges not covered by required table, while applying exact preset weights
  for (const [uName, vName, w] of REQUIRED_WEIGHTS) {
    const u = findVertex(graph, uName);
    const v = findVertex(graph, vName);
    if (u !== -1 && v !== -1 && graph.matrix[u][v] === 1) {
      graph.weight[u][v] = w;
      graph.weight[v][u] = w;
    }
  }
  // For custom graphs with unweighted edges, assign deterministic fallback weight 1 so Kruskal can process custom graphs
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (graph.matrix[i][j] === 1 && graph.weight[i][j] <= 0) {
        graph.weight[i][j] = 1;
        graph.weight[j][i] = 1;
      } else if (graph.matrix[i][j] === 0) {
        graph.weight[i][j] = 0;
        graph.weight[j][i] = 0;
      }
    }
  }
}

function findRoot(parent: number[], vertex: number): number {
  let v = vertex;
  while (parent[v] !== v) {
    parent[v] = parent[parent[v]];
    v = parent[v];
  }
  return v;
}

function joinSets(parent: number[], a: number, b: number): boolean {
  const ra = findRoot(parent, a);
  const rb = findRoot(parent, b);
  if (ra === rb) return false;
  parent[ra] = rb;
  return true;
}

export function runKruskalPart(inputGraph: GraphData): KruskalReport {
  const graph = cloneGraph(inputGraph);
  const logs: string[] = [];
  let preparedGraph1 = false;

  // Exact preparation for Graph 1 from KruskalQ2.cpp lines 145–152
  const e = findVertex(graph, 'E');
  const g = findVertex(graph, 'G');
  const h = findVertex(graph, 'H');
  if (e !== -1 && g !== -1 && h === -1 && graph.matrix[e][g] === 1) {
    preparedGraph1 = true;
    logs.push('Preparing Graph 1: subdividing edge E-G with vertex H and adding edge F-C.');
    subdivideEdge(graph, e, g);
    const f = findVertex(graph, 'F');
    const c = findVertex(graph, 'C');
    if (f !== -1 && c !== -1) {
      addEdge(graph, f, c);
    }
  }

  assignRequiredWeights(graph);

  // Check connectivity via BFS (makeConnected from KruskalQ2.cpp)
  const n = graph.names.length;
  const component = new Array(n).fill(-1);
  let components = 0;
  for (let start = 0; start < n; start++) {
    if (component[start] !== -1) continue;
    const queue = [start];
    component[start] = components;
    let front = 0;
    while (front < queue.length) {
      const curr = queue[front++];
      for (let next = 0; next < n; next++) {
        if (graph.matrix[curr][next] === 1 && component[next] === -1) {
          component[next] = components;
          queue.push(next);
        }
      }
    }
    components++;
  }

  let wasDisconnected = false;
  let connectingEdge: { fromName: string; toName: string; weight: number } | null = null;

  if (components <= 1) {
    logs.push('The graph is already connected.');
  } else {
    wasDisconnected = true;
    let first = -1;
    let second = -1;
    const s2 = findVertex(graph, 'S2');
    const c3 = findVertex(graph, 'C3');
    if (s2 !== -1 && c3 !== -1 && graph.matrix[s2][c3] === 0 && component[s2] !== component[c3]) {
      first = s2;
      second = c3;
    }
    for (let i = 0; i < n && first === -1; i++) {
      for (let j = i + 1; j < n; j++) {
        if (component[i] !== component[j]) {
          first = i;
          second = j;
          break;
        }
      }
    }
    if (first !== -1 && second !== -1) {
      addEdge(graph, first, second, 6);
      connectingEdge = {
        fromName: graph.names[first],
        toName: graph.names[second],
        weight: 6,
      };
      logs.push('The graph was disconnected.');
      logs.push(`Added connecting edge ${graph.names[first]}-${graph.names[second]} with weight 6.`);
    }
  }

  assignRequiredWeights(graph);

  // Gather and sort edges by weight (selection sort order preserved for ties)
  const rawEdges: { first: number; second: number; weight: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (graph.matrix[i][j] === 1 && graph.weight[i][j] > 0) {
        rawEdges.push({ first: i, second: j, weight: graph.weight[i][j] });
      }
    }
  }
  for (let i = 0; i < rawEdges.length - 1; i++) {
    let smallest = i;
    for (let j = i + 1; j < rawEdges.length; j++) {
      if (rawEdges[j].weight < rawEdges[smallest].weight) smallest = j;
    }
    const tmp = rawEdges[i];
    rawEdges[i] = rawEdges[smallest];
    rawEdges[smallest] = tmp;
  }

  const parent = Array.from({ length: n }, (_, i) => i);
  const decisions: KruskalDecision[] = [];
  const mstEdges: KruskalDecision[] = [];
  let totalWeight = 0;

  for (const edge of rawEdges) {
    const accepted = joinSets(parent, edge.first, edge.second);
    const decision: KruskalDecision = {
      fromIndex: edge.first,
      toIndex: edge.second,
      fromName: graph.names[edge.first],
      toName: graph.names[edge.second],
      weight: edge.weight,
      accepted,
      reason: accepted ? 'Accepted' : 'Rejected (forms a cycle)',
    };
    decisions.push(decision);
    if (accepted) {
      totalWeight += edge.weight;
      mstEdges.push(decision);
      logs.push(`${decision.fromName}-${decision.toName} (weight ${decision.weight}) — accepted`);
    } else {
      logs.push(`${decision.fromName}-${decision.toName} (weight ${decision.weight}) — rejected because it makes a cycle`);
    }
  }

  logs.push(`Total MST weight = ${totalWeight} across ${mstEdges.length} edges.`);

  return {
    preparedGraph1,
    wasDisconnected,
    connectingEdge,
    decisions,
    mstEdges,
    totalWeight,
    mstEdgeCount: mstEdges.length,
    updatedGraph: graph,
    logs,
  };
}
