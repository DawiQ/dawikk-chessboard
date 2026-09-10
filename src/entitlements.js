// src/entitlements.js
//
// Which cosmetic items a player can use, and how the locked ones are bought.
//
// The library does not know what anybody paid for and never will — it takes
// `isPremium` and the set of already-unlocked keys and answers one question about
// one catalogue entry. It lives here rather than in each host app because board
// themes and piece sets are now two catalogues with identical rules, and a second
// app (or a second catalogue) copying the same six lines is how the two drift.
//
// The rule that matters most: ALREADY UNLOCKED WINS. Somebody who watched an ad
// for a set last month keeps it whatever tier it is moved into today, because
// `access()` checks the unlock list before the tier. Taking back something already
// given is worse than never having offered it.
//
// Pure and import-free.
import { TIER } from './pieceSets';

export { TIER };

/**
 * How this entry can be had right now.
 *
 * @param {string} key                     catalogue key
 * @param {object} entry                   { tier } — a board theme or a piece set
 * @param {{isPremium?: boolean, unlockedKeys?: string[]|Set<string>}} [ctx]
 * @returns {'open'|'ad'|'pro'}  'open' — usable now; 'ad' — one rewarded ad away;
 *                               'pro' — only with a purchase.
 */
export function access(key, entry, { isPremium = false, unlockedKeys = [] } = {}) {
  if (isPremium) return 'open';

  const tier = entry?.tier || TIER.FREE;
  if (tier === TIER.FREE) return 'open';

  const owned = unlockedKeys instanceof Set
    ? unlockedKeys.has(key)
    : Array.isArray(unlockedKeys) && unlockedKeys.includes(key);
  if (owned) return 'open';

  return tier === TIER.PRO ? 'pro' : 'ad';
}

/** Convenience: not usable right now, whichever way it is gated. */
export const isLocked = (key, entry, ctx) => access(key, entry, ctx) !== 'open';

/**
 * Counts for a store header: how many are an ad away, how many need Pro.
 *
 * Two numbers rather than one, because "12 locked" over a grid where some unlock
 * for free and some do not says nothing a player can act on.
 *
 * @param {Array<[string, object]>|Array<object>} entries
 *        Object.entries(catalogue), or a list of definitions carrying `key`.
 */
export function summarize(entries, ctx) {
  let ad = 0, pro = 0, open = 0;
  for (const item of entries || []) {
    const [key, entry] = Array.isArray(item) ? item : [item?.key, item];
    const state = access(key, entry, ctx);
    if (state === 'ad') ad += 1;
    else if (state === 'pro') pro += 1;
    else open += 1;
  }
  return { open, ad, pro, locked: ad + pro, total: open + ad + pro };
}

/**
 * The catalogue split the way a store screen renders it: usable first, then the
 * ones an ad buys, then the ones only Pro does. Stable within each group, so the
 * host's own ordering survives.
 */
export function partition(entries, ctx) {
  const groups = { open: [], ad: [], pro: [] };
  for (const item of entries || []) {
    const [key, entry] = Array.isArray(item) ? item : [item?.key, item];
    groups[access(key, entry, ctx)].push(entry);
  }
  return groups;
}

export default access;
