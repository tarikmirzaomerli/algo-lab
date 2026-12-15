import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { App } from '../../App';

describe('Heap Sort & Custom Array Input Integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('selects Heap Sort tab and applies a validated custom array in sorting toolbar', () => {
    render(<App />);

    // Sorting category is active by default — click Heap Sort tab
    const heapTab = screen.getByRole('tab', { name: 'Heap Sort' });
    fireEvent.click(heapTab);
    expect(heapTab.getAttribute('aria-selected')).toBe('true');

    // Enter invalid input first -> expect validation alert
    const input = screen.getByPlaceholderText(/Özel dizi/i);
    const applyBtn = screen.getByRole('button', { name: /Uygula/i });

    fireEvent.change(input, { target: { value: '12, abc' } });
    fireEvent.click(applyBtn);
    expect(screen.getByRole('alert')).toBeTruthy();

    // Enter valid custom array -> updates element count to 5
    fireEvent.change(input, { target: { value: '42, 7, 19, 3, 88' } });
    fireEvent.click(applyBtn);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getAllByText(/Eleman: 5/).length).toBeGreaterThan(0);
  });
});
