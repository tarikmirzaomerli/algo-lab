import { describe, it, expect } from 'vitest';
import { generateGraphBFSSnapshots } from '../../algorithms/graph/bfs';
import { generateGraphDFSSnapshots } from '../../algorithms/graph/dfs';
import { generateDijkstraSnapshots } from '../../algorithms/graph/dijkstra';
import { GRAPH_PRESETS } from '../../algorithms/graph/graphPresets';

describe('Graph Snapshot Engines (BFS, DFS, Dijkstra)', () => {
  it('BFS finds minimum-hop path on classic graph (A -> G in 3 hops)', () => {
    const snaps = generateGraphBFSSnapshots('classic', 'A', 'G');
    expect(snaps.length).toBeGreaterThan(5);

    const last = snaps[snaps.length - 1];
    expect(last.operationType).toBe('found');
    expect(last.structureState.shortestPathNodes[0]).toBe('A');
    expect(last.structureState.shortestPathNodes.at(-1)).toBe('G');
    // Shortest hop count A -> B -> E -> G or A -> D -> E -> G is 3 edges (4 nodes)
    expect(last.structureState.shortestPathEdges.length).toBe(3);
    expect(last.structureState.frontierKind).toBe('queue');
    expect(last.structureState.isWeighted).toBe(false);
  });

  it('DFS explores deeply with a LIFO stack and reaches target', () => {
    const snaps = generateGraphDFSSnapshots('classic', 'A', 'G');
    expect(snaps.length).toBeGreaterThan(5);

    const last = snaps[snaps.length - 1];
    expect(last.operationType).toBe('found');
    expect(last.structureState.frontierKind).toBe('stack');
    expect(last.structureState.shortestPathNodes[0]).toBe('A');
    expect(last.structureState.shortestPathNodes.at(-1)).toBe('G');
    expect(last.structureState.visitedOrder).toContain('A');
    expect(last.structureState.visitedOrder).toContain('G');
  });

  it('Dijkstra avoids the high-weight trap on diamond preset (A->C->D->E->F = cost 8 vs A->B->F = 15)', () => {
    const snaps = generateDijkstraSnapshots('diamond', 'A', 'F');
    const last = snaps[snaps.length - 1];

    expect(last.operationType).toBe('found');
    expect(last.structureState.isWeighted).toBe(true);
    expect(last.structureState.frontierKind).toBe('pq');
    expect(last.structureState.shortestPathNodes).toEqual(['A', 'C', 'D', 'E', 'F']);
    expect(last.structureState.totalPathCost).toBe(8);
    expect(last.structureState.distances?.F).toBe(8);
  });

  it('Dijkstra finds exact optimal weighted path on classic preset (A->B->D->E->G = cost 10)', () => {
    const snaps = generateDijkstraSnapshots('classic', 'A', 'G');
    const last = snaps[snaps.length - 1];

    expect(last.operationType).toBe('found');
    expect(last.structureState.totalPathCost).toBe(10);
    expect(last.structureState.shortestPathNodes[0]).toBe('A');
    expect(last.structureState.shortestPathNodes.at(-1)).toBe('G');
    expect(last.structureState.distances?.G).toBe(10);
  });

  it('Dijkstra finds optimal path on network preset (A->C->E->G->H = cost 11)', () => {
    const snaps = generateDijkstraSnapshots('network', 'A', 'H');
    const last = snaps[snaps.length - 1];

    expect(last.operationType).toBe('found');
    expect(last.structureState.totalPathCost).toBe(11);
    expect(last.structureState.shortestPathNodes).toEqual(['A', 'C', 'E', 'G', 'H']);
  });

  it('handles start === target gracefully across all three graph algorithms', () => {
    const bfs = generateGraphBFSSnapshots('classic', 'D', 'D');
    const dfs = generateGraphDFSSnapshots('classic', 'D', 'D');
    const dij = generateDijkstraSnapshots('classic', 'D', 'D');

    expect(bfs.at(-1)?.operationType).toBe('found');
    expect(dfs.at(-1)?.operationType).toBe('found');
    expect(dij.at(-1)?.operationType).toBe('found');
    expect(dij.at(-1)?.structureState.totalPathCost).toBe(0);
    expect(GRAPH_PRESETS.classic.nodes.length).toBe(7);
  });
});
