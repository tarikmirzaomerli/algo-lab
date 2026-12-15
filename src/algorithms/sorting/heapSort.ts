import type { StepSnapshot, VisualizerItemMetadata } from '../../engine/types';
import type { ArrayAlgorithmState } from './bubbleSort';

export const HEAP_SORT_METADATA: VisualizerItemMetadata = {
  id: 'heap-sort',
  name: 'Heap Sort (Yığın Sıralaması)',
  shortName: 'Heap Sort',
  category: 'sorting',
  kind: 'algorithm',
  description:
    'Diziyi önce Max-Heap ikili yığınına dönüştürür, ardından en büyük kökü sona alıp kalan yığını yeniden dengeleyerek O(n log n) yerinde sıralama yapar.',
  complexity: {
    time: {
      best: 'O(n log n)',
      average: 'O(n log n)',
      worst: 'O(n log n)',
    },
    space: 'O(1)',
  },
  pseudocode: [
    { line: 1, code: 'function heapSort(arr):' },
    { line: 2, code: '  for i = floor(n/2) - 1 down to 0: heapify(arr, n, i)' },
    { line: 3, code: '  for end = n - 1 down to 1:' },
    { line: 4, code: '    swap(arr[0], arr[end]); markSorted(end)' },
    { line: 5, code: '    heapify(arr, end, 0)' },
    { line: 6, code: '  // heapify: compare root with left(2i+1) & right(2i+2)' },
    { line: 7, code: '  // if largest != root: swap(arr[root], arr[largest]); recurse' },
  ],
  properties: {
    stable: false,
    inPlace: true,
  },
};

export function generateHeapSortSnapshots(
  initialArray: number[]
): StepSnapshot<ArrayAlgorithmState>[] {
  const snapshots: StepSnapshot<ArrayAlgorithmState>[] = [];
  const arr = [...initialArray];
  const n = arr.length;
  let comparisons = 0;
  let swaps = 0;
  const sortedIndices: number[] = [];

  if (n === 0) return snapshots;

  const pushSnap = (
    active: number[],
    secondary: number[],
    pointers: Record<string, string | number>,
    op: StepSnapshot['operationType'],
    codeLine: number,
    statusNote: string
  ) => {
    snapshots.push({
      structureState: {
        array: [...arr],
        sortedIndices: [...sortedIndices],
      },
      activeIndicesOrNodes: active,
      secondaryIndicesOrNodes: secondary,
      pointers,
      operationType: op,
      codeLine,
      statusNote,
      metrics: {
        comparisons,
        operations: comparisons + swaps,
        swaps,
        timeComplexity: 'O(n log n)',
        spaceComplexity: 'O(1)',
      },
    });
  };

  pushSnap(
    [],
    [],
    { heapSize: n },
    'idle',
    1,
    `Heap Sort başlatıldı (${n} eleman). Önce Max-Heap inşa edilecek.`
  );

  function heapify(heapSize: number, root: number, phase: 'build' | 'extract') {
    let largest = root;
    const left = 2 * root + 1;
    const right = 2 * root + 2;

    if (left < heapSize) {
      comparisons++;
      const leftGreater = arr[left] > arr[largest];
      pushSnap(
        [root, left],
        right < heapSize ? [right] : [],
        { heapSize, root, left, largest },
        'compare',
        6,
        `[${phase === 'build' ? 'Heap Kurulumu' : 'Sift-Down'}] Sol çocuk arr[${left}] (${arr[left]}) ile arr[${largest}] (${arr[largest]}) karşılaştırıldı.`
      );
      if (leftGreater) {
        largest = left;
      }
    }

    if (right < heapSize) {
      comparisons++;
      const rightGreater = arr[right] > arr[largest];
      pushSnap(
        [largest, right],
        [root],
        { heapSize, root, right, largest },
        'compare',
        6,
        `Sağ çocuk arr[${right}] (${arr[right]}) ile mevcut en büyük arr[${largest}] (${arr[largest]}) karşılaştırıldı.`
      );
      if (rightGreater) {
        largest = right;
      }
    }

    if (largest !== root) {
      swaps++;
      const tmp = arr[root];
      arr[root] = arr[largest];
      arr[largest] = tmp;

      pushSnap(
        [root, largest],
        [],
        { heapSize, root, largest },
        'swap',
        7,
        `Max-Heap özelliği için arr[${root}] (${arr[root]}) ile arr[${largest}] (${arr[largest]}) takas edildi.`
      );

      heapify(heapSize, largest, phase);
    }
  }

  // Phase 1: Build Max-Heap
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    pushSnap(
      [i],
      [],
      { heapSize: n, root: i },
      'traverse',
      2,
      `Alt ağaç kökü i=${i} (değer: ${arr[i]}) için heapify çalıştırılıyor.`
    );
    heapify(n, i, 'build');
  }

  // Phase 2: Extract Max elements one by one
  for (let end = n - 1; end > 0; end--) {
    swaps++;
    const tmp = arr[0];
    arr[0] = arr[end];
    arr[end] = tmp;
    sortedIndices.push(end);

    pushSnap(
      [0, end],
      [],
      { heapSize: end, root: 0, end },
      'swap',
      4,
      `En büyük kök (${arr[end]}) dizinin sonuna (indeks ${end}) alındı ve kesinleşti.`
    );

    heapify(end, 0, 'extract');
  }

  if (!sortedIndices.includes(0)) {
    sortedIndices.push(0);
  }

  pushSnap(
    [],
    [],
    { heapSize: 0 },
    'settled',
    1,
    `Heap Sort tamamlandı! Dizi ${comparisons} karşılaştırma ve ${swaps} takas ile sıralandı.`
  );

  return snapshots;
}
