// Crop the source interval at the cylinder silhouette. The centre of the print
// can already be out of sight while part of its left or right edge still shows.
function curvedPlacement(profile, index, side, u, v, width, height) {
  const [lt, rt, top, lb, rb, bottom, yaw] = profile.wall[index];
  const degrees = yaw + (side === 'back' ? 180 : 0);
  const centre = ((degrees % 360 + 540) % 360 - 180) * Math.PI / 180;
  const start = centre + (u - .5) * profile.wrap;
  const end = start + width * profile.wrap;
  const from = Math.max(start, -Math.PI / 2);
  const to = Math.min(end, Math.PI / 2);
  if (to <= from) return null;
  const left = Math.sin(from), right = Math.sin(to);
  function point(sine, y) {
    const x1 = lt + (lb - lt) * y, x2 = rt + (rb - rt) * y;
    return [x1 + (sine + 1) / 2 * (x2 - x1), top + y * (bottom - top)];
  }
  return {
    corners: [point(left, v), point(right, v), point(right, v+height), point(left, v+height)],
    arc: [start, end, left, right],
  };
}

export function libraryPlacement(profile, index, side, artwork, settings) {
  if (!profile || !artwork?.width || !artwork.height) return null;
  const aspect = artwork.width / artwork.height / (side === 'back' ? profile.backRatio : profile.ratio);
  const scale = settings.scale / 100;
  const width = Math.min(1, aspect) * scale;
  const height = Math.min(1, 1 / aspect) * scale;
  const u = (1 - width) * (.5 + settings.x / 100);
  const v = (1 - height) * (.5 + settings.y / 100);
  if (profile.wall) return curvedPlacement(profile, index, side, u, v, width, height);
  const surface = profile[side][index];
  if (!surface) return null;
  const [left, top, right, bottom, skew] = surface;
  const point = (x, y) => [left + x * (right - left), top + y * (bottom - top) + (x - .5) * skew];
  return {corners: [point(u,v), point(u+width,v), point(u+width,v+height), point(u,v+height)]};
}
