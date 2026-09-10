import {
  PIECE_KEYS,
  TIER,
  DEFAULT_PIECE_SET,
  DEFAULT_PIECE_SET_KEY,
  DEFAULT_PIECE_STYLE,
  isValidPieceImages,
  definePieceSet,
  registerPieceSet,
  registerPieceSets,
  unregisterPieceSet,
  getPieceSet,
  getAvailablePieceSets,
  resolvePieceSet,
} from '../src/pieceSets';

const images = () =>
  PIECE_KEYS.reduce((acc, k) => ({ ...acc, [k]: `img-${k}` }), {});

// The registry is module state, so anything a test adds it also removes.
const cleanup = [];
afterEach(() => {
  while (cleanup.length) unregisterPieceSet(cleanup.pop());
});
const add = (def) => {
  const out = registerPieceSet(def);
  if (out) cleanup.push(out.key);
  return out;
};

describe('isValidPieceImages', () => {
  test('accepts a complete map', () => {
    expect(isValidPieceImages(images())).toBe(true);
  });

  test('rejects a map missing one glyph', () => {
    const partial = images();
    delete partial.bn;
    expect(isValidPieceImages(partial)).toBe(false);
  });

  test('rejects a null glyph, not just a missing key', () => {
    expect(isValidPieceImages({ ...images(), wq: null })).toBe(false);
  });

  test('rejects non-objects', () => {
    expect(isValidPieceImages(null)).toBe(false);
    expect(isValidPieceImages('marble')).toBe(false);
  });
});

describe('definePieceSet', () => {
  test('fills in name, tier and style', () => {
    const def = definePieceSet({ key: 'marble', images: images() });
    expect(def.name).toBe('marble');
    expect(def.tier).toBe(TIER.FREE);
    expect(def.style).toEqual(DEFAULT_PIECE_STYLE);
    expect(def.meta).toEqual({});
  });

  test('keeps only the twelve known keys', () => {
    const def = definePieceSet({ key: 'x', images: { ...images(), zz: 'junk' } });
    expect(Object.keys(def.images).sort()).toEqual([...PIECE_KEYS].sort());
  });

  test('an unknown tier falls back to free rather than locking the set', () => {
    expect(definePieceSet({ key: 'x', images: images(), tier: 'gold' }).tier).toBe(TIER.FREE);
  });

  test('style overrides merge over the defaults', () => {
    const def = definePieceSet({ key: 'x', images: images(), style: { scale: 0.95 } });
    expect(def.style).toEqual({ ...DEFAULT_PIECE_STYLE, scale: 0.95 });
  });

  test('returns null rather than throwing on a broken definition', () => {
    expect(definePieceSet({ images: images() })).toBeNull();       // no key
    expect(definePieceSet({ key: '  ', images: images() })).toBeNull();
    expect(definePieceSet({ key: 'x', images: { wk: 1 } })).toBeNull();
    expect(definePieceSet(null)).toBeNull();
  });
});

describe('registry', () => {
  test('the bundled set is present and complete', () => {
    expect(getPieceSet(DEFAULT_PIECE_SET_KEY)).not.toBeNull();
    expect(isValidPieceImages(DEFAULT_PIECE_SET.images)).toBe(true);
  });

  test('register then read back', () => {
    add({ key: 'marble', name: 'Marble', images: images(), tier: TIER.PRO, meta: { sku: 'x' } });
    const found = getPieceSet('marble');
    expect(found.name).toBe('Marble');
    expect(found.tier).toBe(TIER.PRO);
    expect(found.meta.sku).toBe('x');
  });

  test('registering twice replaces rather than duplicates', () => {
    add({ key: 'marble', name: 'One', images: images() });
    registerPieceSet({ key: 'marble', name: 'Two', images: images() });
    expect(getPieceSet('marble').name).toBe('Two');
    expect(getAvailablePieceSets().filter((s) => s.key === 'marble')).toHaveLength(1);
  });

  test('a broken definition is refused without touching the registry', () => {
    const before = getAvailablePieceSets().length;
    expect(registerPieceSet({ key: 'bad', images: { wk: 1 } })).toBeNull();
    expect(getAvailablePieceSets()).toHaveLength(before);
  });

  test('registerPieceSets returns only the accepted ones', () => {
    const out = registerPieceSets([
      { key: 'a', images: images() },
      { key: 'b', images: { wk: 1 } },
    ]);
    cleanup.push('a');
    expect(out.map((s) => s.key)).toEqual(['a']);
  });

  test('the bundled set cannot be unregistered', () => {
    expect(unregisterPieceSet(DEFAULT_PIECE_SET_KEY)).toBe(false);
    expect(getPieceSet(DEFAULT_PIECE_SET_KEY)).not.toBeNull();
  });

  test('catalogue filters by tier', () => {
    add({ key: 'paid', images: images(), tier: TIER.PRO });
    add({ key: 'earned', images: images(), tier: TIER.AD });
    expect(getAvailablePieceSets({ tier: TIER.PRO }).map((s) => s.key)).toEqual(['paid']);
    expect(getAvailablePieceSets({ tier: TIER.AD }).map((s) => s.key)).toEqual(['earned']);
  });
});

describe('resolvePieceSet', () => {
  test('null is the bundled set, and not a fallback', () => {
    const out = resolvePieceSet(null);
    expect(out.key).toBe(DEFAULT_PIECE_SET_KEY);
    expect(out.fallback).toBe(false);
  });

  test('a registered key resolves', () => {
    add({ key: 'marble', images: images() });
    expect(resolvePieceSet('marble').key).toBe('marble');
    expect(resolvePieceSet('marble').fallback).toBe(false);
  });

  test('an unknown key renders the bundled set and says so', () => {
    const out = resolvePieceSet('nope');
    expect(out.key).toBe(DEFAULT_PIECE_SET_KEY);
    expect(out.fallback).toBe(true);
  });

  test('a full definition resolves without being registered', () => {
    const out = resolvePieceSet({ key: 'inline', images: images(), tier: TIER.PRO });
    expect(out.key).toBe('inline');
    expect(out.tier).toBe(TIER.PRO);
    expect(getPieceSet('inline')).toBeNull();
  });

  test('a bare image map resolves', () => {
    const out = resolvePieceSet(images());
    expect(out.images.wk).toBe('img-wk');
    expect(out.style).toEqual(DEFAULT_PIECE_STYLE);
  });

  test('a broken value falls back to the bundled set, never to nothing', () => {
    for (const bad of [{ images: { wk: 1 } }, { nope: true }, 42, true]) {
      const out = resolvePieceSet(bad);
      expect(isValidPieceImages(out.images)).toBe(true);
      expect(out.fallback).toBe(true);
    }
  });
});
