export type ImageCandidateKind = "graphic" | "texture" | "shape" | "full-artwork";

export interface ImageCandidate {
  id: string;
  name: string;
  kind: ImageCandidateKind;
  x: number;
  y: number;
  width: number;
  height: number;
  coverage: number;
  confidence: "exploratory" | "low";
  note: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Finds high-contrast connected regions against an estimated border background.
 * This is deliberately a lightweight proposal generator, not semantic segmentation.
 * Candidate bounds are mapped back to source pixels; extraction remains a pixel-
 * preserving rectangular crop until a real segmentation mask is available.
 */
export function analyzeImageRegions(
  image: ImageData,
  sourceWidth: number,
  sourceHeight: number,
): ImageCandidate[] {
  const { width, height, data } = image;
  if (width < 2 || height < 2 || sourceWidth < 1 || sourceHeight < 1) return [];

  const borderSamples: number[][] = [];
  const stride = Math.max(1, Math.floor(Math.min(width, height) / 24));
  for (let x = 0; x < width; x += stride) {
    for (const y of [0, height - 1]) {
      const i = (y * width + x) * 4;
      borderSamples.push([data[i]!, data[i + 1]!, data[i + 2]!]);
    }
  }
  for (let y = stride; y < height - 1; y += stride) {
    for (const x of [0, width - 1]) {
      const i = (y * width + x) * 4;
      borderSamples.push([data[i]!, data[i + 1]!, data[i + 2]!]);
    }
  }
  const background = [0, 1, 2].map((channel) =>
    borderSamples.reduce((sum, sample) => sum + sample[channel]!, 0) / Math.max(1, borderSamples.length),
  );

  const mask = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const offset = i * 4;
    const distance = Math.hypot(
      data[offset]! - background[0]!,
      data[offset + 1]! - background[1]!,
      data[offset + 2]! - background[2]!,
    );
    mask[i] = distance > 48 ? 1 : 0;
  }

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  const regions: Array<{ left: number; top: number; right: number; bottom: number; area: number }> = [];
  const minimumArea = Math.max(5, Math.floor(width * height * 0.002));

  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || visited[start]) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    visited[start] = 1;
    let left = width;
    let top = height;
    let right = 0;
    let bottom = 0;
    let area = 0;

    while (head < tail) {
      const index = queue[head++]!;
      const x = index % width;
      const y = Math.floor(index / width);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
      area++;

      const neighbors = [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1,
        y > 0 ? index - width : -1, y < height - 1 ? index + width : -1];
      for (const neighbor of neighbors) {
        if (neighbor < 0 || !mask[neighbor] || visited[neighbor]) continue;
        visited[neighbor] = 1;
        queue[tail++] = neighbor;
      }
    }
    if (area >= minimumArea) regions.push({ left, top, right, bottom, area });
  }

  const scaleX = sourceWidth / width;
  const scaleY = sourceHeight / height;
  const candidates = regions
    .sort((a, b) => b.area - a.area)
    .slice(0, 8)
    .map((region, index): ImageCandidate => {
      const x = clamp(Math.floor(region.left * scaleX), 0, sourceWidth - 1);
      const y = clamp(Math.floor(region.top * scaleY), 0, sourceHeight - 1);
      const right = clamp(Math.ceil((region.right + 1) * scaleX), x + 1, sourceWidth);
      const bottom = clamp(Math.ceil((region.bottom + 1) * scaleY), y + 1, sourceHeight);
      const coverage = region.area / (width * height);
      const aspect = (right - x) / Math.max(1, bottom - y);
      const kind: ImageCandidateKind = coverage > 0.42 ? "texture" : aspect > 2.8 || aspect < 0.36 ? "shape" : "graphic";
      return {
        id: `region-${index + 1}`,
        name: kind === "texture" ? "Large surface region" : kind === "shape" ? "Elongated detail" : `Graphic region ${index + 1}`,
        kind,
        x, y, width: right - x, height: bottom - y,
        coverage: Math.round(coverage * 1000) / 10,
        confidence: "exploratory",
        note: "Contrast-based region proposal. Review the crop before using it; this is not an object-aware mask.",
      };
    });

  if (candidates.length) return candidates;
  return [{
    id: "full-artwork",
    name: "Full reference artwork",
    kind: "full-artwork",
    x: 0, y: 0, width: sourceWidth, height: sourceHeight,
    coverage: 100,
    confidence: "low",
    note: "No distinct high-contrast region was found. The full source is offered as a safe crop.",
  }];
}
