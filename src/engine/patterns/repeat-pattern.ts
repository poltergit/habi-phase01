import type { DocumentObject, RepeatPatternDefinition } from "@/engine/document/model";

export const REPEAT_PATTERN_PALETTES = {
  "Signal": ["#17263d", "#f4c84a", "#f7f4e9", "#e56b55"],
  "Ice": ["#102a43", "#4ea5d9", "#d8f3ff", "#f7f9fc"],
  "Mono": ["#17181b", "#686d75", "#c5c8ce", "#f4f4f1"],
  "Field": ["#233b2c", "#8ca66a", "#d8c7a2", "#e8e4d8"],
} as const;
export type RepeatPatternPalette = keyof typeof REPEAT_PATTERN_PALETTES;

export function createSeededRandom(seed: string): () => number {
  let state = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    state ^= seed.charCodeAt(index);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function createId(): string {
  return crypto.randomUUID();
}

export function generateRepeatPattern(
  definition: RepeatPatternDefinition,
  canvasWidth: number,
  canvasHeight: number,
): DocumentObject[] {
  const { config } = definition;
  const random = createSeededRandom(config.seed);
  const objects: DocumentObject[] = [];
  const palette = config.palette;
  const maxObjects = 1500;
  const columns = Math.max(1, Math.ceil(config.tileWidth / config.spacing));
  const rows = Math.max(1, Math.ceil(config.tileHeight / config.spacing));
  const size = Math.max(2, config.spacing * config.scale * 0.34);

  const addEllipse = (x: number, y: number, width: number, height: number, fill: string, rotation = 0) => {
    if (objects.length >= maxObjects || x >= canvasWidth || y >= canvasHeight || x + width <= 0 || y + height <= 0) return;
    objects.push({
      id: createId(), layerId: definition.layerId, name: `Pattern dot ${objects.length + 1}`,
      type: "ellipse", x, y, width: Math.max(1, width), height: Math.max(1, height),
      rotation, opacity: 1, visible: true, locked: false, fill, stroke: null, strokeWidth: 0,
    });
  };
  const addRect = (x: number, y: number, width: number, height: number, fill: string, rotation = 0, name = "Pattern shape") => {
    if (objects.length >= maxObjects || x >= canvasWidth || y >= canvasHeight || x + width <= 0 || y + height <= 0) return;
    objects.push({
      id: createId(), layerId: definition.layerId, name: `${name} ${objects.length + 1}`,
      type: "rectangle", x, y, width: Math.max(1, width), height: Math.max(1, height),
      rotation, opacity: 1, visible: true, locked: false, fill, stroke: null, strokeWidth: 0, cornerRadius: 0,
    });
  };

  for (let tileY = 0; tileY < canvasHeight && objects.length < maxObjects; tileY += config.tileHeight) {
    for (let tileX = 0; tileX < canvasWidth && objects.length < maxObjects; tileX += config.tileWidth) {
      if (config.kind === "stripes") {
        for (let column = 0; column < columns && objects.length < maxObjects; column += 1) {
          if (random() > config.density) continue;
          const x = tileX + column * config.spacing;
          addRect(x, tileY, Math.min(config.spacing * config.scale * 0.22, config.tileWidth), config.tileHeight, palette[(column + Math.floor(random() * palette.length)) % palette.length]!, config.rotation, "Pattern stripe");
        }
      } else if (config.kind === "checker") {
        for (let row = 0; row < rows && objects.length < maxObjects; row += 1) {
          for (let column = 0; column < columns && objects.length < maxObjects; column += 1) {
            if ((row + column) % 2 !== 0 || random() > config.density) continue;
            addRect(tileX + column * config.spacing, tileY + row * config.spacing, config.spacing * config.scale, config.spacing * config.scale, palette[(row + column) % palette.length]!, config.rotation, "Pattern check");
          }
        }
      } else if (config.kind === "grid") {
        for (let column = 0; column <= columns && objects.length < maxObjects; column += 1) {
          addRect(tileX + column * config.spacing, tileY, Math.max(2, config.scale * 3), config.tileHeight, palette[column % palette.length]!, config.rotation, "Pattern grid");
        }
        for (let row = 0; row <= rows && objects.length < maxObjects; row += 1) {
          addRect(tileX, tileY + row * config.spacing, config.tileWidth, Math.max(2, config.scale * 3), palette[row % palette.length]!, config.rotation, "Pattern grid");
        }
      } else {
        for (let row = 0; row < rows && objects.length < maxObjects; row += 1) {
          for (let column = 0; column < columns && objects.length < maxObjects; column += 1) {
            if (random() > config.density) continue;
            const x = tileX + column * config.spacing + random() * Math.max(0, config.spacing - size);
            const y = tileY + row * config.spacing + random() * Math.max(0, config.spacing - size);
            const fill = palette[Math.floor(random() * palette.length)]!;
            if (config.kind === "dots") addEllipse(x, y, size, size, fill, config.rotation);
            else {
              const width = size * (0.6 + random() * 1.2);
              const height = size * (0.45 + random() * 0.9);
              if (random() > 0.5) addEllipse(x, y, width, height, fill, config.rotation + random() * 90);
              else addRect(x, y, width, height, fill, config.rotation + random() * 90, "Pattern confetti");
            }
          }
        }
      }
    }
  }
  return objects;
}
