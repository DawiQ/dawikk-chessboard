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
