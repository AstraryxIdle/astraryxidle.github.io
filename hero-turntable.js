export async function loadTurntable(backdropUrl, viewsUrl) {
  const urls = [backdropUrl, viewsUrl];
  return Promise.all(urls.map(async src => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  }));
}

export function mountTurntable(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  let scene;
  let angle = 0;

  function draw() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!scene || !context || !width || !height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);

    const { backdrop, views, cell, bounds } = scene;
    const backgroundScale = Math.max(width / backdrop.width, height / backdrop.height);
    const backgroundWidth = backdrop.width * backgroundScale;
    const backgroundHeight = backdrop.height * backgroundScale;
    context.imageSmoothingEnabled = true;
    context.drawImage(backdrop, (width - backgroundWidth) / 2, (height - backgroundHeight) * .72,
      backgroundWidth, backgroundHeight);

    const [left, top, right, bottom] = bounds;
    const [cellWidth, cellHeight] = cell;
    const scale = Math.min(width * .76 / (right - left), height * .65 / (bottom - top));
    const center = (left + right) / 2;
    const foot = height * .91;
    context.imageSmoothingEnabled = false;
    context.drawImage(views,
      angle % 4 * cellWidth, Math.floor(angle / 4) * cellHeight, cellWidth, cellHeight,
      width / 2 - center * scale, foot - bottom * scale, cellWidth * scale, cellHeight * scale);
  }

  new ResizeObserver(draw).observe(canvas);
  return {
    show(entry, [backdrop, views]) {
      scene = { backdrop, views, cell: entry.cell, bounds: entry.turntableBounds };
      angle = 0;
      draw();
    },
    turn(next) {
      if (angle === next) return;
      angle = next;
      draw();
    },
  };
}
