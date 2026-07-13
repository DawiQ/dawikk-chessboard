import {
  transformBoardArray,
  getSquareNotation,
  squareToIndices,
  applyMoveToBoardArray,
  createAllSquaresSet,
  createEmptyBoardArray,
  fenToBoardArray,
} from '../src/boardUtils';

const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('transformBoardArray', () => {
  const sample = Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => `${r}${c}`)
  );

  test('white perspective returns an identical (deep) copy', () => {
    const out = transformBoardArray(sample, 'white');
    expect(out).toEqual(sample);
    expect(out).not.toBe(sample);
    expect(out[0]).not.toBe(sample[0]);
  });

  test('black perspective reverses rows and columns', () => {
    const out = transformBoardArray(sample, 'black');
    // top-left of black view is the bottom-right of the source
    expect(out[0][0]).toBe(sample[7][7]);
    expect(out[7][7]).toBe(sample[0][0]);
    expect(out[0][7]).toBe(sample[7][0]);
  });
});

describe('getSquareNotation', () => {
  test('white: top-left is a8, bottom-right is h1', () => {
    expect(getSquareNotation(0, 0, 'white')).toBe('a8');
    expect(getSquareNotation(7, 7, 'white')).toBe('h1');
    expect(getSquareNotation(4, 4, 'white')).toBe('e4');
  });

  test('black: top-left is h1, bottom-right is a8', () => {
    expect(getSquareNotation(0, 0, 'black')).toBe('h1');
    expect(getSquareNotation(7, 7, 'black')).toBe('a8');
  });
});

describe('squareToIndices', () => {
  test('maps algebraic squares to rank-8-first indices', () => {
    expect(squareToIndices('a8')).toEqual({ row: 0, col: 0 });
    expect(squareToIndices('h1')).toEqual({ row: 7, col: 7 });
    expect(squareToIndices('e4')).toEqual({ row: 4, col: 4 });
  });

  test('rejects malformed input', () => {
    expect(squareToIndices('z9')).toBeNull();
    expect(squareToIndices('e')).toBeNull();
    expect(squareToIndices(null)).toBeNull();
  });
});

describe('applyMoveToBoardArray', () => {
  test('moves the piece and clears the origin, immutably', () => {
    const board = createEmptyBoardArray();
    board[6][4] = { type: 'p', color: 'w' }; // e2
    const next = applyMoveToBoardArray(board, 'e2', 'e4');

    expect(next[4][4]).toEqual({ type: 'p', color: 'w' }); // e4
    expect(next[6][4]).toBeNull(); // e2 emptied
    // original untouched
    expect(board[6][4]).toEqual({ type: 'p', color: 'w' });
    expect(board[4][4]).toBeNull();
    expect(next).not.toBe(board);
  });

  test('captures whatever sits on the target square', () => {
    const board = createEmptyBoardArray();
    board[4][4] = { type: 'q', color: 'w' }; // e4
    board[4][5] = { type: 'p', color: 'b' }; // f4
    const next = applyMoveToBoardArray(board, 'e4', 'f4');
    expect(next[4][5]).toEqual({ type: 'q', color: 'w' });
    expect(next[4][4]).toBeNull();
  });

  test('invalid squares are a no-op copy', () => {
    const board = createEmptyBoardArray();
    board[0][0] = { type: 'r', color: 'b' };
    const next = applyMoveToBoardArray(board, 'zz', 'e4');
    expect(next).toEqual(board);
    expect(next).not.toBe(board);
  });
});

describe('createAllSquaresSet', () => {
  test('contains all 64 squares', () => {
    const set = createAllSquaresSet();
    expect(set.size).toBe(64);
    expect(set.has('a1')).toBe(true);
    expect(set.has('h8')).toBe(true);
    expect(set.has('e4')).toBe(true);
  });
});

describe('createEmptyBoardArray', () => {
  test('is an 8x8 all-null grid with independent rows', () => {
    const board = createEmptyBoardArray();
    expect(board).toHaveLength(8);
    expect(board.every((r) => r.length === 8)).toBe(true);
    expect(board.flat().every((c) => c === null)).toBe(true);
    board[0][0] = 'x';
    expect(board[1][0]).toBeNull(); // rows are not shared references
  });
});

describe('fenToBoardArray', () => {
  test('parses the standard starting position (rank-8-first)', () => {
    const board = fenToBoardArray(START_FEN);
    expect(board).toHaveLength(8);
    expect(board[0][0]).toEqual({ type: 'r', color: 'b' }); // a8
    expect(board[0][4]).toEqual({ type: 'k', color: 'b' }); // e8
    expect(board[7][4]).toEqual({ type: 'k', color: 'w' }); // e1
    expect(board[4].every((c) => c === null)).toBe(true); // empty middle rank
  });

  test('does not throw on an empty/garbage board field', () => {
    expect(() => fenToBoardArray('')).not.toThrow();
    expect(() => fenToBoardArray(undefined)).not.toThrow();
  });
});
