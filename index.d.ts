import { ForwardRefExoticComponent, RefAttributes, ComponentType } from 'react';

// ============================================================================
// THEME TYPES
// ============================================================================

export interface BoardTheme {
  apiKey?: string;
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
}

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

  // Standalone theming props
  boardTheme?: BoardTheme | null;
  textColors?: TextColors | null;
  colors?: ThemeColors | null;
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
