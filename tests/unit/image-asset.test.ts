import { describe, expect, it } from "vitest";
import {
  getImageAssetDisplayName,
  MAX_IMAGE_FILE_BYTES,
  validateImageFile,
} from "@/engine/assets/image-asset";

describe("image asset validation", () => {
  it("accepts supported image formats within the size limit", () => {
    expect(validateImageFile({ name: "reference.png", type: "image/png", size: 1024 })).toEqual([]);
    expect(validateImageFile({ name: "reference.webp", type: "image/webp", size: MAX_IMAGE_FILE_BYTES })).toEqual([]);
  });

  it("rejects unsupported formats", () => {
    expect(validateImageFile({ name: "reference.svg", type: "image/svg+xml", size: 1024 })).toContain("Use a PNG, JPEG, or WebP image.");
  });

  it("rejects empty and oversized files", () => {
    expect(validateImageFile({ name: "empty.png", type: "image/png", size: 0 })).toContain("The selected image is empty or invalid.");
    expect(validateImageFile({ name: "large.png", type: "image/png", size: MAX_IMAGE_FILE_BYTES + 1 })).toContain("Images must be 40 MB or smaller.");
  });

  it("sanitizes display names without changing the original asset bytes", () => {
    expect(getImageAssetDisplayName("../kit:front?.png")).toBe("..-kitfront.png");
    expect(getImageAssetDisplayName("   ")).toBe("Untitled image");
    expect(getImageAssetDisplayName("bad\\u0000name.png")).toBe("badname.png");
    expect(getImageAssetDisplayName("x".repeat(140))).toHaveLength(120);
  });
});
