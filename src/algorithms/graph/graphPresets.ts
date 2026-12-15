export interface VisualGraphNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface VisualGraphEdge {
  id: string;
  source: string;
  target: string;
  weight: number;
}

export interface GraphPresetDefinition {
  id: GraphPresetId;
  nodes: VisualGraphNode[];
  edges: VisualGraphEdge[];
  defaultStart: string;
  defaultTarget: string;
}

export type GraphPresetId = 'classic' | 'diamond' | 'network';

export interface GraphSnapshotState {
  presetId: GraphPresetId;
  nodes: VisualGraphNode[];
  edges: VisualGraphEdge[];
  startNodeId: string;
  targetNodeId: string;
  currentNodeId: string | null;
  visitedOrder: string[];
  frontier: string[];
  frontierKind: 'queue' | 'stack' | 'pq';
  activeEdgeId: string | null;
  relaxedEdgeId: string | null;
  distances?: Record<string, number | null>;
  previous?: Record<string, string | null>;
  shortestPathNodes: string[];
  shortestPathEdges: string[];
  totalPathCost?: number | null;
  isWeighted: boolean;
}

export const GRAPH_PRESETS: Record<GraphPresetId, GraphPresetDefinition> = {
  classic: {
    id: 'classic',
    defaultStart: 'A',
    defaultTarget: 'G',
    nodes: [
      { id: 'A', label: 'A', x: 75, y: 165 },
      { id: 'B', label: 'B', x: 195, y: 72 },
      { id: 'C', label: 'C', x: 195, y: 258 },
      { id: 'D', label: 'D', x: 335, y: 165 },
      { id: 'E', label: 'E', x: 455, y: 72 },
      { id: 'F', label: 'F', x: 455, y: 258 },
      { id: 'G', label: 'G', x: 570, y: 165 },
    ],
    edges: [
      { id: 'A-B', source: 'A', target: 'B', weight: 2 },
      { id: 'A-C', source: 'A', target: 'C', weight: 6 },
      { id: 'A-D', source: 'A', target: 'D', weight: 8 },
      { id: 'B-D', source: 'B', target: 'D', weight: 3 },
      { id: 'B-E', source: 'B', target: 'E', weight: 7 },
      { id: 'C-D', source: 'C', target: 'D', weight: 2 },
      { id: 'C-F', source: 'C', target: 'F', weight: 5 },
      { id: 'D-E', source: 'D', target: 'E', weight: 2 },
      { id: 'D-F', source: 'D', target: 'F', weight: 4 },
      { id: 'E-G', source: 'E', target: 'G', weight: 3 },
      { id: 'F-G', source: 'F', target: 'G', weight: 2 },
    ],
  },
  diamond: {
    id: 'diamond',
    defaultStart: 'A',
    defaultTarget: 'F',
    nodes: [
      { id: 'A', label: 'A', x: 75, y: 165 },
      { id: 'B', label: 'B', x: 245, y: 65 },
      { id: 'C', label: 'C', x: 205, y: 258 },
      { id: 'D', label: 'D', x: 350, y: 258 },
      { id: 'E', label: 'E', x: 470, y: 165 },
      { id: 'F', label: 'F', x: 575, y: 165 },
    ],
    edges: [
      { id: 'A-B', source: 'A', target: 'B', weight: 1 },
      { id: 'B-F', source: 'B', target: 'F', weight: 14 },
      { id: 'A-C', source: 'A', target: 'C', weight: 3 },
      { id: 'C-D', source: 'C', target: 'D', weight: 2 },
      { id: 'D-E', source: 'D', target: 'E', weight: 2 },
      { id: 'E-F', source: 'E', target: 'F', weight: 1 },
      { id: 'B-E', source: 'B', target: 'E', weight: 9 },
      { id: 'C-B', source: 'C', target: 'B', weight: 4 },
    ],
  },
  network: {
    id: 'network',
    defaultStart: 'A',
    defaultTarget: 'H',
    nodes: [
      { id: 'A', label: 'A', x: 70, y: 165 },
      { id: 'B', label: 'B', x: 180, y: 65 },
      { id: 'C', label: 'C', x: 180, y: 265 },
      { id: 'D', label: 'D', x: 320, y: 120 },
      { id: 'E', label: 'E', x: 320, y: 225 },
      { id: 'F', label: 'F', x: 460, y: 65 },
      { id: 'G', label: 'G', x: 460, y: 265 },
      { id: 'H', label: 'H', x: 575, y: 165 },
    ],
    edges: [
      { id: 'A-B', source: 'A', target: 'B', weight: 4 },
      { id: 'A-C', source: 'A', target: 'C', weight: 2 },
      { id: 'B-D', source: 'B', target: 'D', weight: 3 },
      { id: 'B-F', source: 'B', target: 'F', weight: 6 },
      { id: 'C-E', source: 'C', target: 'E', weight: 3 },
      { id: 'C-G', source: 'C', target: 'G', weight: 8 },
      { id: 'D-E', source: 'D', target: 'E', weight: 1 },
      { id: 'D-F', source: 'D', target: 'F', weight: 2 },
      { id: 'E-G', source: 'E', target: 'G', weight: 4 },
      { id: 'F-H', source: 'F', target: 'H', weight: 5 },
      { id: 'G-H', source: 'G', target: 'H', weight: 2 },
    ],
  },
};

export interface AdjacencyNeighbor {
  nodeId: string;
  edgeId: string;
  weight: number;
}

export function buildAdjacencyMap(
  nodes: VisualGraphNode[],
  edges: VisualGraphEdge[]
): Record<string, AdjacencyNeighbor[]> {
  const adj: Record<string, AdjacencyNeighbor[]> = {};
  for (const n of nodes) {
    adj[n.id] = [];
  }
  for (const e of edges) {
    if (adj[e.source]) {
      adj[e.source].push({ nodeId: e.target, edgeId: e.id, weight: e.weight });
    }
    if (adj[e.target]) {
      adj[e.target].push({ nodeId: e.source, edgeId: e.id, weight: e.weight });
    }
  }
  for (const id of Object.keys(adj)) {
    adj[id].sort((a, b) => a.nodeId.localeCompare(b.nodeId));
  }
  return adj;
}

export function reconstructPath(
  previous: Record<string, string | null>,
  edges: VisualGraphEdge[],
  startNodeId: string,
  targetNodeId: string
): { pathNodes: string[]; pathEdges: string[]; totalCost: number | null } {
  const pathNodes: string[] = [];
  let cursor: string | null = targetNodeId;
  const guard = new Set<string>();

  while (cursor !== null && !guard.has(cursor)) {
    guard.add(cursor);
    pathNodes.unshift(cursor);
    if (cursor === startNodeId) break;
    cursor = previous[cursor] ?? null;
  }

  if (pathNodes[0] !== startNodeId) {
    return { pathNodes: [], pathEdges: [], totalCost: null };
  }

  const pathEdges: string[] = [];
  let totalCost = 0;

  for (let i = 0; i < pathNodes.length - 1; i++) {
    const u = pathNodes[i];
    const v = pathNodes[i + 1];
    const edge = edges.find(
      (e) => (e.source === u && e.target === v) || (e.source === v && e.target === u)
    );
    if (edge) {
      pathEdges.push(edge.id);
      totalCost += edge.weight;
    }
  }

  return { pathNodes, pathEdges, totalCost };
}
