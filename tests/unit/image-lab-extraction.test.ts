import { describe, expect, it } from "vitest";
import { MAX_EXTRACTION_PIXELS, extractBorderConnectedBackground } from "@/engine/image-lab/extraction";

function makeImage(width: number, height: number, paint?: (data: Uint8ClampedArray, x: number, y: number, offset: number) => void): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      data[offset] = 20;
      data[offset + 1] = 20;
      data[offset + 2] = 20;
      data[offset + 3] = 255;
      paint?.(data, x, y, offset);
    }
  }
  return { width, height, data, colorSpace: "srgb" } as ImageData;
}

describe("border-connected transparent extraction", () => {
  it("clears connected background alpha and preserves isolated foreground source pixels", () => {
    const image = makeImage(8, 8, (data, x, y, offset) => {
      if (x >= 2 && x <= 5 && y >= 2 && y <= 5) {
        data[offset] = 230;
        data[offset + 1] = 80;
        data[offset + 2] = 40;
      }
    });

    const result = extractBorderConnectedBackground(image, { x: 1, y: 1, width: 6, height: 6 });

    expect(result.width).toBe(6);
    expect(result.height).toBe(6);
    expect(result.data[3]).toBe(0);
    const centerOffset = (2 * result.width + 2) * 4;
    expect(Array.from(result.data.slice(centerOffset, centerOffset + 4))).toEqual([230, 80, 40, 255]);
    expect(result.removedPixels).toBe(20);
  });

  it("keeps already-transparent source pixels transparent", () => {
    const image = makeImage(5, 5, (data, x, y, offset) => {
      if (x === 0 && y === 0) data[offset + 3] = 0;
      if (x >= 2 && x <= 3 && y >= 2 && y <= 3) data[offset] = 220;
    });
    const result = extractBorderConnectedBackground(image, { x: 0, y: 0, width: 5, height: 5 });
    expect(result.data[3]).toBe(0);
    expect(result.data[(2 * 5 + 2) * 4 + 3]).toBe(255);
  });

  it("rejects source images above the extraction pixel budget before allocating work buffers", () => {
    const image = {
      width: MAX_EXTRACTION_PIXELS + 1,
      height: 1,
      data: { length: (MAX_EXTRACTION_PIXELS + 1) * 4 },
    } as unknown as ImageData;

    expect(() => extractBorderConnectedBackground(image, { x: 0, y: 0, width: 1, height: 1 }))
      .toThrow(/limited to/);
  });

  it("rejects empty or out-of-range bounds", () => {
    const image = makeImage(4, 4);
    expect(() => extractBorderConnectedBackground(image, { x: 4, y: 4, width: 2, height: 2 }))
      .toThrow(/valid image bounds/);
  });
});
