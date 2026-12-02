import {
  DOCUMENT_FORMAT,
  DOCUMENT_SCHEMA_VERSION,
  type BlendMode,
  type DocumentBackground,
  type DocumentLayer,
  type DocumentObject,
  type HabiDocument,
} from "./model";

const BLEND_MODES: BlendMode[] = ["normal", "multiply", "screen", "overlay"];
const UNITS = ["px", "mm", "cm", "in"] as const;

export class DocumentFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DocumentFormatError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function validateLayer(value: unknown): value is DocumentLayer {
  if (!isRecord(value)) return false;
  return isNonEmptyString(value.id)
    && isNonEmptyString(value.name)
    && typeof value.visible === "boolean"
    && typeof value.locked === "boolean"
    && isFiniteNumber(value.opacity) && value.opacity >= 0 && value.opacity <= 1
    && BLEND_MODES.includes(value.blendMode as BlendMode);
}

function validateObject(value: unknown): value is DocumentObject {
  if (!isRecord(value)) return false;
  const baseValid = isNonEmptyString(value.id)
    && isNonEmptyString(value.layerId)
    && isNonEmptyString(value.name)
    && isFiniteNumber(value.x)
    && isFiniteNumber(value.y)
    && isFiniteNumber(value.width) && value.width > 0
    && isFiniteNumber(value.height) && value.height > 0
    && isFiniteNumber(value.rotation)
    && isFiniteNumber(value.opacity) && value.opacity >= 0 && value.opacity <= 1
    && typeof value.visible === "boolean"
    && typeof value.locked === "boolean";

  if (!baseValid) return false;

  switch (value.type) {
    case "rectangle":
      return isNonEmptyString(value.fill)
        && (value.stroke === null || typeof value.stroke === "string")
        && isFiniteNumber(value.strokeWidth) && value.strokeWidth >= 0
        && isFiniteNumber(value.cornerRadius) && value.cornerRadius >= 0;
    case "ellipse":
      return isNonEmptyString(value.fill)
        && (value.stroke === null || typeof value.stroke === "string")
        && isFiniteNumber(value.strokeWidth) && value.strokeWidth >= 0;
    case "text":
      return typeof value.text === "string"
        && isNonEmptyString(value.fontFamily)
        && isFiniteNumber(value.fontSize) && value.fontSize > 0
        && isFiniteNumber(value.fontWeight) && value.fontWeight >= 100 && value.fontWeight <= 900
        && isFiniteNumber(value.lineHeight) && value.lineHeight > 0
        && isFiniteNumber(value.letterSpacing)
        && ["left", "center", "right"].includes(String(value.textAlign))
        && isNonEmptyString(value.fill)
        && (value.stroke === undefined || value.stroke === null || typeof value.stroke === "string")
        && (value.strokeWidth === undefined || (isFiniteNumber(value.strokeWidth) && value.strokeWidth >= 0))
        && (value.fontStyle === undefined || ["normal", "italic"].includes(String(value.fontStyle)))
        && (value.underline === undefined || typeof value.underline === "boolean");
    case "image":
      return isNonEmptyString(value.assetId)
        && isNonEmptyString(value.mimeType)
        && isFiniteNumber(value.sourceWidth) && value.sourceWidth > 0
        && isFiniteNumber(value.sourceHeight) && value.sourceHeight > 0;
    default:
      return false;
  }
}

function validateBackground(value: unknown): value is DocumentBackground {
  if (!isRecord(value)) return false;
  if (value.type === "transparent") return true;
  return value.type === "solid" && isNonEmptyString(value.color);
}

export function assertValidDocument(value: unknown): asserts value is HabiDocument {
  if (!isRecord(value)) throw new DocumentFormatError("The project document must be an object.");
  if (value.format !== DOCUMENT_FORMAT) throw new DocumentFormatError("Unsupported project format.");
  if (value.version !== DOCUMENT_SCHEMA_VERSION) throw new DocumentFormatError("Unsupported project version.");
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.name)) {
    throw new DocumentFormatError("The project is missing its ID or name.");
  }
  if (!isFiniteNumber(value.width) || value.width <= 0
    || !isFiniteNumber(value.height) || value.height <= 0
    || !UNITS.includes(value.unit as (typeof UNITS)[number])
    || !isFiniteNumber(value.dpi) || value.dpi < 72 || value.dpi > 1200
    || !Number.isInteger(value.pixelWidth) || Number(value.pixelWidth) <= 0
    || !Number.isInteger(value.pixelHeight) || Number(value.pixelHeight) <= 0) {
    throw new DocumentFormatError("The project dimensions or resolution are invalid.");
  }
  if (value.colorProfile !== "srgb" || !validateBackground(value.background)) {
    throw new DocumentFormatError("The project color profile or background is unsupported.");
  }
  if (!Array.isArray(value.layers) || value.layers.length === 0 || !value.layers.every(validateLayer)) {
    throw new DocumentFormatError("The project contains an invalid layer list.");
  }
  if (!Array.isArray(value.objects) || !value.objects.every(validateObject)) {
    throw new DocumentFormatError("The project contains an invalid object list.");
  }
  if (!isFiniteNumber(value.createdAt) || !isFiniteNumber(value.updatedAt)) {
    throw new DocumentFormatError("The project timestamps are invalid.");
  }

  const layerIds = new Set((value.layers as DocumentLayer[]).map((layer) => layer.id));
  if (layerIds.size !== value.layers.length) {
    throw new DocumentFormatError("Layer IDs must be unique.");
  }
  const objectIds = new Set<string>();
  for (const object of value.objects as DocumentObject[]) {
    if (objectIds.has(object.id)) throw new DocumentFormatError("Object IDs must be unique.");
    if (!layerIds.has(object.layerId)) {
      throw new DocumentFormatError("Every object must reference an existing layer.");
    }
    objectIds.add(object.id);
  }
}

export function serializeDocument(document: unknown): string {
  assertValidDocument(document);
  return JSON.stringify(document);
}

export function deserializeDocument(serialized: string): HabiDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new DocumentFormatError("The project file is not valid JSON.");
  }
  if (isRecord(parsed) && Array.isArray(parsed.objects)) {
    parsed.objects = parsed.objects.map((object) => !isRecord(object) || object.type !== "text"
      ? object : { stroke: null, strokeWidth: 0, fontStyle: "normal", underline: false, ...object });
  }
  assertValidDocument(parsed);
  return parsed;
}
