export function dimension(v) { return typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 1000 }
export function assess(bottle, die, artwork) {
  if (!bottle || !die || !artwork || bottle.shape !== 'cylinder' || ![bottle.diameter,bottle.wall,die.width,die.height,artwork.width,artwork.height].every(dimension) ||
      ![bottle.gap,die.bleed].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) {
    return {state:'unknown', reason:'This combination needs verified cylindrical measurements and a rectangular cut.'};
  }
  const maxWidth = Math.PI * bottle.diameter - bottle.gap;
  const heightExcess = Math.max(0, die.height - bottle.wall);
  const widthExcess = Math.max(0, die.width - maxWidth);
  const artMismatch = Math.abs(die.width - artwork.width) > 0.001 || Math.abs(die.height - artwork.height) > 0.001;
  const state = heightExcess || widthExcess || artMismatch ? 'fail' : 'pass';
  return {state, heightExcess, widthExcess, artMismatch, maxWidth, spareHeight:bottle.wall-die.height, spareWidth:maxWidth-die.width};
}
export function alternatives(bottles, die, art, currentId) {
  return bottles.filter(b => b.id !== currentId && assess(b,die,art).state === 'pass')
    .sort((a,b) => (a.wall-b.wall) || a.id.localeCompare(b.id));
}
export function validEdition(value) {
  return typeof value === 'string' && /^(?:[2-8][0-9]|90)(?:\.[0-9])?$/.test(value) && Number(value) <= 90;
}
export function applyEdition(catalogue, edition) {
  if (edition === '' || edition === undefined) return catalogue;
  if (catalogue.kind !== 'bottle' || !validEdition(edition)) throw new Error('Unknown supplier edition.');
  return {...catalogue, revision:'FB-SAMPLE-'+edition,items:catalogue.items.map(b => b.id === 'form-short' ? {...b,wall:Number(edition)} : b)};
}
export function checkCatalogue(c,kind) {
  if (!c || c.kind !== kind || c.unit !== 'mm' || typeof c.revision !== 'string' || !Array.isArray(c.items) || !c.items.length ||
      !c.items.every(i => i && typeof i.id === 'string' && typeof i.name === 'string') || new Set(c.items.map(i=>i.id)).size !== c.items.length)
    throw new Error('The publisher returned an invalid catalogue.');
  return c;
}
