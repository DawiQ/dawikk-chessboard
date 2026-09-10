// src/pieceSets.js
//
// Piece sets, as data the host app can sell.
//
// The 12 piece images used to be twelve `require()` calls inside Square.js, which
// meant the look of the pieces was the one part of the board a host app could not
// change — you could repaint every square and the pieces stayed the same. For an
// app that monetises appearance that is the wrong half to have locked: a board
// palette is four colours, a piece set is a visibly different product, and it is
// what Chess.com and Lichess put in front of a paying user first.
//
// So piece sets are a registry now. The bundled set stays the default and nothing
// about the existing API changes; a host app registers its own sets at startup
// and passes `pieceSet="marble"` (or the definition object) to <Chessboard />.
//
// Everything here is pure and free of React Native imports EXCEPT the twelve
// requires for the bundled set, so the registry itself is testable under node.

/** The twelve piece keys, in the order a store screen would preview them. */
export const PIECE_KEYS = [
  'wk', 'wq', 'wr', 'wb', 'wn', 'wp',
  'bk', 'bq', 'br', 'bb', 'bn', 'bp',
];

/**
 * How a set can be had, from the player's point of view. The library never
 * enforces these — it has no idea what the user bought — it only carries them so
 * one catalogue drives both the board and the store screen.
 *
 *   free — always usable
 *   ad   — one rewarded ad away
 *   pro  — subscription / one-time purchase only
 */
export const TIER = { FREE: 'free', AD: 'ad', PRO: 'pro' };

const TIERS = new Set(Object.values(TIER));

/** Per-set rendering knobs. Defaults reproduce the pre-registry rendering exactly. */
export const DEFAULT_PIECE_STYLE = {
  // Share of the square the piece image occupies. 0.85 is what styles.pieceImage
  // hardcoded, so leaving this alone changes nothing.
  scale: 0.85,
  // A soft drop shadow under the piece. Off by default: it costs a little on
  // Android and the bundled art was drawn without one.
  shadow: false,
  // Multiplies into the Image tintColor. Only useful for single-colour glyph
  // sets, where one silhouette can serve both colours.
  tint: null,
};

/** The set that ships with the library. */
const CLASSIC_IMAGES = {
  wk: require('../assets/wk.png'),
  wq: require('../assets/wq.png'),
  wr: require('../assets/wr.png'),
  wb: require('../assets/wb.png'),
  wn: require('../assets/wn.png'),
  wp: require('../assets/wp.png'),
  bk: require('../assets/bk.png'),
  bq: require('../assets/bq.png'),
  br: require('../assets/br.png'),
  bb: require('../assets/bb.png'),
  bn: require('../assets/bn.png'),
  bp: require('../assets/bp.png'),
};

/**
 * True when `images` can actually render a game: all twelve keys present and
 * none of them null.
 *
 * Checked rather than trusted because the failure of a missing key is a piece
 * that silently does not render — a board that looks like the engine ate a rook.
 */
export function isValidPieceImages(images) {
  if (!images || typeof images !== 'object') return false;
  return PIECE_KEYS.every((k) => images[k] != null);
}

/**
 * Normalise a definition. Anything malformed comes back null rather than
 * throwing: a bad set in a host app's catalogue must cost that set, not the app.
 *
 * @param {object} def
 * @param {string} def.key            stable id, used by the `pieceSet` prop
 * @param {string} [def.name]         display name for a store screen
 * @param {object} def.images         { wk, wq, ... } → require()/uri sources
 * @param {'free'|'ad'|'pro'} [def.tier]
 * @param {object} [def.style]        overrides of DEFAULT_PIECE_STYLE
 * @param {object} [def.meta]         anything the host wants to carry (sku, blurb…)
 */
export function definePieceSet(def) {
  const key = typeof def?.key === 'string' ? def.key.trim() : '';
  if (!key || !isValidPieceImages(def?.images)) return null;

  const images = {};
  for (const k of PIECE_KEYS) images[k] = def.images[k];

  return {
    key,
    name: typeof def.name === 'string' && def.name.trim() ? def.name.trim() : key,
    images,
    tier: TIERS.has(def.tier) ? def.tier : TIER.FREE,
    style: { ...DEFAULT_PIECE_STYLE, ...(def.style || {}) },
    meta: def.meta && typeof def.meta === 'object' ? def.meta : {},
  };
}

const CLASSIC = definePieceSet({
  key: 'classic',
  name: 'Classic',
  images: CLASSIC_IMAGES,
  tier: TIER.FREE,
});

/** The registry. Seeded with the bundled set, which cannot be removed. */
const registry = new Map([[CLASSIC.key, CLASSIC]]);

export const DEFAULT_PIECE_SET_KEY = CLASSIC.key;
export const DEFAULT_PIECE_SET = CLASSIC;

/**
 * Add (or replace) a set. Returns the stored definition, or null when the
 * definition was unusable.
 *
 * Idempotent, so calling it from a module body that a fast-refresh reload runs
 * twice is safe.
 */
export function registerPieceSet(def) {
  const normalized = definePieceSet(def);
  if (!normalized) return null;
  registry.set(normalized.key, normalized);
  return normalized;
}

/** Register several at once; returns the ones that were accepted. */
export function registerPieceSets(defs) {
  return (Array.isArray(defs) ? defs : []).map(registerPieceSet).filter(Boolean);
}

/** Remove a set. The bundled one is refused — something has to render. */
export function unregisterPieceSet(key) {
  if (key === DEFAULT_PIECE_SET_KEY) return false;
  return registry.delete(key);
}

/** One set by key, or null. */
export function getPieceSet(key) {
  return registry.get(key) || null;
}

/**
 * The catalogue, for a store screen.
 *
 * @param {{tier?: string}} [opts]  keep only one tier
 */
export function getAvailablePieceSets({ tier = null } = {}) {
  const all = [...registry.values()];
  return tier ? all.filter((s) => s.tier === tier) : all;
}

/**
 * Turn whatever the `pieceSet` prop was given into something renderable.
 *
 * Accepts, in order: null/undefined (the bundled set), a registered key, a full
 * definition object, or a bare `{wk, wq, …}` image map. An unknown key or a
 * broken map falls back to the bundled set rather than rendering an empty board —
 * a player whose paid set failed to load should see the default pieces, not
 * nothing.
 *
 * @returns {{key: string, name: string, images: object, style: object,
 *            tier: string, meta: object, fallback: boolean}}
 */
export function resolvePieceSet(value) {
  if (value == null) return { ...CLASSIC, fallback: false };

  if (typeof value === 'string') {
    const found = registry.get(value);
    return found ? { ...found, fallback: false } : { ...CLASSIC, fallback: true };
  }

  if (typeof value === 'object') {
    // A full definition (or something close enough to one).
    if (value.images) {
      const normalized = definePieceSet({ ...value, key: value.key || 'custom' });
      return normalized ? { ...normalized, fallback: false } : { ...CLASSIC, fallback: true };
    }
    // A bare image map.
    if (isValidPieceImages(value)) {
      const normalized = definePieceSet({ key: 'custom', images: value });
      return { ...normalized, fallback: false };
    }
  }

  return { ...CLASSIC, fallback: true };
}

export default resolvePieceSet;
