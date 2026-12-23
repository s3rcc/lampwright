// Traces the models for the woodcut pack:  npm run bake:figures   (dev server on 5199), then python tools/print/pack.py portraits
// ONLY and ID limit it as in bake-portraits.mjs.
process.env.PLATES = '1';
export { default } from './bake-portraits.mjs';
