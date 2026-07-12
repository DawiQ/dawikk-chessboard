// examples/RTLSafetyTest.js
//
// Manual / visual test for the "board is RTL-safe" guarantee.
//
// A host app that targets Arabic / Hebrew markets typically calls
// `I18nManager.forceRTL(true)`, which makes every `flexDirection: 'row'`
// container mirror horizontally. The chessboard must NOT mirror: the file
// order (a–h) and rank order (1–8) are fixed by the rules of chess, and the
// perspective (board flip for black) is controlled exclusively by the
// `perspective` prop — never by locale.
//
// This screen wraps the board in `<View style={{ direction: 'rtl' }}>`, which
// simulates a forced-RTL ancestor without having to actually flip the whole
// app. If the RTL pin inside the component works, the boards below render
// pixel-identically to a plain LTR render:
//   * files read a→h left-to-right (white) / h→a (black)
//   * ranks read 8→1 top-to-bottom (white) / 1→8 (black)
//   * rank labels stay on the left edge, file labels stay on the bottom
//   * highlights, last-move tint, arrows and the promotion overlay are NOT mirrored
//
// Render this component on a device/simulator and eyeball the four boards.
// Nothing should look mirrored compared to the LTR reference column.

import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import Chessboard from '../src/components/Chessboard';

// A position with an obvious asymmetry so mirroring is easy to spot by eye:
// white pieces clustered on the queenside, a lone rook on h1.
const TEST_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/R3K2R w KQkq - 0 1';

const HIGHLIGHTS = [
  { square: 'a1', color: 'rgba(255, 0, 0, 0.45)' }, // must stay bottom-LEFT for white
  { square: 'h8', color: 'rgba(0, 0, 255, 0.45)' }, // must stay top-RIGHT for white
];

const ARROWS = [
  { from: 'e2', to: 'e4', color: 'rgba(0, 180, 0, 0.8)' },
  { from: 'g1', to: 'f3', color: 'rgba(255, 140, 0, 0.8)' },
];

const BoardCase = ({ label, direction, perspective }) => (
  <View style={styles.case}>
    <Text style={styles.caseLabel}>{label}</Text>
    {/* `direction: 'rtl'` here simulates a globally forced-RTL ancestor. */}
    <View style={[styles.boardBox, { direction }]}>
      <Chessboard
        fen={TEST_FEN}
        perspective={perspective}
        readonly={true}
        showCoordinates={true}
        lastMoveFrom="e2"
        lastMoveTo="e4"
        highlightedSquares={HIGHLIGHTS}
        arrows={ARROWS}
        onMove={() => {}}
      />
    </View>
  </View>
);

const RTLSafetyTest = () => (
  <ScrollView contentContainerStyle={styles.container}>
    <Text style={styles.title}>Chessboard RTL-safety test</Text>
    <Text style={styles.help}>
      Each RTL board must look identical to the LTR reference next to it. The red
      highlight stays bottom-left and the blue stays top-right for the white
      perspective; the arrows point the same way in both columns.
    </Text>

    <View style={styles.row}>
      <BoardCase label="LTR · white (reference)" direction="ltr" perspective="white" />
      <BoardCase label="Forced RTL · white" direction="rtl" perspective="white" />
    </View>

    <View style={styles.row}>
      <BoardCase label="LTR · black (reference)" direction="ltr" perspective="black" />
      <BoardCase label="Forced RTL · black" direction="rtl" perspective="black" />
    </View>
  </ScrollView>
);

const styles = StyleSheet.create({
  container: {
    padding: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  help: {
    fontSize: 12,
    color: '#555',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  case: {
    flex: 1,
    marginHorizontal: 4,
  },
  caseLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  boardBox: {
    aspectRatio: 1,
  },
});

export default RTLSafetyTest;
