// Fit artwork in the photographed print surface before projecting it into a view.
export function libraryCorners(profile, index, side, artwork, settings) {
  const surface = profile?.[side]?.[index];
  if (!surface || !artwork?.width || !artwork.height) return null;
  const [left, top, right, bottom, skew] = surface;
  const aspect = artwork.width / artwork.height / (side === 'back' ? profile.backRatio : profile.ratio);
  const scale = settings.scale / 100;
  const width = Math.min(1, aspect) * scale;
  const height = Math.min(1, 1 / aspect) * scale;
  const u = (1 - width) * (.5 + settings.x / 100);
  const v = (1 - height) * (.5 + settings.y / 100);
  const point = (x, y) => [left + x * (right - left), top + y * (bottom - top) + (x - .5) * skew];
  return [point(u,v), point(u+width,v), point(u+width,v+height), point(u,v+height)];
}
