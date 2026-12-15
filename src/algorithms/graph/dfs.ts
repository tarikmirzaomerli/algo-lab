import type { StepSnapshot, VisualizerItemMetadata } from '../../engine/types';
import {
  GRAPH_PRESETS,
  buildAdjacencyMap,
  reconstructPath,
  type GraphPresetId,
  type GraphSnapshotState,
} from './graphPresets';

export const GRAPH_DFS_METADATA: VisualizerItemMetadata = {
  id: 'graph-dfs',
  name: 'Depth-First Search (DFS)',
  shortName: 'DFS',
  category: 'graph',
  kind: 'algorithm',
  description:
    'Yığın (LIFO) kullanarak grafın bir dalında mümkün olduğunca derine iner, çıkmaza ulaşınca geri izleme (backtrack) yapar.',
  complexity: {
    time: {
      best: 'O(V + E)',
      average: 'O(V + E)',
      worst: 'O(V + E)',
    },
    space: 'O(V)',
  },
  pseudocode: [
    { line: 1, code: 'function DFS(graph, start, target):' },
    { line: 2, code: '  stack ← [start]; visited ← {}' },
    { line: 3, code: '  while stack is not empty:' },
    { line: 4, code: '    u ← stack.pop()' },
    { line: 5, code: '    if u in visited: continue' },
    { line: 6, code: '    visited.add(u)' },
    { line: 7, code: '    if u == target: return path(u)' },
    { line: 8, code: '    for each neighbor v of u: stack.push(v)' },
  ],
};

export function generateGraphDFSSnapshots(
  presetId: GraphPresetId = 'classic',
  startNodeId?: string,
  targetNodeId?: string
): StepSnapshot<GraphSnapshotState>[] {
  const preset = GRAPH_PRESETS[presetId] || GRAPH_PRESETS.classic;
  const start =
    startNodeId && preset.nodes.some((n) => n.id === startNodeId)
      ? startNodeId
      : preset.defaultStart;
  const target =
    targetNodeId && preset.nodes.some((n) => n.id === targetNodeId)
      ? targetNodeId
      : preset.defaultTarget;

  const adj = buildAdjacencyMap(preset.nodes, preset.edges);
  const snapshots: StepSnapshot<GraphSnapshotState>[] = [];

  const stack: string[] = [start];
  const visited = new Set<string>();
  const visitedOrder: string[] = [];
  const previous: Record<string, string | null> = {};
  for (const n of preset.nodes) previous[n.id] = null;

  let comparisons = 0;
  let operations = 0;

  const pushSnap = (
    currentNodeId: string | null,
    activeEdgeId: string | null,
    op: StepSnapshot['operationType'],
    codeLine: number,
    statusNote: string,
    pathNodes: string[] = [],
    pathEdges: string[] = []
  ) => {
    snapshots.push({
      structureState: {
        presetId: preset.id,
        nodes: preset.nodes,
        edges: preset.edges,
        startNodeId: start,
        targetNodeId: target,
        currentNodeId,
        visitedOrder: [...visitedOrder],
        frontier: [...stack],
        frontierKind: 'stack',
        activeEdgeId,
        relaxedEdgeId: null,
        previous: { ...previous },
        shortestPathNodes: [...pathNodes],
        shortestPathEdges: [...pathEdges],
        totalPathCost: pathEdges.length > 0 ? pathEdges.length : null,
        isWeighted: false,
      },
      activeIndicesOrNodes: currentNodeId ? [currentNodeId] : [],
      secondaryIndicesOrNodes: [...stack],
      pointers: {
        start,
        target,
        current: currentNodeId ?? '-',
        stack: stack.length > 0 ? `[${stack.join(', ')}]` : '[]',
      },
      operationType: op,
      codeLine,
      statusNote,
      metrics: {
        comparisons,
        operations,
        timeComplexity: 'O(V + E)',
        spaceComplexity: 'O(V)',
      },
    });
  };

  operations++;
  pushSnap(
    start,
    null,
    'push',
    2,
    `DFS başlatıldı: ${start} düğümü yığına (Stack) itildi.`
  );

  let foundTarget = false;

  while (stack.length > 0) {
    const u = stack.pop()!;
    operations++;

    comparisons++;
    if (visited.has(u)) {
      pushSnap(
        u,
        null,
        'compare',
        5,
        `${u} düğümü yığından çekildi fakat zaten ziyaret edilmiş, atlanıyor.`
      );
      continue;
    }

    visited.add(u);
    visitedOrder.push(u);

    pushSnap(
      u,
      null,
      'visit',
      6,
      `${u} düğümü yığından çekildi (pop) ve derinlemesine ziyaret edildi.`
    );

    comparisons++;
    if (u === target) {
      const { pathNodes, pathEdges } = reconstructPath(previous, preset.edges, start, target);
      foundTarget = true;
      pushSnap(
        u,
        null,
        'found',
        7,
        `Hedef ${target} bulundu! Keşfedilen DFS yolu (${pathEdges.length} adım): ${pathNodes.join(' → ')}.`,
        pathNodes,
        pathEdges
      );
      break;
    }

    // Reverse neighbor order so alphabetical first neighbor pops first (LIFO)
    const neighbors = [...(adj[u] || [])].reverse();
    for (const neighbor of neighbors) {
      comparisons++;
      if (!visited.has(neighbor.nodeId)) {
        if (previous[neighbor.nodeId] === null && neighbor.nodeId !== start) {
          previous[neighbor.nodeId] = u;
        }
        stack.push(neighbor.nodeId);
        operations++;
        pushSnap(
          u,
          neighbor.edgeId,
          'push',
          8,
          `${u} → ${neighbor.nodeId} kenarı üzerinden ${neighbor.nodeId} yığına (Stack) eklendi.`
        );
      }
    }
  }

  if (!foundTarget) {
    pushSnap(
      null,
      null,
      'settled',
      3,
      `DFS tamamlandı. Ziyaret sırası: ${visitedOrder.join(' → ')}.`
    );
  }

  return snapshots;
}
