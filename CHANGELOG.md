# Changelog

All notable changes to `dawikk-chessboard` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.5]

### Added / Now actually implemented
- **`skipValidation` + `customBoardArray`** are now functional. Documented
  since v0.2.0 but never wired up, they previously did nothing. In
  skipValidation mode chess.js rules are bypassed: the board is driven by
  `customBoardArray` (untransformed, rank-8-first 8x8) or the `fen` placement,
  tap/drag moves fire `onMove(from, to)` without legality checks, and the piece
  moves locally so the host stays the source of truth.
- **`ref.setBoardArray(array)`** is now exposed on the imperative handle (also
  previously documented but missing).

### Fixed
- **Invalid FEN no longer crashes the app.** All `new Chess(...)` calls are
  wrapped: a malformed `fen` prop is ignored with a warning (the previous
  position is kept) instead of throwing through the render tree. `setFen()`
  with an invalid FEN is a no-op.
- **`new Chess(...)` was being constructed on every render** via
  `useRef(new Chess(...))`; it is now built lazily exactly once.
- **`highlight()` timer leak.** The 3s auto-dismiss timer is now tracked,
  cleared on re-invocation (so a stale timer can't wipe a newer hint) and on
  unmount.
- **Promotion overlay no longer appears for illegal tap moves.** The tap path
  now gates the promotion picker on the move being legal, matching the drag
  path.
- Removed the unused `expectedMove` prop, `Arrow.squareSize`, and
  `Square.perspective` / `Square.currentSquareSize` dead props.

### Changed
- `@expo/vector-icons` is now a required peer dependency (it was marked
  optional, but the components import it unconditionally at module load).
- Consolidated the default board theme — previously copied in four places —
  to a single `DEFAULT_BOARD_THEME` exported from `chessboardColors`.
- Extracted framework-free board helpers into `src/boardUtils.js`
  (`transformBoardArray`, `getSquareNotation`, `squareToIndices`,
  `applyMoveToBoardArray`, `fenToBoardArray`, `createAllSquaresSet`,
  `createEmptyBoardArray`) and added a Jest unit-test suite plus a
  `babel.config.js`.
- Trimmed `index.d.ts` to the actually-exported surface: removed the
  never-implemented `ThemeProvider`, theme hooks (`useTheme`, `useBoardTheme`,
  …), `createBoardTheme` and `isDarkTheme`, and typed `Chessboard` as a
  `forwardRef` component instead of a class.

### RTL / Performance (earlier in this release)
- **RTL safety.** The board no longer mirrors when the host app forces global
  right-to-left layout (`I18nManager.forceRTL(true)`), as commonly done for
  Arabic/Hebrew markets. Every `flexDirection: 'row'` container in the widget —
  the square grid, the rank/file label rows — is pinned to LTR via a single
  `direction: 'ltr'` on the top-level container, which cascades to the whole
  subtree (grid, coordinate labels, and all absolutely-positioned overlays:
  custom highlights, last-move tint, arrows and the promotion overlay).
- Board orientation continues to be derived **only** from the `perspective`
  prop (`a…h` for white, reversed for black). No render path reads
  `I18nManager.isRTL`.

### Performance
- **Fixed defeated memoization in the wrapper.** The default board theme was
  recreated as a fresh object on every render, which invalidated `React.memo`
  on every row and square — all 64 squares re-rendered on every parent render
  and every move. The wrapper now reuses the module-level default theme object.
- **Stabilized internal event handlers.** Tap/gesture handlers were recreated
  whenever the selection changed, forcing all 64 squares to re-render on every
  tap. Handlers now read the latest state through a ref and keep a single
  identity for the component's lifetime, so only squares whose visual state
  actually changed re-render.
- **Removed the dry-run `Chess` instance per move.** Moves were validated on a
  throwaway copy (FEN serialize + parse + double validation) before being
  applied. chess.js throws on an illegal move without mutating the position,
  so the move is now applied once, directly.
- **Replaced the global overlay-style cache with per-square memoization.** The
  old module-level cache ignored the theme (stale highlight colors after a
  runtime theme change) and was scrubbed by a module-level `setInterval` that
  ran forever, even with no board mounted. Both are gone.
- **Hint glow animation moved to the native driver** — it no longer ticks on
  the JS thread while a hint is visible.

### Fixed
- `Arrow` no longer calls hooks conditionally. Previously an early return
  before the hooks could crash React ("rendered more hooks than during the
  previous render") when arrow props transitioned from invalid to valid, e.g.
  when the board size arrives after the first layout pass.

### Added
- `examples/RTLSafetyTest.js` — a visual regression screen that renders the
  board inside a `<View style={{ direction: 'rtl' }}>` for both perspectives to
  confirm the board, coordinates and overlays are never mirrored.

### Notes
- **No public API changes** — no new required props. In an LTR app the change is
  a no-op and behavior is pixel-identical to `0.2.4`.

## [0.2.0]

- Added `skipValidation` prop for bypassing chess.js validation.
- Added `highlightedSquares` for custom square highlighting.
- Added `blindfoldMode` for shadow chess variants.
- Added `hiddenSquares` and `onBlindSelect` for blindfold gameplay.
- Added `customBoardArray` for custom board positions.
- Added token display for hidden pieces.
- Improved performance with better memoization.

## [0.1.4]

- Added `circledSquares` prop for Hand & Brain mode.
- Added circle indicator animation for selected pieces.
- Improved TypeScript definitions.

## [0.1.3]

- Initial stable release.
- Standalone mode support.
- 6 pre-built themes.
- Full gesture support.
- Promotion overlay.
- Arrow system.
- Loading states.
