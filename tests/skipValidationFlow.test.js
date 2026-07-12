import {
  fenToBoardArray,
  applyMoveToBoardArray,
  transformBoardArray,
  getSquareNotation,
} from '../src/boardUtils';

// Exercises the pure pieces of the skipValidation move flow: seed a board from
// an arbitrary position, apply a move that has no basis in chess rules, and
// re-derive the display array. This is the logic the component runs in
// skipValidation mode (minus React state plumbing).
describe('skipValidation move flow', () => {
  test('moves an arbitrary piece with no rules engine', () => {
    // Custom variant position: kings + a lone rook. The move below would be
    // illegal in real chess, which is exactly the point of skipValidation.
    let source = fenToBoardArray('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');

    let display = transformBoardArray(source, 'white');
    expect(getSquareNotation(7, 0, 'white')).toBe('a1');
    expect(display[7][0]).toEqual({ type: 'r', color: 'w' });

    source = applyMoveToBoardArray(source, 'a1', 'a8');
    display = transformBoardArray(source, 'white');
    expect(display[0][0]).toEqual({ type: 'r', color: 'w' }); // a8
    expect(display[7][0]).toBeNull(); // a1 emptied
  });

  test('black perspective keeps file/rank order fixed by the rules of chess', () => {
    const source = fenToBoardArray('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
    const display = transformBoardArray(source, 'black');
    // From black's view a1 is bottom-right; the rook is still on a1.
    expect(getSquareNotation(0, 7, 'black')).toBe('a1');
    expect(display[0][7]).toEqual({ type: 'r', color: 'w' });
  });
});
