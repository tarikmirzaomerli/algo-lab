import React from 'react';
import type { StepSnapshot } from '../../engine/types';
import type { GraphSnapshotState } from '../../algorithms/graph/graphPresets';
import type { Translations } from '../../i18n/translations';
import './GraphSnapshotVisualizer.css';

interface GraphSnapshotVisualizerProps {
  snapshot?: StepSnapshot<GraphSnapshotState>;
  fallbackState: GraphSnapshotState;
  t: Translations;
  onNodeClick?: (nodeId: string) => void;
}

export const GraphSnapshotVisualizer: React.FC<GraphSnapshotVisualizerProps> = ({
  snapshot,
  fallbackState,
  t,
  onNodeClick,
}) => {
  const state =
    snapshot?.structureState && Array.isArray(snapshot.structureState.nodes)
      ? snapshot.structureState
      : fallbackState;

  const {
    nodes,
    edges,
    startNodeId,
    targetNodeId,
    currentNodeId,
    visitedOrder,
    frontier,
    frontierKind,
    activeEdgeId,
    relaxedEdgeId,
    distances,
    shortestPathNodes,
    shortestPathEdges,
    totalPathCost,
    isWeighted,
  } = state;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const visitedSet = new Set(visitedOrder);
  const frontierSet = new Set(frontier);
  const pathNodeSet = new Set(shortestPathNodes);
  const pathEdgeSet = new Set(shortestPathEdges);

  const frontierTitle =
    frontierKind === 'queue'
      ? t.graph.queueLabel
      : frontierKind === 'stack'
      ? t.graph.stackLabel
      : t.graph.pqLabel;

  return (
    <div className="graph-snap-container" data-testid="graph-snapshot-visualizer">
      {/* Top Status Ribbon */}
      <div className="graph-status-ribbon">
        <div className="graph-badge-pill">
          <span className="graph-badge-dot" />
          <span>
            {t.graph.nodes}: {nodes.length} · {t.graph.edges}: {edges.length}
          </span>
        </div>

        <div className="graph-badge-pill secondary">
          <span>
            {t.graph.start}: <strong>{startNodeId}</strong> → {t.graph.target}:{' '}
            <strong>{targetNodeId}</strong>
          </span>
        </div>

        {shortestPathNodes.length > 0 && totalPathCost !== null && totalPathCost !== undefined && (
          <div className="graph-badge-pill success" data-testid="graph-path-cost-badge">
            <span>
              {isWeighted ? t.graph.totalCost : t.graph.hops}: <strong>{totalPathCost}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Interactive SVG Graph Canvas */}
      <div className="graph-canvas-stage">
        <svg
          className="graph-snap-svg"
          viewBox="0 0 640 330"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={t.categories.graph}
        >
          {/* Edges */}
          {edges.map((edge) => {
            const src = nodeMap.get(edge.source);
            const dst = nodeMap.get(edge.target);
            if (!src || !dst) return null;

            const isPath = pathEdgeSet.has(edge.id);
            const isRelaxed = relaxedEdgeId === edge.id;
            const isActive = activeEdgeId === edge.id;

            let edgeClass = 'graph-edge-line';
            if (isPath) edgeClass += ' edge-path';
            else if (isRelaxed) edgeClass += ' edge-relaxed';
            else if (isActive) edgeClass += ' edge-active';

            const midX = (src.x + dst.x) / 2;
            const midY = (src.y + dst.y) / 2;

            return (
              <g key={edge.id}>
                <line
                  x1={src.x}
                  y1={src.y}
                  x2={dst.x}
                  y2={dst.y}
                  className={edgeClass}
                />
                {isWeighted && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x={-13}
                      y={-10}
                      width={26}
                      height={20}
                      rx={6}
                      className={`graph-weight-pill ${
                        isPath
                          ? 'weight-path'
                          : isRelaxed
                          ? 'weight-relaxed'
                          : isActive
                          ? 'weight-active'
                          : ''
                      }`}
                    />
                    <text
                      className="graph-weight-text"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      {edge.weight}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const isCurrent = currentNodeId === node.id;
            const isPath = pathNodeSet.has(node.id);
            const isVisited = visitedSet.has(node.id);
            const isFrontier = frontierSet.has(node.id);
            const isStart = node.id === startNodeId;
            const isTarget = node.id === targetNodeId;

            let circleClass = 'graph-node-circle';
            if (isPath) circleClass += ' node-path';
            else if (isCurrent) circleClass += ' node-current';
            else if (isVisited) circleClass += ' node-visited';
            else if (isFrontier) circleClass += ' node-frontier';

            const distVal = distances ? distances[node.id] : undefined;
            const distText =
              distVal === null ? '∞' : distVal !== undefined ? String(distVal) : null;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="graph-node-group"
                onClick={() => onNodeClick?.(node.id)}
                data-testid={`graph-node-${node.id}`}
              >
                <circle r={22} className={circleClass} />
                <text
                  className="graph-node-label"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {node.label}
                </text>

                {/* Start / Target role badge above node */}
                {(isStart || isTarget) && (
                  <g transform="translate(0, -31)">
                    <rect
                      x={-18}
                      y={-8}
                      width={36}
                      height={16}
                      rx={5}
                      className={`graph-role-tag ${isStart ? 'role-start' : 'role-target'}`}
                    />
                    <text
                      className="graph-role-text"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      {isStart ? 'START' : 'GOAL'}
                    </text>
                  </g>
                )}

                {/* Dijkstra live distance badge below node */}
                {isWeighted && distText !== null && (
                  <g transform="translate(0, 32)">
                    <rect
                      x={-20}
                      y={-9}
                      width={40}
                      height={18}
                      rx={6}
                      className={`graph-dist-badge ${
                        distVal !== null ? 'dist-known' : 'dist-inf'
                      }`}
                    />
                    <text
                      className="graph-dist-text"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      d={distText}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Data Strips: Frontier + Visited / Shortest Path */}
      <div className="graph-bottom-strips">
        <div className="graph-strip-card">
          <span className="graph-strip-title">{frontierTitle}</span>
          <div className="graph-chip-row" data-testid="graph-frontier-strip">
            {frontier.length === 0 ? (
              <span className="graph-empty-chip">∅</span>
            ) : (
              frontier.map((id, idx) => (
                <span key={`${id}-${idx}`} className="graph-chip frontier">
                  {id}
                  {isWeighted && distances && distances[id] !== null && (
                    <small>:{distances[id]}</small>
                  )}
                </span>
              ))
            )}
          </div>
        </div>

        <div className="graph-strip-card">
          <span className="graph-strip-title">
            {shortestPathNodes.length > 0 ? t.graph.shortestPath : t.graph.visitedOrder}
          </span>
          <div className="graph-chip-row" data-testid="graph-visited-strip">
            {(shortestPathNodes.length > 0 ? shortestPathNodes : visitedOrder).length === 0 ? (
              <span className="graph-empty-chip">—</span>
            ) : (
              (shortestPathNodes.length > 0 ? shortestPathNodes : visitedOrder).map((id, idx) => (
                <span
                  key={`${id}-${idx}`}
                  className={`graph-chip ${shortestPathNodes.length > 0 ? 'path' : 'visited'}`}
                >
                  <small>#{idx + 1}</small>
                  {id}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
