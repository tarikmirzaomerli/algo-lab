import type { StepSnapshot, VisualizerItemMetadata } from '../../engine/types';
import {
  GRAPH_PRESETS,
  buildAdjacencyMap,
  reconstructPath,
  type GraphPresetId,
  type GraphSnapshotState,
} from './graphPresets';

export const GRAPH_DIJKSTRA_METADATA: VisualizerItemMetadata = {
  id: 'graph-dijkstra',
  name: "Dijkstra's Shortest Path (En Kısa Yol)",
  shortName: 'Dijkstra',
  category: 'graph',
  kind: 'algorithm',
  description:
    'Pozitif ağırlıklı graflarda kenar gevşetme (edge relaxation) ve öncelik kuyruğu kullanarak başlangıçtan hedefe minimum maliyetli en kısa yolu bulur.',
  complexity: {
    time: {
      best: 'O((V + E) log V)',
      average: 'O((V + E) log V)',
      worst: 'O((V + E) log V)',
    },
    space: 'O(V)',
  },
  pseudocode: [
    { line: 1, code: 'function Dijkstra(graph, start, target):' },
    { line: 2, code: '  dist[v] ← ∞ for all v; dist[start] ← 0' },
    { line: 3, code: '  PQ ← {(0, start)}' },
    { line: 4, code: '  while PQ is not empty:' },
    { line: 5, code: '    u ← PQ.extractMin(); settled.add(u)' },
    { line: 6, code: '    if u == target: break' },
    { line: 7, code: '    for each (v, w) in adj[u]:' },
    { line: 8, code: '      if dist[u] + w < dist[v]:' },
    { line: 9, code: '        dist[v] ← dist[u] + w; prev[v] ← u; PQ.push(v)' },
  ],
};

export function generateDijkstraSnapshots(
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

  const distances: Record<string, number | null> = {};
  const previous: Record<string, string | null> = {};
  for (const n of preset.nodes) {
    distances[n.id] = n.id === start ? 0 : null;
    previous[n.id] = null;
  }

  const settled = new Set<string>();
  const visitedOrder: string[] = [];
  const unvisited = new Set<string>([start]);

  let comparisons = 0;
  let operations = 0;

  const getSortedFrontier = (): string[] =>
    Array.from(unvisited)
      .filter((id) => !settled.has(id) && distances[id] !== null)
      .sort((a, b) => {
        const da = distances[a] ?? Number.POSITIVE_INFINITY;
        const db = distances[b] ?? Number.POSITIVE_INFINITY;
        return da !== db ? da - db : a.localeCompare(b);
      });

  const pushSnap = (
    currentNodeId: string | null,
    activeEdgeId: string | null,
    relaxedEdgeId: string | null,
    op: StepSnapshot['operationType'],
    codeLine: number,
    statusNote: string,
    pathNodes: string[] = [],
    pathEdges: string[] = [],
    totalPathCost: number | null = null
  ) => {
    const pq = getSortedFrontier();
    const pqFormatted =
      pq.length > 0 ? pq.map((id) => `${id}:${distances[id]}`).join(', ') : '∅';

    snapshots.push({
      structureState: {
        presetId: preset.id,
        nodes: preset.nodes,
        edges: preset.edges,
        startNodeId: start,
        targetNodeId: target,
        currentNodeId,
        visitedOrder: [...visitedOrder],
        frontier: pq,
        frontierKind: 'pq',
        activeEdgeId,
        relaxedEdgeId,
        distances: { ...distances },
        previous: { ...previous },
        shortestPathNodes: [...pathNodes],
        shortestPathEdges: [...pathEdges],
        totalPathCost,
        isWeighted: true,
      },
      activeIndicesOrNodes: currentNodeId ? [currentNodeId] : [],
      secondaryIndicesOrNodes: pq,
      pointers: {
        start,
        target,
        current: currentNodeId ?? '-',
        PQ: `[${pqFormatted}]`,
        ...(totalPathCost !== null ? { minCost: totalPathCost } : {}),
      },
      operationType: op,
      codeLine,
      statusNote,
      metrics: {
        comparisons,
        operations,
        timeComplexity: 'O((V + E) log V)',
        spaceComplexity: 'O(V)',
      },
    });
  };

  operations++;
  pushSnap(
    start,
    null,
    null,
    'idle',
    2,
    `Dijkstra başlatıldı: dist[${start}] = 0, diğer tüm düğümler ∞ olarak ayarlandı.`
  );

  let foundTarget = false;

  while (true) {
    const frontier = getSortedFrontier();
    if (frontier.length === 0) break;

    const u = frontier[0];
    unvisited.delete(u);
    settled.add(u);
    visitedOrder.push(u);
    operations++;

    const distU = distances[u] ?? 0;

    pushSnap(
      u,
      null,
      null,
      'settled',
      5,
      `Öncelik kuyruğundan en küçük mesafeli düğüm seçildi: ${u} (dist = ${distU}). Mesafesi kesinleşti.`
    );

    comparisons++;
    if (u === target) {
      const { pathNodes, pathEdges, totalCost } = reconstructPath(
        previous,
        preset.edges,
        start,
        target
      );
      foundTarget = true;
      pushSnap(
        u,
        null,
        null,
        'found',
        6,
        `Hedef ${target} için en kısa yol bulundu! Yol: ${pathNodes.join(' → ')} | Toplam Maliyet: ${totalCost}.`,
        pathNodes,
        pathEdges,
        totalCost
      );
      break;
    }

    const neighbors = adj[u] || [];
    for (const neighbor of neighbors) {
      if (settled.has(neighbor.nodeId)) continue;

      const currentDistV = distances[neighbor.nodeId];
      const candidateDist = distU + neighbor.weight;
      comparisons++;

      if (currentDistV === null || candidateDist < currentDistV) {
        const oldLabel = currentDistV === null ? '∞' : String(currentDistV);
        distances[neighbor.nodeId] = candidateDist;
        previous[neighbor.nodeId] = u;
        unvisited.add(neighbor.nodeId);
        operations++;

        pushSnap(
          u,
          neighbor.edgeId,
          neighbor.edgeId,
          'overwrite',
          9,
          `Kenar gevşetme (${u} → ${neighbor.nodeId}, w=${neighbor.weight}): ${distU} + ${neighbor.weight} = ${candidateDist} < ${oldLabel} → dist[${neighbor.nodeId}] güncellendi!`
        );
      } else {
        pushSnap(
          u,
          neighbor.edgeId,
          null,
          'compare',
          8,
          `${u} → ${neighbor.nodeId} (w=${neighbor.weight}) kontrol edildi: ${candidateDist} ≥ ${currentDistV}, güncelleme gerekmedi.`
        );
      }
    }
  }

  if (!foundTarget) {
    pushSnap(
      null,
      null,
      null,
      'not-found',
      4,
      `${start} düğümünden ${target} düğümüne ulaşılabilir bir yol bulunamadı.`
    );
  }

  return snapshots;
}
