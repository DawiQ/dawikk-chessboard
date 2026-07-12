// src/boardUtils.js
//
// Pure, framework-free board helpers. This module intentionally imports
// nothing from react-native (or any native module) so it can be unit-tested
// in plain Node without a React Native mock environment.

// Transform a board array (rank-8-first, file a→h — the shape chess.js
// `board()` returns) into display order for the given perspective.
// For white the array is returned unchanged; for black rows and columns are
// reversed so the board is rendered from black's point of view.
export const transformBoardArray = (originalArray, perspective) => {
  const result = [];

  if (perspective === 'white') {
    for (let i = 0; i < originalArray.length; i++) {
      const row = [];
      for (let j = 0; j < originalArray[i].length; j++) {
        row.push(originalArray[i][j]);
      }
      result.push(row);
    }
  } else {
    for (let i = originalArray.length - 1; i >= 0; i--) {
      const row = [];
      for (let j = originalArray[i].length - 1; j >= 0; j--) {
        row.push(originalArray[i][j]);
      }
      result.push(row);
    }
  }

  return result;
};

// Algebraic square notation for a display cell, given the perspective.
// White: top-left is a8; black: top-left is h1. Matches the board renderer.
export const getSquareNotation = (rowIndex, colIndex, perspective) =>
  perspective === 'white'
    ? `${String.fromCharCode(97 + colIndex)}${8 - rowIndex}`
    : `${String.fromCharCode(104 - colIndex)}${rowIndex + 1}`;

// Algebraic square -> indices in an untransformed (rank-8-first) board array,
// i.e. the same indexing as chess.js `board()`. 'a8' -> {row:0,col:0},
// 'h1' -> {row:7,col:7}. Returns null for malformed input.
export const squareToIndices = (square) => {
  if (typeof square !== 'string' || !/^[a-h][1-8]$/.test(square)) {
    return null;
  }
  const col = square.charCodeAt(0) - 97; // 'a' -> 0
  const rank = parseInt(square[1], 10);  // 1..8
  return { row: 8 - rank, col };
};

// Immutably apply a from→to move to an untransformed board array. The piece
// at `from` is placed on `to` (capturing whatever was there) and `from` is
// cleared. Used by skipValidation mode, which has no chess.js rules engine.
// Returns a new array; the input is not mutated. Invalid squares are a no-op.
export const applyMoveToBoardArray = (board, from, to) => {
  const fromIdx = squareToIndices(from);
  const toIdx = squareToIndices(to);
  const next = board.map((row) => row.slice());
  if (!fromIdx || !toIdx) {
    return next;
  }
  next[toIdx.row][toIdx.col] = next[fromIdx.row][fromIdx.col];
  next[fromIdx.row][fromIdx.col] = null;
  return next;
};

// Create a Set with all 64 square notations.
export const createAllSquaresSet = () => {
  const squares = new Set();
  const files = 'abcdefgh';
  const ranks = '12345678';

  for (let file of files) {
    for (let rank of ranks) {
      squares.add(`${file}${rank}`);
    }
  }

  return squares;
};

// Create an empty 8x8 board array.
export const createEmptyBoardArray = () =>
  Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => null));

// Convert the piece-placement field of a FEN into an untransformed board
// array (rank-8-first). Does not validate the rest of the FEN and never
// throws on the board field — unknown characters simply become null.
export const fenToBoardArray = (fen) => {
  const board = [];
  const fenParts = String(fen || '').split(' ');
  const pieces = fenParts[0] || '';
  const rows = pieces.split('/');

  const pieceMap = {
    p: { type: 'p', color: 'b' },
    P: { type: 'p', color: 'w' },
    n: { type: 'n', color: 'b' },
    N: { type: 'n', color: 'w' },
    b: { type: 'b', color: 'b' },
    B: { type: 'b', color: 'w' },
    r: { type: 'r', color: 'b' },
    R: { type: 'r', color: 'w' },
    q: { type: 'q', color: 'b' },
    Q: { type: 'q', color: 'w' },
    k: { type: 'k', color: 'b' },
    K: { type: 'k', color: 'w' },
  };

  rows.forEach((row) => {
    const boardRow = [];
    for (let char of row) {
      if (isNaN(char)) {
        boardRow.push(pieceMap[char] || null);
      } else {
        const emptySquares = parseInt(char, 10);
        for (let i = 0; i < emptySquares; i++) {
          boardRow.push(null);
        }
      }
    }
    board.push(boardRow);
  });

  return board;
};
