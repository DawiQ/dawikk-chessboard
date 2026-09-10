import { ForwardRefExoticComponent, RefAttributes, ComponentType } from 'react';

// ============================================================================
// THEME TYPES
// ============================================================================

export type ImageSource = number | { uri: string; width?: number; height?: number };

/** How a cosmetic item can be had. The library never enforces these. */
export type Tier = 'free' | 'ad' | 'pro';

export interface BoardTheme {
  apiKey?: string;
  key?: string;
  name?: string;
  light: string;
  dark: string;
  highlighted: string;
  moveFrom: string;
  moveTo: string;
  dot: string;
  hintBorder?: string;
  hintGlow?: string;
  hintLightBg?: string;
  hintDarkBg?: string;

  // Surface — what turns two flat colours into a material. All optional.
  lightTexture?: ImageSource;
  darkTexture?: ImageSource;
  textureOpacity?: number;
  boardImage?: ImageSource;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  coordinateColor?: string;
  pieceShadow?: boolean;

  // Catalogue
  tier?: Tier;
  meta?: Record<string, unknown>;
  /** Only on definitions passed to registerBoardTheme: inherit from a bundled theme. */
  extends?: string;
}

export type PieceKey =
  | 'wk' | 'wq' | 'wr' | 'wb' | 'wn' | 'wp'
  | 'bk' | 'bq' | 'br' | 'bb' | 'bn' | 'bp';

export type PieceImages = Record<PieceKey, ImageSource>;

export interface PieceStyle {
  /** Share of the square the piece occupies. Default 0.85. */
  scale?: number;
  /** Soft drop shadow under every piece. Default false. */
  shadow?: boolean;
  /** tintColor, for single-colour glyph sets. Default null. */
  tint?: string | null;
}

export interface PieceSetDefinition {
  key: string;
  name?: string;
  images: PieceImages;
  tier?: Tier;
  style?: PieceStyle;
  meta?: Record<string, unknown>;
}

export interface ResolvedPieceSet extends Required<Omit<PieceSetDefinition, 'style' | 'meta'>> {
  style: Required<PieceStyle>;
  meta: Record<string, unknown>;
  /** True when the requested set could not be resolved and the bundled one is being drawn. */
  fallback: boolean;
}

export interface EntitlementContext {
  isPremium?: boolean;
  unlockedKeys?: string[] | Set<string>;
}

export type AccessState = 'open' | 'ad' | 'pro';

/**
 * Text colors consumed by the components. Only `subtitleText` (coordinate
 * labels) and `titleText` (promotion overlay heading) are actually read; the
 * rest are accepted for convenience when passing a larger palette object.
 */
export interface TextColors {
  titleText?: string;
  subtitleText?: string;
}

export interface BackgroundColors {
  cardBackground?: string;
}

/** Loose palette bag accepted by the `colors` prop. */
export interface ThemeColors {
  borderPrimary?: string;
  cardBackground?: string;
  titleText?: string;
  subtitleText?: string;
  [key: string]: string | undefined;
}

export interface ArrowConfig {
  from: string;
  to: string;
  color?: string;
  opacity?: number;
  piece?: string;
}

export interface HighlightedSquare {
  square: string;
  color: string;
}

export type HiddenSquares = Set<string> | 'all';

export interface PieceType {
  type: string;
  color: 'w' | 'b';
}

export type BoardArray = (PieceType | null)[][];

// ============================================================================
// COMPONENT PROPS
// ============================================================================

export interface ChessboardProps {
  fen?: string;
  perspective?: 'white' | 'black';
  onMove: (from: string, to: string, promotion?: string) => void;
  isLoading?: boolean;
  lastMoveFrom?: string;
  lastMoveTo?: string;
  bestMove?: string;
  arrows?: ArrowConfig[];
  isDarkTheme?: boolean;
  showArrows?: boolean;
  showCoordinates?: boolean;
  readonly?: boolean;

  // Hand & Brain mode
  circledSquares?: string[];
  restrictToCircled?: boolean;
  onRestrictedMoveAttempt?: (square: string, action: 'select' | 'drag') => void;

  // Skip-validation mode (custom variants / arbitrary positions).
  // In this mode chess.js rules are bypassed: the board is driven by
  // `customBoardArray` (an untransformed, rank-8-first 8x8 array) or, if
  // absent, by the piece placement in `fen`. Moves are not validated — each
  // drop simply moves the piece locally and fires `onMove(from, to)`.
  skipValidation?: boolean;
  customBoardArray?: BoardArray | null;

  // Custom highlights
  highlightedSquares?: HighlightedSquare[];

  // Blindfold / shadow chess mode
  blindfoldMode?: boolean;
  hiddenSquares?: HiddenSquares | null;
  onBlindSelect?: (square: string) => void;

  // Standalone theming props. `boardTheme` also accepts a registered theme key.
  boardTheme?: BoardTheme | string | null;
  textColors?: TextColors | null;
  colors?: ThemeColors | null;

  /**
   * Which piece art to draw: a registered key, a full definition, a bare
   * `{wk, wq, …}` image map, or null for the bundled set. Unknown keys fall
   * back to the bundled set rather than to an empty board.
   */
  pieceSet?: string | PieceSetDefinition | PieceImages | null;
}

export interface ChessboardRef {
  /** Briefly highlight a square (auto-clears after ~3s). */
  highlight: (square: string) => void;
  /** Clear an active highlight immediately. */
  clearHighlight: () => void;
  /** Replace the position from a FEN string (invalid FEN is ignored). */
  setFen: (fen: string) => void;
  /**
   * Replace the board from an untransformed (rank-8-first) 8x8 array. Intended
   * for `skipValidation` mode; also resets selection/last-move state.
   */
  setBoardArray: (array: BoardArray) => void;
}

export interface SquareProps {
  piece?: PieceType | null;
  row: number;
  col: number;
  square: string;
  isHighlighted: boolean;
  isMovePossible: boolean;
  onSquarePress: (square: string) => void;
  onGestureEvent: (event: any) => void;
  onHandlerStateChange: (event: any) => void;
  isLastMoveFrom?: boolean;
  isLastMoveTo?: boolean;
  isHintSquare?: boolean;
  isCircled?: boolean;
  readonly?: boolean;
  customHighlightColor?: string | null;
  showToken?: boolean;
  onBlindSelect?: ((square: string) => void) | null;
  boardTheme?: BoardTheme | null;
}

export interface ArrowProps {
  from: string;
  to: string;
  boardSize: number;
  perspective?: 'white' | 'black';
  piece?: string | null;
  opacity?: number;
  color?: string;
}

export interface PromotionOverlayProps {
  onSelect: (piece: string) => void;
  color: 'w' | 'b';
  colors?: ThemeColors | null;
  textColors?: TextColors | null;
  backgroundColors?: BackgroundColors | null;
}

export interface BoardLoadingSquareProps {
  isCenter: boolean;
  baseColor: string;
  animationDelay?: number;
  isDarkTheme?: boolean;
}

export interface ThemeAccessibility {
  name: string;
  hasHighContrast: boolean;
  hintVisibility: 'high' | 'medium' | 'low';
  recommended: boolean;
}

// ============================================================================
// COMPONENTS
// ============================================================================

export declare const Chessboard: ForwardRefExoticComponent<
  ChessboardProps & RefAttributes<ChessboardRef>
>;

export declare const Square: ComponentType<SquareProps>;
export declare const Arrow: ComponentType<ArrowProps>;
export declare const PromotionOverlay: ComponentType<PromotionOverlayProps>;
export declare const BoardLoadingSquare: ComponentType<BoardLoadingSquareProps>;

// ============================================================================
// THEME UTILITIES
// ============================================================================

export declare function getChessboardTheme(themeName?: string): BoardTheme;
export declare function getAvailableThemes(): string[];
export declare function isValidTheme(theme: any): theme is BoardTheme;
export declare function createCustomTheme(customTheme?: Partial<BoardTheme>, baseName?: string): BoardTheme;
export declare function getThemeAccessibility(themeName: string): ThemeAccessibility | null;

// No-op utilities kept for backward compatibility (internal caches were removed).
export declare function clearArrowCache(): void;
export declare function clearSquareCache(): void;

// ============================================================================
// PURE BOARD HELPERS
// ============================================================================

export declare function createAllSquaresSet(): Set<string>;
export declare function createEmptyBoardArray(): BoardArray;
export declare function fenToBoardArray(fen: string): BoardArray;

// ============================================================================
// THEME COLLECTIONS
// ============================================================================

export declare const chessboardThemes: Record<string, BoardTheme>;

export declare const DefaultThemes: {
  classic: BoardTheme;
  green: BoardTheme;
  blue: BoardTheme;
  purple: BoardTheme;
  dark: BoardTheme;
  wood: BoardTheme;
};

export declare const QuickThemes: {
  tournament: BoardTheme;
  modern: BoardTheme;
  analysis: BoardTheme;
  night: BoardTheme;
  wooden: BoardTheme;
  royal: BoardTheme;
};

export declare const themeCategories: {
  classic: string[];
  modern: string[];
  special: string[];
};

export declare const ThemeUtils: {
  getThemesByCategory: (category: string) => string[];
  getContrastingColor: (backgroundColor: string) => string;
  validateTheme: (theme: any) => boolean;
  createThemeFromBase: (baseThemeName: string, overrides?: Partial<BoardTheme>) => BoardTheme;
  getThemeFor: (situation: 'puzzle' | 'analysis' | 'tournament' | 'night' | 'beginner' | 'advanced') => BoardTheme;
};

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default Chessboard;

// ============================================================================
// SELLABLE COSMETICS
// ============================================================================

export declare const THEME_TIER: { FREE: 'free'; AD: 'ad'; PRO: 'pro' };
export declare const TIER: { FREE: 'free'; AD: 'ad'; PRO: 'pro' };
export declare const SURFACE_KEYS: string[];
export declare const PIECE_KEYS: PieceKey[];
export declare const DEFAULT_PIECE_STYLE: Required<PieceStyle>;
export declare const DEFAULT_PIECE_SET: ResolvedPieceSet;
export declare const DEFAULT_PIECE_SET_KEY: string;
export declare const DEFAULT_BOARD_THEME: BoardTheme;

export declare function defineBoardTheme(def: BoardTheme & { key?: string }): BoardTheme | null;
export declare function registerBoardTheme(def: BoardTheme & { key?: string }): BoardTheme | null;
export declare function registerBoardThemes(defs: Array<BoardTheme & { key?: string }>): BoardTheme[];
export declare function unregisterBoardTheme(key: string): boolean;
export declare function getBoardThemeCatalog(opts?: { tier?: Tier }): BoardTheme[];
export declare function resolveBoardTheme(value: BoardTheme | string | null): BoardTheme;

export declare function isValidPieceImages(images: unknown): boolean;
export declare function definePieceSet(def: PieceSetDefinition): ResolvedPieceSet | null;
export declare function registerPieceSet(def: PieceSetDefinition): ResolvedPieceSet | null;
export declare function registerPieceSets(defs: PieceSetDefinition[]): ResolvedPieceSet[];
export declare function unregisterPieceSet(key: string): boolean;
export declare function getPieceSet(key: string): ResolvedPieceSet | null;
export declare function getAvailablePieceSets(opts?: { tier?: Tier }): ResolvedPieceSet[];
export declare function resolvePieceSet(
  value: string | PieceSetDefinition | PieceImages | null
): ResolvedPieceSet;

export declare function access(
  key: string,
  entry: { tier?: Tier } | null | undefined,
  ctx?: EntitlementContext
): AccessState;
export declare function isLocked(
  key: string,
  entry: { tier?: Tier } | null | undefined,
  ctx?: EntitlementContext
): boolean;
export declare function summarize(
  entries: Array<[string, { tier?: Tier }]> | Array<{ key: string; tier?: Tier }>,
  ctx?: EntitlementContext
): { open: number; ad: number; pro: number; locked: number; total: number };
export declare function partition(
  entries: Array<[string, { tier?: Tier }]> | Array<{ key: string; tier?: Tier }>,
  ctx?: EntitlementContext
): { open: unknown[]; ad: unknown[]; pro: unknown[] };
