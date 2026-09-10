import { access, isLocked, summarize, partition, TIER } from '../src/entitlements';

const free = { key: 'green', tier: TIER.FREE };
const adOnly = { key: 'nebula', tier: TIER.AD };
const pro = { key: 'marble', tier: TIER.PRO };

describe('access', () => {
  test('free is always open', () => {
    expect(access('green', free)).toBe('open');
    expect(access('green', free, { isPremium: false })).toBe('open');
  });

  test('an entry with no tier at all is treated as free', () => {
    expect(access('x', {})).toBe('open');
    expect(access('x', null)).toBe('open');
  });

  test('premium opens everything', () => {
    expect(access('marble', pro, { isPremium: true })).toBe('open');
    expect(access('nebula', adOnly, { isPremium: true })).toBe('open');
  });

  test('locked tiers report how they are bought', () => {
    expect(access('nebula', adOnly)).toBe('ad');
    expect(access('marble', pro)).toBe('pro');
  });

  test('already unlocked wins over the tier — including a Pro one', () => {
    expect(access('marble', pro, { unlockedKeys: ['marble'] })).toBe('open');
    expect(access('nebula', adOnly, { unlockedKeys: ['nebula'] })).toBe('open');
  });

  test('unlockedKeys accepts a Set', () => {
    expect(access('marble', pro, { unlockedKeys: new Set(['marble']) })).toBe('open');
    expect(access('marble', pro, { unlockedKeys: new Set(['other']) })).toBe('pro');
  });

  test('a junk unlock list does not grant anything', () => {
    expect(access('marble', pro, { unlockedKeys: 'marble' })).toBe('pro');
  });
});

test('isLocked is the negation of open', () => {
  expect(isLocked('green', free)).toBe(false);
  expect(isLocked('marble', pro)).toBe(true);
  expect(isLocked('marble', pro, { isPremium: true })).toBe(false);
});

describe('summarize', () => {
  const entries = [
    ['green', free],
    ['nebula', adOnly],
    ['marble', pro],
  ];

  test('counts each tier separately', () => {
    expect(summarize(entries)).toEqual({ open: 1, ad: 1, pro: 1, locked: 2, total: 3 });
  });

  test('premium collapses everything into open', () => {
    expect(summarize(entries, { isPremium: true })).toEqual({
      open: 3, ad: 0, pro: 0, locked: 0, total: 3,
    });
  });

  test('accepts a flat list of definitions carrying their own key', () => {
    expect(summarize([free, adOnly, pro]).locked).toBe(2);
  });

  test('an empty or missing list is zeroes, not a throw', () => {
    expect(summarize(null)).toEqual({ open: 0, ad: 0, pro: 0, locked: 0, total: 0 });
  });
});

describe('partition', () => {
  test('groups in catalogue order', () => {
    const groups = partition([free, pro, adOnly], { unlockedKeys: [] });
    expect(groups.open).toEqual([free]);
    expect(groups.ad).toEqual([adOnly]);
    expect(groups.pro).toEqual([pro]);
  });

  test('an unlocked Pro entry moves into open', () => {
    const groups = partition([pro], { unlockedKeys: ['marble'] });
    expect(groups.open).toEqual([pro]);
    expect(groups.pro).toEqual([]);
  });
});
