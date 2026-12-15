import type { StepSnapshot, VisualizerItemMetadata } from '../../engine/types';
import {
  GRAPH_PRESETS,
  buildAdjacencyMap,
  reconstructPath,
  type GraphPresetId,
  type GraphSnapshotState,
} from './graphPresets';

export const GRAPH_BFS_METADATA: VisualizerItemMetadata = {
  id: 'graph-bfs',
  name: 'Breadth-First Search (BFS)',
  shortName: 'BFS',
  category: 'graph',
  kind: 'algorithm',
  description:
    'Kuyruk (FIFO) kullanarak grafı başlangıç düğümünden katman katman tarar ve ağırlıksız graflarda en az kenarlı yolu bulur.',
  complexity: {
    time: {
      best: 'O(V + E)',
      average: 'O(V + E)',
      worst: 'O(V + E)',
    },
    space: 'O(V)',
  },
  pseudocode: [
    { line: 1, code: 'function BFS(graph, start, target):' },
    { line: 2, code: '  queue ← [start]; visited ← {start}' },
    { line: 3, code: '  while queue is not empty:' },
    { line: 4, code: '    u ← queue.dequeue()' },
    { line: 5, code: '    if u == target: return path(u)' },
    { line: 6, code: '    for each neighbor v of u:' },
    { line: 7, code: '      if v not in visited:' },
    { line: 8, code: '        visited.add(v); parent[v] ← u; queue.enqueue(v)' },
  ],
};

export function generateGraphBFSSnapshots(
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

  const queue: string[] = [start];
  const discovered = new Set<string>([start]);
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
        frontier: [...queue],
        frontierKind: 'queue',
        activeEdgeId,
        relaxedEdgeId: null,
        previous: { ...previous },
        shortestPathNodes: [...pathNodes],
        shortestPathEdges: [...pathEdges],
        totalPathCost: pathEdges.length > 0 ? pathEdges.length : null,
        isWeighted: false,
      },
      activeIndicesOrNodes: currentNodeId ? [currentNodeId] : [],
      secondaryIndicesOrNodes: [...queue],
      pointers: {
        start,
        target,
        current: currentNodeId ?? '-',
        queue: queue.length > 0 ? `[${queue.join(', ')}]` : '[]',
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
    'enqueue',
    2,
    `BFS başlatıldı: ${start} düğümü kuyruğa (Queue) eklendi ve keşfedildi işaretlendi.`
  );

  let foundTarget = false;

  while (queue.length > 0) {
    const u = queue.shift()!;
    visitedOrder.push(u);
    operations++;

    pushSnap(
      u,
      null,
      'dequeue',
      4,
      `${u} düğümü kuyruğun başından çıkarıldı (dequeue) ve ziyaret edildi.`
    );

    comparisons++;
    if (u === target) {
      const { pathNodes, pathEdges } = reconstructPath(previous, preset.edges, start, target);
      foundTarget = true;
      pushSnap(
        u,
        null,
        'found',
        5,
        `Hedef ${target} bulundu! En az kenarlı yol (${pathEdges.length} adım): ${pathNodes.join(' → ')}.`,
        pathNodes,
        pathEdges
      );
      break;
    }

    const neighbors = adj[u] || [];
    for (const neighbor of neighbors) {
      comparisons++;
      if (!discovered.has(neighbor.nodeId)) {
        discovered.add(neighbor.nodeId);
        previous[neighbor.nodeId] = u;
        queue.push(neighbor.nodeId);
        operations++;
        pushSnap(
          u,
          neighbor.edgeId,
          'enqueue',
          8,
          `${u} → ${neighbor.nodeId} kenarı tarandı: ${neighbor.nodeId} kuyruğa eklendi.`
        );
      } else {
        pushSnap(
          u,
          neighbor.edgeId,
          'compare',
          7,
          `${u} → ${neighbor.nodeId} kontrol edildi: ${neighbor.nodeId} zaten keşfedilmiş, atlanıyor.`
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
      `BFS tamamlandı. Ziyaret sırası: ${visitedOrder.join(' → ')}.`
    );
  }

  return snapshots;
}
