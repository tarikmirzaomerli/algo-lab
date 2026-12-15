import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from '../../App';

describe('Graph Algorithms UI Integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('switches to Graph Algorithms tab and renders BFS, DFS, and Dijkstra interactively', () => {
    render(<App />);

    // Open Graph category tab
    const graphCategoryBtn = screen.getByRole('button', { name: /Graf Algoritmaları/i });
    fireEvent.click(graphCategoryBtn);

    // Visualizer renders with BFS active by default
    expect(screen.getByTestId('graph-snapshot-visualizer')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'BFS' }).getAttribute('aria-selected')).toBe('true');

    // Switch to Dijkstra
    const dijkstraTab = screen.getByRole('tab', { name: 'Dijkstra' });
    fireEvent.click(dijkstraTab);
    expect(dijkstraTab.getAttribute('aria-selected')).toBe('true');

    // Switch preset to Shortcut Trap ("Kısa Yol Tuzağı")
    const diamondBtn = screen.getByRole('button', { name: /Kısa Yol Tuzağı/i });
    fireEvent.click(diamondBtn);

    // All 6 diamond nodes (A-F) render on SVG
    expect(screen.getByTestId('graph-node-A')).toBeTruthy();
    expect(screen.getByTestId('graph-node-F')).toBeTruthy();

    // Switch to DFS
    const dfsTab = screen.getByRole('tab', { name: 'DFS' });
    fireEvent.click(dfsTab);
    expect(dfsTab.getAttribute('aria-selected')).toBe('true');
  });
});
