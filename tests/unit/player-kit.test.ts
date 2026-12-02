import { describe, expect, it } from "vitest";
import { createDocument } from "@/engine/document/model";
import { createPlayerKitArtwork } from "@/engine/apparel/player-kit";

const document = createDocument({ name: "Kit Study", width: 12, height: 16, unit: "in", dpi: 300 }, { id: "doc", layerId: "layer", now: 1 });
const colors = document.colorways[0]!.colors;

describe("player kit artwork", () => {
  it("creates separately editable name and number text with semantic color roles", () => {
    let nextId = 0;
    const created = createPlayerKitArtwork({
      document, layerId: "layer", playerName: "Alex Quinit", number: "07",
      placement: "back-center", presetId: "player-number", colors, now: 123,
      createId: () => `id-${++nextId}`,
    });
    expect(created.playerKit).toMatchObject({ playerName: "Alex Quinit", number: "07", placement: "back-center", presetId: "player-number", createdAt: 123 });
    expect(created.playerKit.objectIds).toHaveLength(2);
    expect(created.objects[0]).toMatchObject({ type: "text", text: "ALEX QUINIT", colorRole: "lettering", fill: colors.lettering });
    expect(created.objects[1]).toMatchObject({ type: "text", text: "07", colorRole: "number", fontWeight: 900, stroke: colors.trim, fill: colors.number });
    expect(created.objects[0].id).not.toBe(created.objects[1].id);
  });

  it("rejects invalid player names and jersey numbers", () => {
    const base = { document, layerId: "layer", playerName: "Alex", number: "7", placement: "front-center" as const, presetId: "player-number" as const, colors };
    expect(() => createPlayerKitArtwork({ ...base, playerName: "A" })).toThrow("Player name must be 2 to 24 characters.");
    expect(() => createPlayerKitArtwork({ ...base, number: "7A" })).toThrow("Jersey number must contain 1 to 3 digits.");
  });

  it("keeps sleeve placements within the corresponding side of the canvas", () => {
    const left = createPlayerKitArtwork({ document, layerId: "layer", playerName: "LEFT", number: "12", placement: "left-sleeve", presetId: "speedline", colors, createId: () => crypto.randomUUID() });
    const right = createPlayerKitArtwork({ document, layerId: "layer", playerName: "RIGHT", number: "12", placement: "right-sleeve", presetId: "speedline", colors, createId: () => crypto.randomUUID() });
    expect(left.objects[0].x).toBeLessThan(document.pixelWidth / 2);
    expect(right.objects[0].x).toBeGreaterThan(document.pixelWidth / 2);
  });
});
