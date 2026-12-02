import type { ColorwayPalette, DocumentPlayerKit, HabiDocument, PlayerKitPlacement, PlayerKitPresetId, TextObject } from "@/engine/document/model";
import { createTypographyPresetPatch } from "@/engine/text/typography";

export interface CreatePlayerKitInput {
  document: Pick<HabiDocument, "pixelWidth" | "pixelHeight">;
  layerId: string;
  playerName: string;
  number: string;
  placement: PlayerKitPlacement;
  presetId: PlayerKitPresetId;
  colors: ColorwayPalette;
  now?: number;
  createId?: () => string;
}

export interface CreatedPlayerKit {
  playerKit: DocumentPlayerKit;
  objects: [TextObject, TextObject];
}

const PLACEMENTS: Record<PlayerKitPlacement, { x: number; nameY: number; numberY: number; width: number; nameHeight: number; numberHeight: number; scale: number }> = {
  "front-center": { x: 0.2, nameY: 0.2, numberY: 0.3, width: 0.6, nameHeight: 0.09, numberHeight: 0.3, scale: 1 },
  "back-center": { x: 0.2, nameY: 0.14, numberY: 0.25, width: 0.6, nameHeight: 0.09, numberHeight: 0.3, scale: 1 },
  "left-sleeve": { x: 0.06, nameY: 0.16, numberY: 0.25, width: 0.28, nameHeight: 0.07, numberHeight: 0.2, scale: 0.55 },
  "right-sleeve": { x: 0.66, nameY: 0.16, numberY: 0.25, width: 0.28, nameHeight: 0.07, numberHeight: 0.2, scale: 0.55 },
};

export function createPlayerKitArtwork(input: CreatePlayerKitInput): CreatedPlayerKit {
  const playerName = input.playerName.trim();
  const number = input.number.trim();
  if (playerName.length < 2 || playerName.length > 24) throw new Error("Player name must be 2 to 24 characters.");
  if (!/^[0-9]{1,3}$/.test(number)) throw new Error("Jersey number must contain 1 to 3 digits.");
  if (!input.layerId.trim()) throw new Error("Choose an active layer before generating a player kit.");

  const makeId = input.createId ?? (() => crypto.randomUUID());
  const now = input.now ?? Date.now();
  const id = makeId();
  const nameObjectId = makeId();
  const numberObjectId = makeId();
  const placement = PLACEMENTS[input.placement];
  const width = input.document.pixelWidth;
  const height = input.document.pixelHeight;
  const x = Math.round(width * placement.x);
  const objectWidth = Math.max(120, Math.round(width * placement.width));
  const nameY = Math.round(height * placement.nameY);
  const numberY = Math.round(height * placement.numberY);
  const nameFontSize = Math.max(24, Math.round(Math.min(width * 0.035, 64) * placement.scale));
  const numberFontSize = Math.max(64, Math.round(Math.min(height * 0.2, 240) * placement.scale));

  const baseNumber: TextObject = {
    id: numberObjectId, layerId: input.layerId, name: `Number · ${number}`, type: "text",
    x, y: numberY, width: objectWidth, height: Math.max(80, Math.round(height * placement.numberHeight)),
    rotation: 0, opacity: 1, visible: true, locked: false, colorRole: "number",
    text: number, fontFamily: "Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif",
    fontSize: numberFontSize, fontWeight: 900, lineHeight: 0.9, letterSpacing: -2,
    textAlign: "center", fill: input.colors.number, stroke: input.colors.trim,
    strokeWidth: 5, fontStyle: "normal", underline: false,
  };
  const numberObject: TextObject = {
    ...baseNumber,
    ...createTypographyPresetPatch(input.presetId, baseNumber),
    fill: input.colors.number,
    stroke: input.colors.trim,
    colorRole: "number",
  };
  const nameObject: TextObject = {
    id: nameObjectId, layerId: input.layerId, name: `Player Name · ${playerName}`, type: "text",
    x, y: nameY, width: objectWidth, height: Math.max(40, Math.round(height * placement.nameHeight)),
    rotation: 0, opacity: 1, visible: true, locked: false, colorRole: "lettering",
    text: playerName.toLocaleUpperCase(), fontFamily: "Arial Black, Arial, sans-serif",
    fontSize: nameFontSize, fontWeight: 800, lineHeight: 1, letterSpacing: 2,
    textAlign: "center", fill: input.colors.lettering, stroke: null,
    strokeWidth: 0, fontStyle: "normal", underline: false,
  };
  const playerKit: DocumentPlayerKit = {
    id, playerName, number, placement: input.placement, presetId: input.presetId,
    objectIds: [nameObjectId, numberObjectId], createdAt: now, updatedAt: now,
  };
  return { playerKit, objects: [nameObject, numberObject] };
}
