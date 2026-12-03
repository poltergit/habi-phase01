import type { ImageCandidate } from "./analysis";

export const MAX_EXTRACTION_PIXELS = 8_000_000;

export interface TransparentExtraction {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  removedPixels: number;
  totalPixels: number;
}

export interface ExtractionBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Removes only background-colored pixels connected to the outer image border.
 * The source RGB values of retained pixels are copied unchanged; only alpha is
 * cleared for the connected background. This is color-key flood fill, not
 * semantic/object segmentation, and can remove foreground pixels touching the edge.
 */
export function extractBorderConnectedBackground(
  image: ImageData,
  bounds: ExtractionBounds,
  tolerance = 36,
): TransparentExtraction {
  const { width, height, data } = image;
  const pixelCount = width * height;
  if (!width || !height || data.length !== pixelCount * 4) {
    throw new Error("The source image data is invalid.");
  }
  if (pixelCount > MAX_EXTRACTION_PIXELS) {
    throw new Error(
      `Transparent extraction is limited to ${MAX_EXTRACTION_PIXELS.toLocaleString()} source pixels per operation. Use a smaller reference or crop it first.`,
    );
  }
  if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) || bounds.width <= 0 || bounds.height <= 0) {
    throw new Error("Choose a candidate with valid image bounds.");
  }
  const x = Math.max(0, Math.floor(bounds.x));
  const y = Math.max(0, Math.floor(bounds.y));
  const right = Math.min(width, Math.ceil(bounds.x + bounds.width));
  const bottom = Math.min(height, Math.ceil(bounds.y + bounds.height));
  if (right <= x || bottom <= y) throw new Error("Choose a candidate with valid image bounds.");

  const edge = [0, 0, 0];
  let edgeSamples = 0;
  const sample = (index: number) => {
    const offset = index * 4;
    if (data[offset + 3] === 0) return;
    edge[0] = edge[0]! + data[offset]!;
    edge[1] = edge[1]! + data[offset + 1]!;
    edge[2] = edge[2]! + data[offset + 2]!;
    edgeSamples++;
  };
  const step = Math.max(1, Math.floor(Math.min(width, height) / 160));
  for (let px = 0; px < width; px += step) {
    sample(px);
    sample((height - 1) * width + px);
  }
  for (let py = step; py < height - 1; py += step) {
    sample(py * width);
    sample(py * width + width - 1);
  }
  if (edgeSamples) {
    edge[0] = edge[0]! / edgeSamples;
    edge[1] = edge[1]! / edgeSamples;
    edge[2] = edge[2]! / edgeSamples;
  }

  const visited = new Uint8Array(pixelCount);
  const queue = new Int32Array(pixelCount);
  let head = 0;
  let tail = 0;
  const isBackgroundLike = (index: number) => {
    const offset = index * 4;
    if (data[offset + 3] === 0) return true;
    const distance = Math.hypot(
      data[offset]! - edge[0]!,
      data[offset + 1]! - edge[1]!,
      data[offset + 2]! - edge[2]!,
    );
    return distance <= tolerance;
  };
  const enqueue = (index: number) => {
    if (visited[index] || !isBackgroundLike(index)) return;
    visited[index] = 1;
    queue[tail++] = index;
  };

  for (let px = 0; px < width; px += 1) {
    enqueue(px);
    enqueue((height - 1) * width + px);
  }
  for (let py = 1; py < height - 1; py += 1) {
    enqueue(py * width);
    enqueue(py * width + width - 1);
  }

  while (head < tail) {
    const index = queue[head++]!;
    const px = index % width;
    const py = Math.floor(index / width);
    if (px > 0) enqueue(index - 1);
    if (px + 1 < width) enqueue(index + 1);
    if (py > 0) enqueue(index - width);
    if (py + 1 < height) enqueue(index + width);
  }

  const outputWidth = right - x;
  const outputHeight = bottom - y;
  const output = new Uint8ClampedArray(outputWidth * outputHeight * 4);
  let removedPixels = 0;
  for (let row = 0; row < outputHeight; row++) {
    for (let column = 0; column < outputWidth; column++) {
      const sourceIndex = (y + row) * width + x + column;
      const sourceOffset = sourceIndex * 4;
      const targetOffset = (row * outputWidth + column) * 4;
      output[targetOffset] = data[sourceOffset]!;
      output[targetOffset + 1] = data[sourceOffset + 1]!;
      output[targetOffset + 2] = data[sourceOffset + 2]!;
      const background = visited[sourceIndex] === 1;
      output[targetOffset + 3] = background ? 0 : data[sourceOffset + 3]!;
      if (background && data[sourceOffset + 3] !== 0) removedPixels++;
    }
  }

  return {
    width: outputWidth,
    height: outputHeight,
    data: output,
    removedPixels,
    totalPixels: outputWidth * outputHeight,
  };
}

export function getCandidateBounds(candidate: ImageCandidate): ExtractionBounds {
  return {
    x: candidate.x,
    y: candidate.y,
    width: candidate.width,
    height: candidate.height,
  };
}
