export const columns = 5, rows = 3, angles = 15;
export const spinPrompt = 'Make one 5:3 landscape contact sheet with exactly five equal columns and three equal rows of square cells, no gutters, text overlays, dividers or borders. The uploaded photos show the same product. Use the first as the front. Preserve its shape, colours, asymmetry, branding and label placement. Keep the camera fixed at product height, the product upright, centered at identical scale, on the same pale grey background in each square. Turn the object about its vertical axis. In row-major order show 0, 24, 48, 72, 96 / 120, 144, 168, 192, 216 / 240, 264, 288, 312, 336 degrees. One complete object per cell with margin. Preserve visible details, keep unseen sides plain and avoid inventing writing or controls.';

export function tileBounds(width,height,frame) {
  if(!Number.isInteger(frame)||frame<0||frame>=angles)throw Error('Invalid view.');
  if(width<columns*64||height<rows*64||Math.abs(width/height/(columns/rows)-1)>.035)throw Error('Use a 5:3 sheet with five columns and three rows of square views.');
  const x=frame%columns,y=Math.floor(frame/columns);
  const left=Math.round(x*width/columns),top=Math.round(y*height/rows);
  return [left,top,Math.round((x+1)*width/columns)-left,Math.round((y+1)*height/rows)-top];
}
