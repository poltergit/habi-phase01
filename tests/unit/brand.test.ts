import { describe, expect, it } from "vitest";
import * as brand from "@/lib/brand";

describe("brand", () => {
  it("defines the product identity", () => {
    expect(brand.PRODUCT_NAME).toBe("Habi");
    expect(brand.PROJECT_FILE_EXT).toBe(".habi");
  });
  it("uses a dotted lowercase extension", () => {
    expect(brand.PROJECT_FILE_EXT).toMatch(/^\.[a-z0-9]+$/);
  });
});
