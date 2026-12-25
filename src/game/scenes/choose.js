// Which scene is shown. Only sums, so that it can be tested: nothing here knows how a scene looks.

const REMEMBERED = 3; // the last scenes of a moment do not come again while there are others

/** the scenes that fit, each with its weight */
export function fitting(scenes, moment, facts) {
  const all = Object.entries(scenes)
    .filter(([, s]) => s.at.includes(moment) && !!s.party === facts.heads > 1)
    .map(([id, s]) => ({ id, weight: s.weight ? s.weight(facts) : 1, must: !!s.must?.(facts) }))
    .filter((s) => s.weight > 0);
  const must = all.filter((s) => s.must);
  return must.length ? must : all;
}

/** roll: 0 to 1. seen: ids shown at this moment before, the newest last. null when nothing fits */
export function chooseScene(scenes, moment, facts, seen, roll) {
  const all = fitting(scenes, moment, facts);
  if (!all.length) return null;
  let left = all;
  for (let n = Math.min(REMEMBERED, all.length - 1); n > 0 && left.length === all.length; n--) {
    const old = seen.slice(-n);
    const fresh = all.filter((s) => !old.includes(s.id));
    if (fresh.length) left = fresh;
  }
  let at = roll * left.reduce((sum, s) => sum + s.weight, 0);
  for (const s of left) {
    at -= s.weight;
    if (at < 0) return s.id;
  }
  return left[left.length - 1].id;
}

/** 0 to 1 from a number every machine of a shared run knows, so that friends see the same scene */
export function rollOf(seed, moment) {
  let h = seed >>> 0;
  for (const c of moment) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  h ^= h >>> 15;
  return (Math.imul(h, 0x2c1b3c6d) >>> 0) / 4294967296;
}
