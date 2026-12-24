// How rare something is, and the colour that says so everywhere: cards, sparks, foes and their plates.
export const RARITY = Object.freeze({ COMMON: 0, RARE: 1, EPIC: 2, HEROIC: 3, LEGENDARY: 4, DUO: 5 });

/** by RARITY, as numbers for drawing */
export const RARITY_COLORS = Object.freeze([0xd8d4cc, 0x5fb4ff, 0xc07aff, 0xff6a5a, 0xffb03a, 0xa4f06a]);

const css = (c) => '#' + c.toString(16).padStart(6, '0');

/** by RARITY, for style sheets */
export const RARITY_CSS = Object.freeze(RARITY_COLORS.map(css));

/** sparks know four steps; the highest shines like something legendary */
export const SPARK_CSS = Object.freeze(
  [RARITY.COMMON, RARITY.RARE, RARITY.EPIC, RARITY.LEGENDARY].map((r) => RARITY_CSS[r]),
);
