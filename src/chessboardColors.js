// chessboardColors.js - Beautiful chessboard themes with enhanced hint system

// Canonical default board theme (the "green" board). Single source of truth
// imported by the Chessboard and Square components so the default colors are
// defined exactly once. Its object identity is stable across renders, which
// the components rely on for memoization.
export const DEFAULT_BOARD_THEME = {
  light: '#EEEED2',
  dark: '#769656',
  highlighted: '#ffeb3b',
  moveFrom: 'rgba(118, 150, 86, 1)',
  moveTo: 'rgba(81, 107, 56, 1)',
  dot: 'rgba(0, 0, 0, 0.5)',
  hintBorder: '#FF7F50',
  hintGlow: 'rgba(255, 127, 80, 0.7)',
  hintLightBg: '#FFEFD5',
  hintDarkBg: '#FF8C69'
};

export const chessboardThemes = {
    default: {
      apiKey: 'default',
      name: 'Default',
      dark: '#5A5449',
      light: '#958C7B',
      highlighted: '#ffeb3b',
      moveFrom: 'rgba(206, 147, 103, 1)',
      moveTo: 'rgba(206, 147, 103, 1)',
      dot: 'rgba(0, 0, 0, 0.5)',
      
      // ✨ Enhanced hint colors - distinctive orange-red theme
      hintBorder: '#FF6B35',           // Orange-red border
      hintLightBg: '#FFE5D9',          // Light peach background
      hintDarkBg: '#D45087',           // Pink-purple dark background
      hintGlow: 'rgba(255, 107, 53, 0.6)' // Orange glow effect
    },
    
    classic: {
      apiKey: 'classic',
      name: 'Classic',
      dark: '#B58863',
      light: '#F0D9B5',
      highlighted: '#ffeb3b',
      moveFrom: 'rgba(181, 136, 99, 1)',
      moveTo: 'rgba(140, 98, 57, 1)',
      dot: 'rgba(0, 0, 0, 0.5)',
      
      // ✨ Classic theme: Warm brown-gold hints
      hintBorder: '#FF8C00',           // Dark orange border
      hintLightBg: '#FFF8DC',          // Cornsilk light background
      hintDarkBg: '#CD853F',           // Peru - warm brown
      hintGlow: 'rgba(255, 140, 0, 0.7)'
    },
    
    blue: {
      apiKey: 'blue',
      name: 'Blue',
      dark: '#4B7399',
      light: '#EAE9D2',
      highlighted: '#ffeb3b',
      moveFrom: 'rgba(100, 149, 237, 1)',
      moveTo: 'rgba(65, 105, 225, 1)',
      dot: 'rgba(0, 0, 0, 0.5)',
      
      // ✨ Blue theme: Contrasting warm hints on cool background
      hintBorder: '#FF4500',           // OrangeRed - strong contrast with blue
      hintLightBg: '#FFE4B5',          // Moccasin - warm light
      hintDarkBg: '#FF6347',           // Tomato - warm dark
      hintGlow: 'rgba(255, 69, 0, 0.8)'
    },
    
    green: {
      apiKey: 'green',
      name: 'Green',
      dark: '#769656',
      light: '#EEEED2',
      highlighted: '#ffeb3b',
      moveFrom: 'rgba(118, 150, 86, 1)',
      moveTo: 'rgba(81, 107, 56, 1)',
      dot: 'rgba(0, 0, 0, 0.5)',
      
      // ✨ Green theme: Warm orange hints - complementary to green
      hintBorder: '#FF7F50',           // Coral - perfect contrast with green
      hintLightBg: '#FFEFD5',          // PapayaWhip - subtle light
      hintDarkBg: '#FF8C69',           // Salmon - warm dark
      hintGlow: 'rgba(255, 127, 80, 0.7)'
    },
    
    purple: {
      apiKey: 'purple',
      name: 'Purple',
      dark: '#8B63B5',
      light: '#D0B5F0',
      highlighted: '#6A3AAA',
      moveFrom: 'rgba(139, 99, 181, 1)',
      moveTo: 'rgba(106, 58, 170, 1)',
      dot: 'rgba(0, 0, 0, 0.5)',
      
      // ✨ Purple theme: Gold-yellow hints - complementary to purple
      hintBorder: '#FFD700',           // Gold - classic contrast with purple
      hintLightBg: '#FFFACD',          // LemonChiffon - light golden
      hintDarkBg: '#DAA520',           // GoldenRod - dark golden
      hintGlow: 'rgba(255, 215, 0, 0.8)'
    },
    
    // ✨ New theme: Dark mode
    dark: {
      apiKey: 'dark',
      name: 'Dark',
      dark: '#2c2c2c',
      light: '#4a4a4a',
      highlighted: '#ffff00',
      moveFrom: 'rgba(100, 100, 100, 1)',
      moveTo: 'rgba(120, 120, 120, 1)',
      dot: 'rgba(255, 255, 255, 0.5)',
      
      // ✨ Dark theme: Bright hints for visibility
      hintBorder: '#FF6B35',           // Bright orange for visibility
      hintLightBg: '#666666',          // Lighter gray
      hintDarkBg: '#444444',           // Darker gray with hint
      hintGlow: 'rgba(255, 107, 53, 0.9)'
    },
    
    // ✨ New theme: Wood
    wood: {
      apiKey: 'wood',
      name: 'Wood',
      dark: '#8B4513',   // SaddleBrown
      light: '#DEB887',  // BurlyWood
      highlighted: '#ffeb3b',
      moveFrom: 'rgba(139, 69, 19, 0.8)',
      moveTo: 'rgba(160, 82, 45, 0.8)',
      dot: 'rgba(0, 0, 0, 0.5)',
      
      // ✨ Wood theme: Natural green hints
      hintBorder: '#228B22',           // ForestGreen
      hintLightBg: '#F0FFF0',          // Honeydew - light green
      hintDarkBg: '#32CD32',           // LimeGreen - vibrant green
      hintGlow: 'rgba(34, 139, 34, 0.7)'
    }
  };
  
  // Helper function to get theme by name
  export const getChessboardTheme = (themeName = 'green') => {
    return chessboardThemes[themeName] || chessboardThemes.green;
  };
  
  // Get all available theme names
  export const getAvailableThemes = () => {
    return Object.keys(chessboardThemes);
  };
  
  // Validate theme object
  export const isValidTheme = (theme) => {
    const requiredKeys = ['light', 'dark', 'highlighted', 'moveFrom', 'moveTo', 'dot'];
    return theme && typeof theme === 'object' && 
           requiredKeys.every(key => typeof theme[key] === 'string');
  };
  
  // Create custom theme with fallbacks
  export const createCustomTheme = (customTheme = {}, baseName = 'green') => {
    const baseTheme = chessboardThemes[baseName] || chessboardThemes.green;
    return { ...baseTheme, ...customTheme };
  };
  
  // Theme categories for UI selection
  export const themeCategories = {
    classic: ['default', 'classic', 'wood'],
    modern: ['green', 'blue', 'purple'], 
    special: ['dark']
  };
  
  // Color contrast ratios for accessibility
  export const getThemeAccessibility = (themeName) => {
    const theme = chessboardThemes[themeName];
    if (!theme) return null;
    
    return {
      name: theme.name,
      hasHighContrast: theme.name === 'classic' || theme.name === 'dark',
      hintVisibility: theme.name === 'green' ? 'high' : 'medium',
      recommended: theme.name === 'green' || theme.name === 'classic'
    };
  };
  
  export default chessboardThemes;
  // ==========================================================================
  // BOARD THEME REGISTRY — themes as a catalogue a host app can sell
  //
  // `chessboardThemes` above is the bundled set and stays exactly what it was.
  // What is new is that a host app can add its own themes at runtime, tag each
  // one with a tier ('free' | 'ad' | 'pro'), and read one catalogue that drives
  // both the board and the store screen. Before this, adding a paid theme meant
  // maintaining a parallel table in the app and hoping the two stayed in sync —
  // which is exactly how a paid theme ends up rendering as the default.
  //
  // Surface fields (all optional, all ignored by themes that do not set them):
  //
  //   lightTexture / darkTexture  image source drawn over the square colour.
  //                               This is what makes wood, marble and slate look
  //                               like materials instead of two flat browns, and
  //                               it is the single biggest visual upgrade a paid
  //                               theme can offer.
  //   textureOpacity              0..1, default 1.
  //   boardImage                  one image behind the whole 8x8 grid, for
  //                               themes drawn as a single picture. Squares then
  //                               usually set their colours to transparent.
  //   borderColor / borderWidth / borderRadius   the frame around the board.
  //   coordinateColor             overrides the coordinate label colour, which
  //                               otherwise comes from `textColors.subtitleText`
  //                               and is unreadable on a dark wood frame.
  //   pieceShadow                 true to drop a soft shadow under every piece.
  // ==========================================================================

  /** Tiers, mirrored from pieceSets.js so a caller can import either. */
  export const THEME_TIER = { FREE: 'free', AD: 'ad', PRO: 'pro' };

  const THEME_TIERS = new Set(Object.values(THEME_TIER));

  /** Fields that describe the board's surface rather than its colours. */
  export const SURFACE_KEYS = [
    'lightTexture', 'darkTexture', 'textureOpacity', 'boardImage',
    'borderColor', 'borderWidth', 'borderRadius', 'coordinateColor', 'pieceShadow',
  ];

  /**
   * Normalise a theme definition. Returns null when it could not render — a bad
   * entry in a host app's catalogue must cost that entry, not the board.
   */
  export const defineBoardTheme = (def) => {
    const key = typeof def?.key === 'string' ? def.key.trim() : (
      typeof def?.apiKey === 'string' ? def.apiKey.trim() : ''
    );
    if (!key) return null;

    const base = chessboardThemes[def?.extends] || {};
    const merged = { ...base, ...def };
    if (!isValidTheme(merged)) return null;

    const surface = {};
    for (const k of SURFACE_KEYS) {
      if (merged[k] !== undefined) surface[k] = merged[k];
    }

    return {
      ...merged,
      ...surface,
      key,
      apiKey: key,
      name: typeof merged.name === 'string' && merged.name.trim() ? merged.name.trim() : key,
      tier: THEME_TIERS.has(def?.tier) ? def.tier : THEME_TIER.FREE,
      meta: def?.meta && typeof def.meta === 'object' ? def.meta : {},
    };
  };

  const themeRegistry = new Map(
    Object.entries(chessboardThemes)
      .map(([key, theme]) => [key, defineBoardTheme({ ...theme, key, tier: THEME_TIER.FREE })])
      .filter(([, theme]) => theme !== null)
  );

  /** Add (or replace) a theme. Idempotent. Returns the stored definition or null. */
  export const registerBoardTheme = (def) => {
    const normalized = defineBoardTheme(def);
    if (!normalized) return null;
    themeRegistry.set(normalized.key, normalized);
    return normalized;
  };

  /** Register several at once; returns the ones that were accepted. */
  export const registerBoardThemes = (defs) =>
    (Array.isArray(defs) ? defs : []).map(registerBoardTheme).filter(Boolean);

  /** Remove a registered theme. A bundled one cannot be removed. */
  export const unregisterBoardTheme = (key) => {
    if (Object.prototype.hasOwnProperty.call(chessboardThemes, key)) return false;
    return themeRegistry.delete(key);
  };

  /**
   * The whole catalogue, for a store screen.
   * @param {{tier?: string}} [opts]
   */
  export const getBoardThemeCatalog = ({ tier = null } = {}) => {
    const all = [...themeRegistry.values()];
    return tier ? all.filter((t) => t.tier === tier) : all;
  };

  /**
   * Resolve whatever was passed as `boardTheme` into something renderable:
   * a registered key, a definition object, or null for the default.
   *
   * An unknown key falls back to the default rather than to nothing — a player
   * whose paid theme failed to load should see a board, not a blank square grid.
   */
  export const resolveBoardTheme = (value) => {
    if (value == null) return DEFAULT_BOARD_THEME;
    if (typeof value === 'string') return themeRegistry.get(value) || DEFAULT_BOARD_THEME;
    if (typeof value === 'object' && isValidTheme(value)) return value;
    return DEFAULT_BOARD_THEME;
  };
