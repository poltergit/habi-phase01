import { describe, expect, it } from "vitest";
import { analyzeImageRegions } from "@/engine/image-lab/analysis";

function imageData(width: number, height: number, paint?: (data: Uint8ClampedArray, x: number, y: number, offset: number) => void): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      data[offset] = 0;
      data[offset + 1] = 0;
      data[offset + 2] = 0;
      data[offset + 3] = 255;
      paint?.(data, x, y, offset);
    }
  }
  return { width, height, data, colorSpace: "srgb" } as ImageData;
}

describe("automatic image region proposals", () => {
  it("maps a high-contrast connected region back to source-pixel coordinates", () => {
    const image = imageData(20, 20, (data, x, y, offset) => {
      if (x >= 5 && x <= 14 && y >= 4 && y <= 13) {
        data[offset] = 230;
        data[offset + 1] = 40;
        data[offset + 2] = 60;
      }
    });

    const candidates = analyzeImageRegions(image, 200, 200);

    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      x: 50,
      y: 40,
      width: 100,
      height: 100,
      kind: "graphic",
      confidence: "exploratory",
    });
  });

  it("offers the untouched full artwork when no contrast region can be separated", () => {
    const candidates = analyzeImageRegions(imageData(20, 12), 400, 240);

    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({
      id: "full-artwork",
      kind: "full-artwork",
      x: 0,
      y: 0,
      width: 400,
      height: 240,
      coverage: 100,
    });
  });

  it("returns a bounded number of large candidates rather than tiny noise regions", () => {
    const image = imageData(40, 30, (data, x, y, offset) => {
      if ((x >= 4 && x <= 14 && y >= 4 && y <= 14) || (x >= 24 && x <= 34 && y >= 10 && y <= 20)) {
        data[offset] = 255;
        data[offset + 1] = 255;
        data[offset + 2] = 255;
      }
    });

    const candidates = analyzeImageRegions(image, 400, 300);

    expect(candidates.length).toBe(2);
    expect(candidates[0]!.width).toBeGreaterThan(0);
    expect(candidates[1]!.height).toBeGreaterThan(0);
  });
});
