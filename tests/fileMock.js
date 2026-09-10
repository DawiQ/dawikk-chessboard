// Static image assets are Metro's job, not jest's: `require('../assets/wk.png')`
// resolves to an opaque number in a real bundle. The tests only care that a
// source is present and distinct, so each asset becomes the same stub object.
module.exports = 'asset-stub';
