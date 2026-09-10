import React, { memo, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, StyleSheet, Image, Pressable, Animated } from 'react-native';
import { PanGestureHandler } from 'react-native-gesture-handler';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { DEFAULT_BOARD_THEME } from '../chessboardColors';
import { DEFAULT_PIECE_SET, DEFAULT_PIECE_STYLE } from '../pieceSets';

// *** PIECE IMAGES ***
// The twelve requires used to live here, which made the pieces the one part of
// the board a host app could not change. They are the bundled set in
// ../pieceSets.js now, and the resolved set arrives as a prop — see Chessboard's
// `pieceSet`. This constant is only the fallback for a Square rendered without
// one (a host app calling <Square /> directly still works unchanged).
const PIECES = DEFAULT_PIECE_SET.images;

// *** TOKEN COMPONENT FOR BLINDFOLD MODE ***
const TokenComponent = memo(() => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View 
      style={[
        styles.tokenContainer,
        { transform: [{ scale: pulseAnim }] }
      ]}
    >
      <View style={styles.tokenOuter}>
        <View style={styles.tokenInner}>
          <MaterialCommunityIcons 
            name="help" 
            size={20} 
            color="#666666" 
          />
        </View>
      </View>
    </Animated.View>
  );
});

TokenComponent.displayName = 'TokenComponent';

// *** OPTIMIZED ANIMATED HINT - Reduced re-renders ***
const AnimatedHint = memo(({ boardTheme, isBlack }) => {
  const animRefs = useRef({
    pulse: new Animated.Value(0),
    glow: new Animated.Value(0),
    scale: new Animated.Value(1)
  }).current;

  useEffect(() => {
    // Create all animations once
    const animations = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(animRefs.pulse, {
            toValue: 1,
            duration: 600,
            useNativeDriver: false,
          }),
          Animated.timing(animRefs.pulse, {
            toValue: 0,
            duration: 600,
            useNativeDriver: false,
          }),
        ])
      ),
      Animated.loop(
        Animated.sequence([
          // The glow value only drives opacity on its own node, so it can run
          // on the native driver and stay off the JS thread. The pulse value
          // stays JS-driven: border color/width are not native-animatable.
          Animated.timing(animRefs.glow, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(animRefs.glow, {
            toValue: 0.2,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(animRefs.scale, {
            toValue: 1.02,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(animRefs.scale, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      )
    ];

    animations.forEach(anim => anim.start());

    return () => {
      animations.forEach(anim => anim.stop());
    };
  }, []); // Empty deps - animations never change

  // Memoize interpolations
  const { borderColor, glowOpacity, borderWidth } = useMemo(() => ({
    borderColor: animRefs.pulse.interpolate({
      inputRange: [0, 1],
      outputRange: [
        boardTheme?.hintBorder || DEFAULT_BOARD_THEME.hintBorder,
        '#FFFFFF'
      ],
    }),
    glowOpacity: animRefs.glow.interpolate({
      inputRange: [0, 1],
      outputRange: [0.2, 0.8],
    }),
    borderWidth: animRefs.pulse.interpolate({
      inputRange: [0, 1],
      outputRange: [2, 4],
    })
  }), [boardTheme]);

  return (
    <>
      <Animated.View
        style={[
          styles.overlay,
          {
            backgroundColor: boardTheme?.hintGlow || DEFAULT_BOARD_THEME.hintGlow,
            opacity: glowOpacity,
            borderRadius: 8,
            zIndex: 8,
          }
        ]}
      />
      
      <Animated.View
        style={[
          styles.overlay,
          {
            transform: [{ scale: animRefs.scale }],
            zIndex: 10,
          }
        ]}
      >
        <Animated.View
          style={[
            styles.overlay,
            {
              borderColor: borderColor,
              borderWidth: borderWidth,
              borderRadius: 4,
              backgroundColor: 'transparent',
            }
          ]}
        />
      </Animated.View>
      
      <Animated.View 
        style={[
          styles.hintIndicator,
          {
            transform: [{ scale: animRefs.scale }],
          }
        ]}
      >
        <MaterialCommunityIcons 
          name="lightbulb" 
          size={16} 
          color={boardTheme?.hintBorder || DEFAULT_BOARD_THEME.hintBorder}
        />
      </Animated.View>
    </>
  );
});

AnimatedHint.displayName = 'AnimatedHint';

// *** OPTIMIZED CIRCLE INDICATOR ***
const CircleIndicator = memo(() => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View 
      style={[
        styles.circleIndicator,
        { transform: [{ scale: scaleAnim }] }
      ]}
      pointerEvents="none"
    >
      <View style={styles.circleOuter}>
        <View style={styles.circleInner} />
      </View>
    </Animated.View>
  );
});

CircleIndicator.displayName = 'CircleIndicator';

// *** STATIC PIECE IMAGE COMPONENT ***
const PieceImage = memo(({ pieceType, images = PIECES, pieceStyle = DEFAULT_PIECE_STYLE }) => {
  // Falls back to the bundled art per PIECE, not per set: a custom set missing
  // one glyph renders eleven of its own pieces and one classic one, which is
  // visibly wrong on purpose. An invisible piece is not.
  const pieceSource = images?.[pieceType] || PIECES[pieceType];
  if (!pieceSource) return null;

  const size = `${Math.round((pieceStyle?.scale ?? DEFAULT_PIECE_STYLE.scale) * 100)}%`;

  return (
    <Image
      style={[
        styles.pieceImage,
        { width: size, height: size },
        pieceStyle?.shadow && styles.pieceShadow,
        pieceStyle?.tint ? { tintColor: pieceStyle.tint } : null,
      ]}
      source={pieceSource}
      resizeMode="contain"
    />
  );
});

PieceImage.displayName = 'PieceImage';

// *** PIECE COMPONENT - Optimized ***
const PieceComponent = memo(({
  piece, onGestureEvent, onHandlerStateChange, onPress, readonly, images, pieceStyle,
}) => {
  const pieceType = `${piece.color}${piece.type.toLowerCase()}`;

  if (readonly) {
    return (
      <View style={styles.pieceContainer}>
        <PieceImage pieceType={pieceType} images={images} pieceStyle={pieceStyle} />
      </View>
    );
  }

  return (
    <PanGestureHandler
      onGestureEvent={onGestureEvent}
      onHandlerStateChange={onHandlerStateChange}
      onActivated={onPress}
    >
      <View style={styles.pieceContainer}>
        <PieceImage pieceType={pieceType} images={images} pieceStyle={pieceStyle} />
      </View>
    </PanGestureHandler>
  );
});

PieceComponent.displayName = 'PieceComponent';

// *** MAIN SQUARE COMPONENT - UPDATED with selective hiding ***
const Square = memo(({ 
  piece, 
  row, 
  col, 
  square, 
  isHighlighted, 
  isMovePossible, 
  onSquarePress, 
  onGestureEvent, 
  onHandlerStateChange,
  isLastMoveFrom, 
  isLastMoveTo,
  isHintSquare = false,
  isCircled = false,
  readonly = false,
  boardTheme = null,

  // *** UPDATED PROPS ***
  customHighlightColor = null, // Custom highlight color for this square
  showToken = false, // Show token instead of piece (blindfold mode)
  onBlindSelect = null, // Callback for blind square selection

  // *** PIECE SET *** resolved by Chessboard; see ../pieceSets.js
  pieceImages = null,
  pieceStyle = null,
}) => {

  const activeTheme = boardTheme || DEFAULT_BOARD_THEME;
  const isBlack = (row + col) % 2 !== 0;

  // A shadow set on the theme applies to every set that has not asked for one
  // itself, so "wood board, pieces lifted off it" is a theme decision and does
  // not need a matching piece set.
  const activePieceStyle = useMemo(() => {
    const base = pieceStyle || DEFAULT_PIECE_STYLE;
    if (activeTheme.pieceShadow && !base.shadow) return { ...base, shadow: true };
    return base;
  }, [pieceStyle, activeTheme.pieceShadow]);

  // The material overlay: an image drawn over the square's flat colour. This is
  // what a paid "marble" or "walnut" theme actually is — the colours below stay
  // as the fallback for the moment before the texture decodes.
  const texture = isBlack ? activeTheme.darkTexture : activeTheme.lightTexture;

  // *** UPDATED: Check if this square should be hidden ***
  // Only show token if there's actually a piece AND it should be hidden
  const shouldShowToken = showToken && piece !== null;

  // *** OPTIMIZED BACKGROUND COLOR ***
  const backgroundColor = useMemo(() => {
    // NEW: Check for custom highlight first
    if (customHighlightColor) {
      return customHighlightColor;
    }
    
    const normalColor = isBlack ? activeTheme.dark : activeTheme.light;
    
    if (isHintSquare && activeTheme.hintLightBg && activeTheme.hintDarkBg) {
      return isBlack ? activeTheme.hintDarkBg : activeTheme.hintLightBg;
    }
    
    return normalColor;
  }, [isBlack, activeTheme, isHintSquare, customHighlightColor]);

  // *** OVERLAY STYLES ***
  // Plain per-square memoization keyed on the theme: recomputes only when this
  // square re-renders with new state, which is exactly when the styles change.
  const overlayStyles = useMemo(() => ({
    highlight: isHighlighted && !readonly ? {
      backgroundColor: activeTheme.highlighted,
    } : null,
    lastMoveFrom: isLastMoveFrom ? {
      backgroundColor: activeTheme.moveFrom,
      opacity: 0.7,
    } : null,
    lastMoveTo: isLastMoveTo ? {
      backgroundColor: activeTheme.moveTo,
      opacity: 0.4,
    } : null,
    dot: isMovePossible && !readonly ? {
      width: '30%',
      height: '30%',
      borderRadius: 100,
      backgroundColor: activeTheme.dot || 'rgba(0, 0, 0, 0.5)',
    } : null,
  }), [activeTheme, isHighlighted, isLastMoveFrom, isLastMoveTo, isMovePossible, readonly]);

  // *** STABLE CALLBACKS ***
  const handlePress = useCallback(() => {
    // NEW: If in blind mode with callback, use that for squares with pieces
    if (shouldShowToken && onBlindSelect) {
      onBlindSelect(square);
      return;
    }
    
    if (!readonly) {
      onSquarePress(square);
    }
  }, [onSquarePress, square, readonly, shouldShowToken, onBlindSelect]);

  const handleGestureEvent = useMemo(() => 
    onGestureEvent(square), 
    [onGestureEvent, square]
  );

  const handleHandlerStateChange = useMemo(() => 
    onHandlerStateChange(square), 
    [onHandlerStateChange, square]
  );

  // *** OPTIMIZED RENDER ***
  const SquareWrapper = readonly ? View : Pressable;
  const wrapperProps = readonly ? {} : { onPress: handlePress };

  return (
    <SquareWrapper 
      {...wrapperProps}
      style={[
        styles.square,
        { backgroundColor }
      ]}
    >
      {/* Material overlay, under every state overlay so a highlight still reads. */}
      {!!texture && !customHighlightColor && (
        <Image
          source={texture}
          style={[
            styles.overlay,
            { zIndex: 0, opacity: activeTheme.textureOpacity ?? 1 },
          ]}
          resizeMode="cover"
          pointerEvents="none"
        />
      )}

      {/* Only render overlays if they exist */}
      {overlayStyles.lastMoveFrom && (
        <View style={[styles.overlay, overlayStyles.lastMoveFrom]} />
      )}
      {overlayStyles.lastMoveTo && (
        <View style={[styles.overlay, overlayStyles.lastMoveTo]} />
      )}
      {overlayStyles.highlight && (
        <View style={[styles.overlay, overlayStyles.highlight]} />
      )}
      
      {/* UPDATED: Render token only for squares with pieces, otherwise show piece normally */}
      {shouldShowToken ? (
        <TokenComponent />
      ) : (
        piece && (
          <PieceComponent
            piece={piece}
            onGestureEvent={handleGestureEvent}
            onHandlerStateChange={handleHandlerStateChange}
            onPress={handlePress}
            readonly={readonly}
            images={pieceImages}
            pieceStyle={activePieceStyle}
          />
        )
      )}
      
      {/* Circle indicator */}
      {isCircled && piece && <CircleIndicator />}
      
      {/* Hint indicator */}
      {isHintSquare && (
        <AnimatedHint 
          boardTheme={activeTheme} 
          isBlack={isBlack}
        />
      )}
      
      {/* Move dot */}
      {overlayStyles.dot && (
        <View style={styles.dotContainer}>
          <View style={overlayStyles.dot} />
        </View>
      )}
    </SquareWrapper>
  );
}, (prevProps, nextProps) => {
  // Optimized comparison - check only what really matters
  
  // Quick check for piece changes
  if (prevProps.piece !== nextProps.piece) {
    if (!prevProps.piece && !nextProps.piece) return true;
    if (!prevProps.piece || !nextProps.piece) return false;
    if (prevProps.piece.type !== nextProps.piece.type || 
        prevProps.piece.color !== nextProps.piece.color) return false;
  }

  // Check visual state changes
  if (
    prevProps.isHighlighted !== nextProps.isHighlighted ||
    prevProps.isMovePossible !== nextProps.isMovePossible ||
    prevProps.isLastMoveFrom !== nextProps.isLastMoveFrom ||
    prevProps.isLastMoveTo !== nextProps.isLastMoveTo ||
    prevProps.isHintSquare !== nextProps.isHintSquare ||
    prevProps.isCircled !== nextProps.isCircled ||
    prevProps.customHighlightColor !== nextProps.customHighlightColor ||
    prevProps.showToken !== nextProps.showToken // UPDATED
  ) {
    return false;
  }

  // Check structural changes
  if (
    prevProps.row !== nextProps.row ||
    prevProps.col !== nextProps.col ||
    prevProps.square !== nextProps.square ||
    prevProps.readonly !== nextProps.readonly ||
    prevProps.boardTheme !== nextProps.boardTheme ||
    // Both are resolved once per <Chessboard /> render and passed down by
    // identity, so this is a pointer compare — but without it, switching piece
    // set repaints nothing until some other prop happens to change.
    prevProps.pieceImages !== nextProps.pieceImages ||
    prevProps.pieceStyle !== nextProps.pieceStyle
  ) {
    return false;
  }

  // Check callback changes (these should be stable but check anyway)
  if (
    prevProps.onSquarePress !== nextProps.onSquarePress ||
    prevProps.onGestureEvent !== nextProps.onGestureEvent ||
    prevProps.onHandlerStateChange !== nextProps.onHandlerStateChange ||
    prevProps.onBlindSelect !== nextProps.onBlindSelect
  ) {
    return false;
  }

  return true;
});

Square.displayName = 'Square';

// *** STYLES ***
const styles = StyleSheet.create({
  square: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  pieceContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  pieceImage: {
    width: '85%',
    height: '85%',
  },
  pieceShadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 4,
  },
  dotContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 3,
  },
  hintIndicator: {
    position: 'absolute',
    top: '5%',
    right: '5%',
    zIndex: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 100,
    width: '25%',
    aspectRatio: 1,
    maxWidth: 24,
    maxHeight: 24,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(255, 107, 53, 0.3)',
  },
  circleIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 11,
  },
  circleOuter: {
    width: '90%',
    height: '90%',
    borderRadius: 200,
    borderWidth: 3,
    borderColor: '#00E676',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 230, 118, 0.15)',
  },
  circleInner: {
    width: '85%',
    height: '85%',
    borderRadius: 200,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 230, 118, 0.5)',
    backgroundColor: 'rgba(0, 230, 118, 0.05)',
  },
  
  // *** TOKEN STYLES ***
  tokenContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  tokenOuter: {
    width: '70%',
    height: '70%',
    borderRadius: 200,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#BDBDBD',
  },
  tokenInner: {
    width: '80%',
    height: '80%',
    borderRadius: 200,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
});

export default Square;