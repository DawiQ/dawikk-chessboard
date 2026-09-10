import {
  chessboardThemes,
  DEFAULT_BOARD_THEME,
  THEME_TIER,
  defineBoardTheme,
  registerBoardTheme,
  registerBoardThemes,
  unregisterBoardTheme,
  getBoardThemeCatalog,
  resolveBoardTheme,
  isValidTheme,
} from '../src/chessboardColors';

const cleanup = [];
afterEach(() => {
  while (cleanup.length) unregisterBoardTheme(cleanup.pop());
});
const add = (def) => {
  const out = registerBoardTheme(def);
  if (out) cleanup.push(out.key);
  return out;
};

describe('defineBoardTheme', () => {
  test('a theme extending a bundled one inherits its colours', () => {
    const def = defineBoardTheme({ key: 'walnut', extends: 'wood', name: 'Walnut' });
    expect(def.light).toBe(chessboardThemes.wood.light);
    expect(def.dark).toBe(chessboardThemes.wood.dark);
    expect(def.name).toBe('Walnut');
  });

  test('surface fields survive normalisation', () => {
    const def = defineBoardTheme({
      key: 'walnut',
      extends: 'wood',
      lightTexture: 'tex-light',
      darkTexture: 'tex-dark',
      textureOpacity: 0.6,
      borderColor: '#3a2a18',
      borderWidth: 6,
      coordinateColor: '#e8d9c0',
      pieceShadow: true,
    });
    expect(def.lightTexture).toBe('tex-light');
    expect(def.darkTexture).toBe('tex-dark');
    expect(def.textureOpacity).toBe(0.6);
    expect(def.borderWidth).toBe(6);
    expect(def.coordinateColor).toBe('#e8d9c0');
    expect(def.pieceShadow).toBe(true);
  });

  test('key falls back to apiKey, which the bundled themes carry', () => {
    expect(defineBoardTheme({ ...chessboardThemes.green }).key).toBe('green');
  });

  test('an unknown tier falls back to free rather than locking the theme', () => {
    expect(defineBoardTheme({ key: 'x', extends: 'green', tier: 'gold' }).tier)
      .toBe(THEME_TIER.FREE);
  });

  test('returns null on an incomplete theme rather than throwing', () => {
    expect(defineBoardTheme({ key: 'x' })).toBeNull();            // no colours
    expect(defineBoardTheme({ extends: 'green' })).toBeNull();    // no key
    expect(defineBoardTheme(null)).toBeNull();
  });
});

describe('registry', () => {
  test('every bundled theme is in the catalogue as free', () => {
    const catalogue = getBoardThemeCatalog();
    for (const key of Object.keys(chessboardThemes)) {
      const found = catalogue.find((t) => t.key === key);
      expect(found).toBeDefined();
      expect(found.tier).toBe(THEME_TIER.FREE);
    }
  });

  test('a registered paid theme shows up under its tier', () => {
    add({ key: 'walnut', extends: 'wood', tier: THEME_TIER.PRO });
    expect(getBoardThemeCatalog({ tier: THEME_TIER.PRO }).map((t) => t.key)).toEqual(['walnut']);
  });

  test('registering twice replaces rather than duplicates', () => {
    add({ key: 'walnut', extends: 'wood', name: 'One' });
    registerBoardTheme({ key: 'walnut', extends: 'wood', name: 'Two' });
    expect(getBoardThemeCatalog().filter((t) => t.key === 'walnut')).toHaveLength(1);
    expect(resolveBoardTheme('walnut').name).toBe('Two');
  });

  test('registerBoardThemes returns only the accepted ones', () => {
    const out = registerBoardThemes([
      { key: 'a', extends: 'green' },
      { key: 'b' },
    ]);
    cleanup.push('a');
    expect(out.map((t) => t.key)).toEqual(['a']);
  });

  test('a bundled theme cannot be unregistered', () => {
    expect(unregisterBoardTheme('green')).toBe(false);
    expect(resolveBoardTheme('green').key).toBe('green');
  });
});

describe('resolveBoardTheme', () => {
  test('null is the default theme', () => {
    expect(resolveBoardTheme(null)).toBe(DEFAULT_BOARD_THEME);
  });

  test('an unknown key falls back to the default, never to nothing', () => {
    expect(resolveBoardTheme('nope')).toBe(DEFAULT_BOARD_THEME);
  });

  test('a complete theme object passes through untouched', () => {
    const custom = { ...chessboardThemes.blue, light: '#ffffff' };
    expect(resolveBoardTheme(custom)).toBe(custom);
  });

  test('an incomplete object falls back rather than rendering half a board', () => {
    expect(isValidTheme({ light: '#fff' })).toBe(false);
    expect(resolveBoardTheme({ light: '#fff' })).toBe(DEFAULT_BOARD_THEME);
  });
});
