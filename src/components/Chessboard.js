// src/components/Chessboard.js
import React, { useState, useCallback, useMemo, forwardRef, useImperativeHandle, useRef, useEffect, useReducer } from 'react';
import { 
  View, 
  StyleSheet, 
  Vibration, 
  Text,
  Image
} from 'react-native';
import { Chess } from 'chess.js';
import { RFValue } from "react-native-responsive-fontsize";
import { PanGestureHandler, GestureHandlerRootView, State } from 'react-native-gesture-handler';
import Square from './Square';
import PromotionOverlay from './PromotionOverlay';
import BoardLoadingSquare from './BoardLoadingSquare';
import Arrow from './Arrow';
import { DEFAULT_BOARD_THEME, resolveBoardTheme } from '../chessboardColors';
import { resolvePieceSet } from '../pieceSets';
import {
  transformBoardArray,
  getSquareNotation,
  fenToBoardArray,
  createEmptyBoardArray,
  applyMoveToBoardArray,
  squareToIndices,
} from '../boardUtils';

const DEFAULT_TEXT_COLORS = {
  subtitleText: '#6B7280'
};

// Build a chess.js instance without letting a malformed FEN from the host app
// crash the whole render tree. chess.js throws on invalid input (and, with
// skipValidation, can even throw deep in its parser), so failures are caught
// and reported; the caller decides on the fallback.
const tryCreateChess = (fen) => {
  try {
    return new Chess(fen, { skipValidation: true });
  } catch (e) {
    if (typeof __DEV__ === 'undefined' || __DEV__) {
      console.warn('dawikk-chessboard: could not parse FEN, ignoring it.', e?.message);
    }
    return null;
  }
};

// Same as tryCreateChess but never returns null: on failure it falls back to
// the standard starting position so the board always has something to render.
const createChessOrDefault = (fen) => {
  return tryCreateChess(fen) || new Chess();
};

const BOARD_ACTIONS = {
  SELECT_SQUARE: 'SELECT_SQUARE',
  CLEAR_SELECTION: 'CLEAR_SELECTION',
  SET_HINT: 'SET_HINT',
  CLEAR_HINT: 'CLEAR_HINT',
  SET_LAST_MOVE: 'SET_LAST_MOVE',
  SHOW_PROMOTION: 'SHOW_PROMOTION',
  HIDE_PROMOTION: 'HIDE_PROMOTION',
  RESET_STATE: 'RESET_STATE'
};

const boardReducer = (state, action) => {
  switch (action.type) {
    case BOARD_ACTIONS.SELECT_SQUARE:
      return {
        ...state,
        selectedSquare: action.square,
        validMoves: action.validMoves || []
      };
    case BOARD_ACTIONS.CLEAR_SELECTION:
      return {
        ...state,
        selectedSquare: null,
        validMoves: []
      };
    case BOARD_ACTIONS.SET_HINT:
      return {
        ...state,
        hintSquare: action.square
      };
    case BOARD_ACTIONS.CLEAR_HINT:
      return {
        ...state,
        hintSquare: null
      };
    case BOARD_ACTIONS.SET_LAST_MOVE:
      return {
        ...state,
        lastMoveFrom: action.from,
        lastMoveTo: action.to
      };
    case BOARD_ACTIONS.SHOW_PROMOTION:
      return {
        ...state,
        showPromotion: true,
        promotionFrom: action.from,
        promotionTo: action.to
      };
    case BOARD_ACTIONS.HIDE_PROMOTION:
      return {
        ...state,
        showPromotion: false,
        promotionFrom: '',
        promotionTo: ''
      };
    case BOARD_ACTIONS.RESET_STATE:
      return {
        selectedSquare: null,
        validMoves: [],
        lastMoveFrom: action.lastMoveFrom || null,
        lastMoveTo: action.lastMoveTo || null,
        hintSquare: null,
        showPromotion: false,
        promotionFrom: '',
        promotionTo: ''
      };
    default:
      return state;
  }
};

const LoadingBoardRow = React.memo(({
  rowIndex, 
  perspective, 
  boardTheme,
  isDarkTheme = false
}) => {
  const getCenterSquares = () => {
    if (perspective === 'white') {
      return [
        { row: 3, col: 3 }, { row: 3, col: 4 },
        { row: 4, col: 3 }, { row: 4, col: 4 }
      ];
    } else {
      return [
        { row: 4, col: 3 }, { row: 4, col: 4 },
        { row: 3, col: 3 }, { row: 3, col: 4 }
      ];
    }
  };

  const centerSquares = getCenterSquares();
  
  return (
    <View style={styles.boardRow}>
      {Array.from({ length: 8 }, (_, colIndex) => {
        const isCenter = centerSquares.some(
          square => square.row === rowIndex && square.col === colIndex
        );
        
        let animationDelay = 0;
        if (isCenter) {
          const centerIndex = centerSquares.findIndex(
            square => square.row === rowIndex && square.col === colIndex
          );
          animationDelay = centerIndex * 150;
        }

        const isBlack = (rowIndex + colIndex) % 2 !== 0;
        const baseColor = boardTheme 
          ? (isBlack ? boardTheme.dark : boardTheme.light)
          : (isBlack ? '#769656' : '#eeeed2');

        return (
          <BoardLoadingSquare
            key={`loading-${rowIndex}-${colIndex}`}
            isCenter={isCenter}
            baseColor={baseColor}
            animationDelay={animationDelay}
            isDarkTheme={isDarkTheme}
          />
        );
      })}
    </View>
  );
});

LoadingBoardRow.displayName = 'LoadingBoardRow';

const OptimizedBoardRow = React.memo(({
  row,
  rowIndex,
  handlers,
  boardState,
  perspective,
  circledSquares,
  boardTheme,
  readonly,
  highlightedSquares,
  blindfoldMode,
  hiddenSquares,
  onBlindSelect,
  pieceImages,
  pieceStyle
}) => {
  const squareNotations = useMemo(() => {
    return Array.from({ length: 8 }, (_, colIndex) =>
      getSquareNotation(rowIndex, colIndex, perspective)
    );
  }, [rowIndex, perspective]);

  return (
    <View style={styles.boardRow}>
      {row.map((square, colIndex) => {
        const squareNotation = squareNotations[colIndex];
        
        const customHighlight = highlightedSquares?.find(h => h.square === squareNotation);
        
        const hasPiece = square !== null;
        const isHidden = blindfoldMode && hasPiece && (
          hiddenSquares === "all" || 
          hiddenSquares?.has?.(squareNotation)
        );
        
        return (
          <Square
            key={`${squareNotation}`}
            piece={square}
            row={rowIndex}
            col={colIndex}
            square={squareNotation}
            isHighlighted={boardState.selectedSquare === squareNotation}
            isMovePossible={boardState.validMoves.includes(squareNotation)}
            onSquarePress={handlers.onSquarePress}
            isLastMoveFrom={boardState.lastMoveFrom === squareNotation}
            isLastMoveTo={boardState.lastMoveTo === squareNotation}
            isHintSquare={boardState.hintSquare === squareNotation}
            isCircled={circledSquares?.includes(squareNotation)}
            onGestureEvent={handlers.onGestureEvent}
            onHandlerStateChange={handlers.onHandlerStateChange}
            boardTheme={boardTheme}
            readonly={readonly}
            customHighlightColor={customHighlight?.color}
            showToken={isHidden}
            onBlindSelect={onBlindSelect}
            pieceImages={pieceImages}
            pieceStyle={pieceStyle}
          />
        );
      })}
    </View>
  );
});

OptimizedBoardRow.displayName = 'OptimizedBoardRow';

const SmoothChessboard = forwardRef((props, ref) => {
  const {
    fen: initialFen,
    perspective = 'white',
    onMove,
    lastMoveFrom: propLastMoveFrom,
    lastMoveTo: propLastMoveTo,
    isLoading = false,
    bestMove,
    arrows = [],
    circledSquares = [],
    restrictToCircled = false,
    onRestrictedMoveAttempt,
    boardTheme = null,
    textColors = null,
    colors = null,
    isDarkTheme = false,
    showArrows = true,
    showCoordinates = true,
    readonly = false,
    highlightedSquares = [],
    blindfoldMode = false,
    hiddenSquares = null,
    onBlindSelect = null,
    // Skip-validation mode: bypass chess.js rules for custom variants. The
    // board is driven by `customBoardArray` (an untransformed, rank-8-first
    // 8x8 array) or, if absent, the piece placement in `fen`. Moves are not
    // validated — every drop simply fires onMove and moves the piece locally.
    skipValidation = false,
    customBoardArray = null,
    // Which piece art to draw. A registered key ('marble'), a full definition,
    // a bare {wk, wq, …} image map, or null for the bundled set. Unknown keys
    // fall back to the bundled set rather than to an empty board — see
    // ../pieceSets.js.
    pieceSet = null,
  } = props;

  const skipMode = !!skipValidation;

  // `boardTheme` now also accepts a registered theme key, so a host app can
  // store 'walnut' rather than a colour object and let the registry resolve it.
  const activeBoardTheme = useMemo(
    () => (boardTheme ? resolveBoardTheme(boardTheme) : DEFAULT_BOARD_THEME),
    [boardTheme]
  );
  const activeTextColors = textColors || DEFAULT_TEXT_COLORS;

  // Resolved once per render and passed down by identity, which is what keeps
  // Square's memo comparator a pointer compare.
  const activePieceSet = useMemo(() => resolvePieceSet(pieceSet), [pieceSet]);

  // The frame around the board. A paid theme is usually a surface plus a frame;
  // without the frame the texture stops at a hard edge and reads as a screenshot.
  const boardFrameStyle = useMemo(() => ({
    borderRadius: activeBoardTheme.borderRadius ?? 4,
    borderWidth: activeBoardTheme.borderWidth ?? 0,
    borderColor: activeBoardTheme.borderColor ?? 'transparent',
  }), [activeBoardTheme]);

  // Coordinate labels sit outside the board, so a dark frame makes the host's
  // own subtitle colour unreadable. A theme may override it.
  const coordinateColor = activeBoardTheme.coordinateColor || activeTextColors.subtitleText;

  const [boardState, dispatch] = useReducer(boardReducer, {
    selectedSquare: null,
    validMoves: [],
    lastMoveFrom: propLastMoveFrom || null,
    lastMoveTo: propLastMoveTo || null,
    hintSquare: null,
    showPromotion: false,
    promotionFrom: '',
    promotionTo: ''
  });

  // Untransformed (rank-8-first) source board for skipValidation mode. In the
  // default (validated) mode chess.js is the source of truth instead.
  const buildSkipSource = () => {
    if (customBoardArray) return customBoardArray.map((r) => r.slice());
    if (initialFen) return fenToBoardArray(initialFen);
    return createEmptyBoardArray();
  };

  // Lazy ref init: the initializer passed to useRef runs on every render, so a
  // bare `useRef(new Chess(...))` would build (and discard) a full chess.js
  // instance each render. Guard it so it is built exactly once.
  const chessRef = useRef(null);
  if (chessRef.current === null) {
    chessRef.current = createChessOrDefault(initialFen);
  }

  const skipSourceRef = useRef(null);
  if (skipMode && skipSourceRef.current === null) {
    skipSourceRef.current = buildSkipSource();
  }

  const [boardArray, setBoardArray] = useState(() => {
    const source = skipMode
      ? (skipSourceRef.current || buildSkipSource())
      : chessRef.current.board();
    return transformBoardArray(source, perspective);
  });

  const panValuesRef = useRef({});
  const lastMoveTimeRef = useRef(0);
  const boardDimensionsRef = useRef({ width: 0, height: 0 });
  const hintTimerRef = useRef(null);
  const [currentSquareSize, setCurrentSquareSize] = useState(0);
  const prevFenRef = useRef(initialFen);
  const prevPerspectiveRef = useRef(perspective);
  const prevCustomRef = useRef(customBoardArray);

  // Latest values read inside the event handlers below. Routing reads through
  // a ref keeps every handler referentially stable across renders, which is
  // what lets React.memo on the rows and squares actually skip work — a new
  // handler identity would otherwise re-render all 64 squares on each tap.
  const latestRef = useRef({});
  latestRef.current = {
    boardState,
    isLoading,
    readonly,
    blindfoldMode,
    onBlindSelect,
    onRestrictedMoveAttempt,
    onMove,
    perspective,
    currentSquareSize,
    circledSquares,
    restrictToCircled,
    skipMode,
  };

  const handleBoardLayout = useCallback((event) => {
    const { width, height } = event.nativeEvent.layout;
    boardDimensionsRef.current = { width, height };
    const size = Math.floor(Math.min(width, height) / 8);
    setCurrentSquareSize(size);
  }, []);

  useEffect(() => {
    const fenChanged = initialFen && initialFen !== prevFenRef.current;
    const perspectiveChanged = perspective !== prevPerspectiveRef.current;
    const customChanged = customBoardArray !== prevCustomRef.current;

    if (skipMode) {
      if (fenChanged || perspectiveChanged || customChanged) {
        skipSourceRef.current = buildSkipSource();
        setBoardArray(transformBoardArray(skipSourceRef.current, perspective));

        if (fenChanged || customChanged) {
          dispatch({
            type: BOARD_ACTIONS.RESET_STATE,
            lastMoveFrom: propLastMoveFrom,
            lastMoveTo: propLastMoveTo
          });
        }

        prevFenRef.current = initialFen;
        prevPerspectiveRef.current = perspective;
        prevCustomRef.current = customBoardArray;
      }
      return;
    }

    if (fenChanged || perspectiveChanged) {
      if (fenChanged) {
        // Keep the previous position if the incoming FEN is malformed.
        const next = tryCreateChess(initialFen);
        if (next) chessRef.current = next;
      }

      const originalArray = chessRef.current.board();
      const array = transformBoardArray(originalArray, perspective);
      setBoardArray(array);

      if (fenChanged) {
        dispatch({
          type: BOARD_ACTIONS.RESET_STATE,
          lastMoveFrom: propLastMoveFrom,
          lastMoveTo: propLastMoveTo
        });
      }

      prevFenRef.current = initialFen;
      prevPerspectiveRef.current = perspective;
    }
  }, [initialFen, perspective, propLastMoveFrom, propLastMoveTo, skipMode, customBoardArray]);

  // Clear any pending hint auto-dismiss timer on unmount.
  useEffect(() => () => {
    if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
  }, []);

  useEffect(() => {
    if (propLastMoveFrom !== boardState.lastMoveFrom || propLastMoveTo !== boardState.lastMoveTo) {
      dispatch({ 
        type: BOARD_ACTIONS.SET_LAST_MOVE, 
        from: propLastMoveFrom, 
        to: propLastMoveTo 
      });
    }
  }, [propLastMoveFrom, propLastMoveTo]);

  useImperativeHandle(ref, () => ({
    highlight: (square) => {
      if (!square || typeof square !== 'string' || !/^[a-h][1-8]$/.test(square)) {
        console.warn('Invalid square for highlight:', square);
        return;
      }
      // Reset any in-flight auto-dismiss so back-to-back highlight() calls
      // don't let an earlier timer clear the newer hint prematurely.
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current);
      dispatch({ type: BOARD_ACTIONS.SET_HINT, square });
      hintTimerRef.current = setTimeout(() => {
        dispatch({ type: BOARD_ACTIONS.CLEAR_HINT });
        hintTimerRef.current = null;
      }, 3000);
    },
    clearHighlight: () => {
      if (hintTimerRef.current) {
        clearTimeout(hintTimerRef.current);
        hintTimerRef.current = null;
      }
      dispatch({ type: BOARD_ACTIONS.CLEAR_HINT });
    },
    setFen: (fen) => {
      const next = tryCreateChess(fen);
      if (!next) return; // invalid FEN: keep current position (already warned)
      chessRef.current = next;
      if (skipMode) {
        skipSourceRef.current = next.board();
      }
      setBoardArray(transformBoardArray(next.board(), perspective));
      dispatch({ type: BOARD_ACTIONS.RESET_STATE });
    },
    setBoardArray: (array) => {
      if (!Array.isArray(array)) {
        console.warn('setBoardArray expects an 8x8 (rank-8-first) array');
        return;
      }
      skipSourceRef.current = array.map((r) => (Array.isArray(r) ? r.slice() : r));
      setBoardArray(transformBoardArray(skipSourceRef.current, perspective));
      dispatch({ type: BOARD_ACTIONS.RESET_STATE });
    }
  }), [perspective, skipMode]);

  const handleMove = useCallback((from, to, promotion) => {
    const now = Date.now();
    if (now - lastMoveTimeRef.current < 150) return;
    lastMoveTimeRef.current = now;

    const { onMove, perspective } = latestRef.current;

    try {
      // chess.js throws on an illegal move without mutating the position,
      // so the move can be applied directly — no dry-run copy needed.
      const currentChess = chessRef.current;
      const move = currentChess.move({ from, to, promotion });

      if (move) {
        const originalArray = currentChess.board();
        const array = transformBoardArray(originalArray, perspective);
        setBoardArray(array);
        onMove?.(from, to, promotion);

        dispatch({ type: BOARD_ACTIONS.SET_LAST_MOVE, from, to });
        dispatch({ type: BOARD_ACTIONS.CLEAR_SELECTION });
      } else {
        dispatch({ type: BOARD_ACTIONS.CLEAR_SELECTION });
      }
    } catch (e) {
      console.warn('Move error:', e);
      dispatch({ type: BOARD_ACTIONS.CLEAR_SELECTION });
    }
  }, []);

  // skipValidation move: no rules engine — just move the piece on the local
  // source board and notify the host. The host stays the source of truth and
  // may re-drive the board via `customBoardArray` / `setBoardArray`.
  const handleSkipMove = useCallback((from, to) => {
    const now = Date.now();
    if (now - lastMoveTimeRef.current < 150) return;
    lastMoveTimeRef.current = now;

    const { onMove, perspective } = latestRef.current;
    const source = skipSourceRef.current || createEmptyBoardArray();
    const next = applyMoveToBoardArray(source, from, to);
    skipSourceRef.current = next;
    setBoardArray(transformBoardArray(next, perspective));
    onMove?.(from, to);

    dispatch({ type: BOARD_ACTIONS.SET_LAST_MOVE, from, to });
    dispatch({ type: BOARD_ACTIONS.CLEAR_SELECTION });
  }, []);

  const handlePromotionSelect = useCallback((piece) => {
    handleMove(boardState.promotionFrom, boardState.promotionTo, piece);
    dispatch({ type: BOARD_ACTIONS.HIDE_PROMOTION });
  }, [handleMove, boardState.promotionFrom, boardState.promotionTo]);

  const canSelectPiece = useCallback((square) => {
    const { restrictToCircled, circledSquares } = latestRef.current;
    if (restrictToCircled && circledSquares && circledSquares.length > 0) {
      return circledSquares.includes(square);
    }
    return true;
  }, []);

  const onSquarePress = useCallback((square) => {
    const {
      isLoading, readonly, blindfoldMode, onBlindSelect,
      onRestrictedMoveAttempt, boardState, skipMode
    } = latestRef.current;

    if (isLoading || readonly) return;

    if (blindfoldMode && onBlindSelect) {
      onBlindSelect(square);
      return;
    }

    // skipValidation: no rules, so no legal-move computation. First tap with a
    // piece selects; the next tap on any other square moves there.
    if (skipMode) {
      if (boardState.selectedSquare === square) {
        dispatch({ type: BOARD_ACTIONS.CLEAR_SELECTION });
        return;
      }
      if (boardState.selectedSquare) {
        handleSkipMove(boardState.selectedSquare, square);
        return;
      }
      const idx = squareToIndices(square);
      const src = skipSourceRef.current;
      const hasPiece = idx && src && src[idx.row] && src[idx.row][idx.col] != null;
      if (hasPiece) {
        if (!canSelectPiece(square)) {
          onRestrictedMoveAttempt?.(square, 'select');
          Vibration.vibrate(100);
          return;
        }
        dispatch({ type: BOARD_ACTIONS.SELECT_SQUARE, square, validMoves: [] });
      }
      return;
    }

    const currentChess = chessRef.current;
    const currentTurn = currentChess.turn();
    const clickedPiece = currentChess.get(square);
    const selectedPiece = boardState.selectedSquare ? currentChess.get(boardState.selectedSquare) : null;

    if (boardState.selectedSquare === square) {
      dispatch({ type: BOARD_ACTIONS.CLEAR_SELECTION });
      return;
    }

    if (boardState.selectedSquare && selectedPiece) {
      if (clickedPiece && clickedPiece.color === currentTurn) {
        if (!canSelectPiece(square)) {
          onRestrictedMoveAttempt?.(square, 'select');
          Vibration.vibrate(100);
          return;
        }
        const moves = currentChess.moves({ square, verbose: true }).map(move => move.to);
        dispatch({ type: BOARD_ACTIONS.SELECT_SQUARE, square, validMoves: moves });
        return;
      }
      
      // Only offer promotion for an actually legal pawn push/capture to the
      // last rank; otherwise the overlay would appear for illegal targets and
      // handleMove would silently reject the chosen piece. (The drag path
      // already gates on validMoves — keep the two paths consistent.)
      const isLegalTarget = boardState.validMoves.includes(square);
      if (isLegalTarget && selectedPiece.type === 'p' &&
         ((selectedPiece.color === 'b' && boardState.selectedSquare[1] === '2' && square[1] === '1') ||
          (selectedPiece.color === 'w' && boardState.selectedSquare[1] === '7' && square[1] === '8'))) {
        dispatch({
          type: BOARD_ACTIONS.SHOW_PROMOTION,
          from: boardState.selectedSquare,
          to: square
        });
        return;
      }

      handleMove(boardState.selectedSquare, square);
      return;
    }

    if (clickedPiece && clickedPiece.color === currentTurn) {
      if (!canSelectPiece(square)) {
        onRestrictedMoveAttempt?.(square, 'select');
        Vibration.vibrate(100);
        return;
      }
      const moves = currentChess.moves({ square, verbose: true }).map(move => move.to);
      dispatch({ type: BOARD_ACTIONS.SELECT_SQUARE, square, validMoves: moves });
    } else {
      dispatch({ type: BOARD_ACTIONS.CLEAR_SELECTION });
    }
  }, [handleMove, handleSkipMove, canSelectPiece]);

  const onGestureEvent = useCallback(({ nativeEvent }, square) => {
    const { isLoading, readonly, currentSquareSize } = latestRef.current;
    if (isLoading || readonly || !currentSquareSize) return;
    if (!canSelectPiece(square)) return;

    panValuesRef.current[square] = {
      x: nativeEvent.translationX,
      y: nativeEvent.translationY
    };
  }, [canSelectPiece]);

  const onHandlerStateChange = useCallback(({ nativeEvent }, square) => {
    const {
      isLoading, readonly, blindfoldMode, onRestrictedMoveAttempt,
      perspective, currentSquareSize, boardState, skipMode
    } = latestRef.current;

    if (isLoading || readonly || !currentSquareSize || blindfoldMode) return;
    
    if (nativeEvent.state === State.BEGAN) {
      if (!canSelectPiece(square)) {
        onRestrictedMoveAttempt?.(square, 'drag');
        Vibration.vibrate(100);
        return;
      }
    }
    
    if (nativeEvent.state === State.END) {
      const col = parseInt(square.charCodeAt(0) - 97);
      const row = perspective === 'white' ? 8 - parseInt(square[1]) : parseInt(square[1]) - 1;
      
      const toCol = col + Math.round(nativeEvent.translationX / currentSquareSize);
      const toRow = row + Math.round(nativeEvent.translationY / currentSquareSize);

      panValuesRef.current[square] = { x: 0, y: 0 };

      if (toCol >= 0 && toCol < 8 && toRow >= 0 && toRow < 8) {
        const to = perspective === 'white'
          ? `${String.fromCharCode(97 + toCol)}${8 - toRow}`
          : `${String.fromCharCode(104 - toCol)}${toRow + 1}`;

        if (skipMode) {
          // No rules to validate against: any in-bounds drop is a move.
          if (to !== square) {
            Vibration.vibrate(50);
            handleSkipMove(square, to);
          }
        } else if (boardState.validMoves.includes(to)) {
          const currentChess = chessRef.current;
          const piece = currentChess.get(boardState.selectedSquare);
          if (piece?.type === 'p' && (toRow === 0 || toRow === 7)) {
            Vibration.vibrate(30);
            dispatch({ 
              type: BOARD_ACTIONS.SHOW_PROMOTION, 
              from: boardState.selectedSquare, 
              to 
            });
          } else {
            Vibration.vibrate(50);
            handleMove(boardState.selectedSquare, to);
          }
        } else {
          Vibration.vibrate(80);
        }
      } else {
        Vibration.vibrate(80);
      }
      dispatch({ type: BOARD_ACTIONS.CLEAR_SELECTION });
    }
  }, [handleMove, handleSkipMove, canSelectPiece]);

  const handlers = useMemo(() => ({
    onSquarePress,
    onGestureEvent: (square) => (event) => onGestureEvent(event, square),
    onHandlerStateChange: (square) => (event) => onHandlerStateChange(event, square)
  }), [onSquarePress, onGestureEvent, onHandlerStateChange]);

  const files = useMemo(() => 
    perspective === 'white' 
      ? ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] 
      : ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a']
  , [perspective]);
      
  const ranks = useMemo(() =>
    perspective === 'white'
      ? ['8', '7', '6', '5', '4', '3', '2', '1']
      : ['1', '2', '3', '4', '5', '6', '7', '8']
  , [perspective]);

  const bestMoveData = useMemo(() => {
    if (!bestMove || typeof bestMove !== 'string' || bestMove.length < 4) return null;
    const from = bestMove.slice(0, 2);
    const to = bestMove.slice(2, 4);
    if (!/^[a-h][1-8]$/.test(from) || !/^[a-h][1-8]$/.test(to)) return null;
    return { from, to };
  }, [bestMove]);

  const movingPiece = useMemo(() => {
    if (!bestMoveData) return null;
    try {
      const piece = chessRef.current?.get(bestMoveData.from);
      return piece ? piece.type : null;
    } catch {
      return null;
    }
  }, [bestMoveData]);

  // *** OPTIMIZED ARROWS RENDERING ***
  const renderedArrows = useMemo(() => {
    if (isLoading || !showArrows || currentSquareSize <= 0 || boardDimensionsRef.current.width <= 0) {
      return null;
    }

    const arrowComponents = [];

    // Render user arrows
    if (arrows?.length > 0) {
      arrows.forEach((arrow) => {
        // Use stable key based on arrow properties
        const key = `${arrow.from}-${arrow.to}-${arrow.color || 'default'}`;
        arrowComponents.push(
          <Arrow
            key={key}
            from={arrow.from}
            to={arrow.to}
            boardSize={boardDimensionsRef.current.width}
            perspective={perspective}
            piece={arrow.piece || null}
            opacity={arrow.opacity || 0.8}
            color={arrow.color || 'rgba(131, 169, 120, 0.8)'}
          />
        );
      });
    }

    // Render best move arrow
    if (bestMoveData) {
      arrowComponents.push(
        <Arrow
          key="best-move"
          from={bestMoveData.from}
          to={bestMoveData.to}
          boardSize={boardDimensionsRef.current.width}
          perspective={perspective}
          piece={movingPiece}
          opacity={0.8}
        />
      );
    }

    return arrowComponents.length > 0 ? arrowComponents : null;
  }, [isLoading, showArrows, currentSquareSize, arrows, bestMoveData, movingPiece, perspective]);

  return (
    <GestureHandlerRootView style={styles.container}>
      <View style={styles.chessboardWrapper}>
        <View style={styles.outerContainer}>
          <View style={styles.boardWithLabels}>
            <View style={styles.boardRowContainer}>
              {showCoordinates && (
                <View style={styles.rankLabelsWrapper}>
                  <View style={styles.rankLabels}>
                    {ranks.map((rank, index) => (
                      <View key={`rank-${index}`} style={styles.rankLabelItem}>
                        <Text style={[styles.coordinateText, { color: coordinateColor }]}>
                          {rank}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
              
              <View style={styles.boardWrapper}>
                <View 
                  style={[styles.boardContainer, boardFrameStyle]}
                  onLayout={handleBoardLayout}
                >
                  {/* A theme drawn as one picture rather than 64 squares. The
                      squares above it usually set transparent colours, so this
                      has to be the first child. */}
                  {!!activeBoardTheme.boardImage && (
                    <Image
                      source={activeBoardTheme.boardImage}
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                      pointerEvents="none"
                    />
                  )}
                  <View style={styles.board}>
                    {isLoading ? (
                      Array.from({ length: 8 }, (_, rowIndex) => (
                        <LoadingBoardRow
                          key={`loading-row-${rowIndex}`}
                          rowIndex={rowIndex}
                          perspective={perspective}
                          boardTheme={activeBoardTheme}
                          isDarkTheme={isDarkTheme}
                        />
                      ))
                    ) : (
                      boardArray.map((row, rowIndex) => (
                        <OptimizedBoardRow
                          key={`row-${rowIndex}`}
                          row={row}
                          rowIndex={rowIndex}
                          handlers={handlers}
                          boardState={boardState}
                          perspective={perspective}
                          circledSquares={circledSquares}
                          boardTheme={activeBoardTheme}
                          readonly={readonly}
                          highlightedSquares={highlightedSquares}
                          blindfoldMode={blindfoldMode}
                          hiddenSquares={hiddenSquares}
                          onBlindSelect={onBlindSelect}
                          pieceImages={activePieceSet.images}
                          pieceStyle={activePieceSet.style}
                        />
                      ))
                    )}

                    {renderedArrows}
                  </View>
                </View>
              </View>
            </View>
            
            {showCoordinates && (
              <View style={styles.fileLabelsRow}>
                <View style={styles.fileLabelsOffset} />
                <View style={styles.fileLabels}>
                  {files.map((file, index) => (
                    <View key={`file-${index}`} style={styles.fileLabelItem}>
                      <Text style={[styles.coordinateText, { color: coordinateColor }]}>
                        {file}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        </View>
      </View>
      
      {boardState.showPromotion && (
        <PromotionOverlay 
          onSelect={handlePromotionSelect} 
          color={chessRef.current?.turn() || 'w'}
          colors={colors}
          textColors={activeTextColors}
          backgroundColors={{ cardBackground: colors?.cardBackground || '#FFFFFF' }}
        />
      )}
    </GestureHandlerRootView>
  );
});

SmoothChessboard.displayName = 'SmoothChessboard';

const SmoothChessboardWrapper = React.memo(forwardRef((props, ref) => {
  // The default theme objects must keep a stable identity across renders:
  // they flow down to every memoized row and square, and a fresh object here
  // would defeat all of that memoization (64 square re-renders per render).
  return (
    <SmoothChessboard
      {...props}
      boardTheme={props.boardTheme || DEFAULT_BOARD_THEME}
      textColors={props.textColors || DEFAULT_TEXT_COLORS}
      ref={ref}
    />
  );
}));

SmoothChessboardWrapper.displayName = 'Chessboard';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // RTL-safety: the chessboard is pinned to LTR so that a host app forcing
    // global RTL (e.g. I18nManager.forceRTL(true) for Arabic/Hebrew locales)
    // cannot mirror the board. File order (a–h), rank order (1–8) and the
    // absolute overlays (highlights, last move, arrows, promotion) are dictated
    // by the rules of chess and by the `perspective` prop only — never by locale.
    // `direction` cascades to children in Yoga, so this single pin on the
    // top-most widget container covers the grid, coordinate labels and every
    // absolutely-positioned overlay. In an LTR app this is a no-op.
    direction: 'ltr',
  },
  chessboardWrapper: {
    flex: 1,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outerContainer: {
    width: '100%',
    maxWidth: '100%',
    aspectRatio: 1,
  },
  boardWithLabels: {
    flex: 1,
    width: '100%',
  },
  boardRowContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  rankLabelsWrapper: {
    width: 24,
    paddingRight: 4,
  },
  rankLabels: {
    flex: 1,
    flexDirection: 'column',
  },
  rankLabelItem: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  boardWrapper: {
    flex: 1,
  },
  boardContainer: {
    flex: 1,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  board: {
    flex: 1,
    flexDirection: 'column',
    position: 'relative',
  },
  boardRow: {
    flex: 1,
    flexDirection: 'row',
  },
  fileLabelsRow: {
    height: 24,
    flexDirection: 'row',
    marginTop: 4,
  },
  fileLabelsOffset: {
    width: 24,
  },
  fileLabels: {
    flex: 1,
    flexDirection: 'row',
  },
  fileLabelItem: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coordinateText: {
    fontSize: RFValue(12),
    fontWeight: '600',
  },
});

export default SmoothChessboardWrapper;