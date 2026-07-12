# Changelog

All notable changes to `dawikk-chessboard` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.5]

### Fixed / Hardened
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
