import {
  DOCUMENT_FORMAT,
  DEFAULT_COLORWAYS,
  GARMENT_COLOR_ROLES,
  type DocumentColorway,
  DOCUMENT_SCHEMA_VERSION,
  type BlendMode,
  type DocumentBackground,
  type DocumentLayer,
  type DocumentObject,
  type HabiDocument,
  type RepeatPatternDefinition,
  type RepeatPatternKind,
  type DocumentPlayerKit,
  GARMENT_PANEL_TYPES,
  type GarmentPanel,
  type DocumentMockupGuide,
} from "./model";

const BLEND_MODES: BlendMode[] = ["normal", "multiply", "screen", "overlay", "darken", "lighten", "color-dodge", "color-burn", "hard-light", "soft-light", "difference", "exclusion"];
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
    && (value.flipX === undefined || typeof value.flipX === "boolean")
    && (value.flipY === undefined || typeof value.flipY === "boolean")
    && isFiniteNumber(value.opacity) && value.opacity >= 0 && value.opacity <= 1
    && typeof value.visible === "boolean"
    && typeof value.locked === "boolean"
    && (value.colorRole === undefined || GARMENT_COLOR_ROLES.includes(value.colorRole as (typeof GARMENT_COLOR_ROLES)[number]))
    && (value.panelId === undefined || isNonEmptyString(value.panelId))
    && (value.mockupGuideId === undefined || isNonEmptyString(value.mockupGuideId));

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
        && isFiniteNumber(value.sourceHeight) && value.sourceHeight > 0
        && (value.cropLeft === undefined || (isFiniteNumber(value.cropLeft) && value.cropLeft >= 0 && value.cropLeft < 1))
        && (value.cropTop === undefined || (isFiniteNumber(value.cropTop) && value.cropTop >= 0 && value.cropTop < 1))
        && (value.cropWidth === undefined || (isFiniteNumber(value.cropWidth) && value.cropWidth > 0 && value.cropWidth <= 1))
        && (value.cropHeight === undefined || (isFiniteNumber(value.cropHeight) && value.cropHeight > 0 && value.cropHeight <= 1))
        && (Number(value.cropLeft ?? 0) + Number(value.cropWidth ?? 1) <= 1.000001)
        && (Number(value.cropTop ?? 0) + Number(value.cropHeight ?? 1) <= 1.000001)
        && (value.brightness === undefined || (isFiniteNumber(value.brightness) && value.brightness >= -1 && value.brightness <= 1))
        && (value.contrast === undefined || (isFiniteNumber(value.contrast) && value.contrast >= -1 && value.contrast <= 1))
        && (value.saturation === undefined || (isFiniteNumber(value.saturation) && value.saturation >= -1 && value.saturation <= 1));
    default:
      return false;
  }
}

function validatePattern(value: unknown): value is RepeatPatternDefinition {
  if (!isRecord(value) || !isRecord(value.config)) return false;
  const config = value.config;
  const kinds: RepeatPatternKind[] = ["dots", "stripes", "checker", "grid", "confetti"];
  return isNonEmptyString(value.id)
    && isNonEmptyString(value.name)
    && isNonEmptyString(value.layerId)
    && kinds.includes(config.kind as RepeatPatternKind)
    && typeof config.seed === "string" && config.seed.length <= 120
    && isFiniteNumber(config.tileWidth) && config.tileWidth >= 32 && config.tileWidth <= 10000
    && isFiniteNumber(config.tileHeight) && config.tileHeight >= 32 && config.tileHeight <= 10000
    && isFiniteNumber(config.spacing) && config.spacing >= 8 && config.spacing <= 2000
    && isFiniteNumber(config.scale) && config.scale > 0 && config.scale <= 4
    && isFiniteNumber(config.density) && config.density >= 0 && config.density <= 1
    && isFiniteNumber(config.rotation)
    && Array.isArray(config.palette) && config.palette.length > 0 && config.palette.length <= 8
    && config.palette.every((color) => typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color))
    && Array.isArray(value.objectIds)
    && value.objectIds.every(isNonEmptyString)
    && new Set(value.objectIds).size === value.objectIds.length;
}

function validatePlayerKit(value: unknown): value is DocumentPlayerKit {
  if (!isRecord(value) || !Array.isArray(value.objectIds)) return false;
  return isNonEmptyString(value.id) && isNonEmptyString(value.playerName)
    && /^[0-9]{1,3}$/.test(String(value.number))
    && ["front-center", "back-center", "left-sleeve", "right-sleeve"].includes(String(value.placement))
    && ["player-number", "varsity-outline", "speedline", "condensed-stack"].includes(String(value.presetId))
    && value.objectIds.length === 2 && value.objectIds.every(isNonEmptyString)
    && new Set(value.objectIds).size === value.objectIds.length
    && isFiniteNumber(value.createdAt) && isFiniteNumber(value.updatedAt);
}

function validateGarmentPanel(value: unknown): value is GarmentPanel {
  if (!isRecord(value)) return false;
  return isNonEmptyString(value.id) && isNonEmptyString(value.name)
    && GARMENT_PANEL_TYPES.includes(value.type as (typeof GARMENT_PANEL_TYPES)[number])
    && (value.width === null || (isFiniteNumber(value.width) && value.width > 0))
    && (value.height === null || (isFiniteNumber(value.height) && value.height > 0))
    && isFiniteNumber(value.seamAllowance) && value.seamAllowance >= 0
    && (value.grainAngle === undefined || (isFiniteNumber(value.grainAngle) && value.grainAngle >= -180 && value.grainAngle <= 180))
    && (value.outline === undefined || ["rectangle", "trapezoid", "tapered", "angled"].includes(String(value.outline)))
    && (value.notches === undefined || (Array.isArray(value.notches) && value.notches.length <= 40 && value.notches.every((notch) => isRecord(notch) && typeof notch.id === "string" && notch.id.trim().length > 0 && ["top", "right", "bottom", "left"].includes(String(notch.edge)) && isFiniteNumber(notch.position) && notch.position >= 0 && notch.position <= 100 && ["single", "double"].includes(String(notch.kind))) && new Set(value.notches.map((notch) => (notch as Record<string, unknown>).id)).size === value.notches.length))
    && typeof value.notes === "string" && value.notes.length <= 1000
    && isFiniteNumber(value.createdAt) && isFiniteNumber(value.updatedAt);
}

function validateMockupGuide(value: unknown): value is DocumentMockupGuide {
  if (!isRecord(value)) return false;
  return isNonEmptyString(value.id) && isNonEmptyString(value.name)
    && [value.x, value.y, value.width, value.height].every(isFiniteNumber)
    && Number(value.x) >= 0 && Number(value.y) >= 0
    && Number(value.width) > 0 && Number(value.height) > 0
    && Number(value.x) + Number(value.width) <= 20000
    && Number(value.y) + Number(value.height) <= 20000
    && ["rectangle", "rounded", "ellipse", "diamond"].includes(String(value.shape))
    && typeof value.color === "string" && /^#[0-9a-f]{6}$/i.test(value.color);
}

function validateColorway(value: unknown): value is DocumentColorway {
  if (!isRecord(value) || !isRecord(value.colors)) return false;
  const colors = value.colors as Record<string, unknown>;
  return isNonEmptyString(value.id) && isNonEmptyString(value.name)
    && typeof value.description === "string" && typeof value.builtin === "boolean"
    && isFiniteNumber(value.createdAt) && isFiniteNumber(value.updatedAt)
    && GARMENT_COLOR_ROLES.every((role) => typeof colors[role] === "string" && /^#[0-9a-f]{6}$/i.test(colors[role] as string));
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
  if (value.mockupGuides !== undefined && (!Array.isArray(value.mockupGuides) || value.mockupGuides.length > 40 || !value.mockupGuides.every(validateMockupGuide))) {
    throw new DocumentFormatError("The project contains invalid mockup guide data.");
  }
  if (value.mockupGuides && new Set((value.mockupGuides as DocumentMockupGuide[]).map((guide) => guide.id)).size !== value.mockupGuides.length) {
    throw new DocumentFormatError("Mockup guide IDs must be unique.");
  }
  if (!Array.isArray(value.patterns) || !value.patterns.every(validatePattern)) {
    throw new DocumentFormatError("The project contains an invalid repeat-pattern definition.");
  }
  if (!Array.isArray(value.panels) || !value.panels.every(validateGarmentPanel)
    || !(value.activePanelId === null || isNonEmptyString(value.activePanelId))) {
    throw new DocumentFormatError("The project contains an invalid garment panel collection.");
  }
  if (new Set((value.panels as GarmentPanel[]).map((item) => item.id)).size !== value.panels.length) {
    throw new DocumentFormatError("Garment panel IDs must be unique.");
  }
  if (value.activePanelId !== null && !(value.panels as GarmentPanel[]).some((item) => item.id === value.activePanelId)) {
    throw new DocumentFormatError("The active garment panel must exist in the project.");
  }
  if (!Array.isArray(value.playerKits) || !value.playerKits.every(validatePlayerKit)) {
    throw new DocumentFormatError("The project contains an invalid player-kit collection.");
  }
  if (new Set((value.playerKits as DocumentPlayerKit[]).map((item) => item.id)).size !== value.playerKits.length) {
    throw new DocumentFormatError("Player-kit IDs must be unique.");
  }
  if (!Array.isArray(value.colorways) || value.colorways.length === 0 || !value.colorways.every(validateColorway) || !isNonEmptyString(value.activeColorwayId)) {
    throw new DocumentFormatError("The project contains an invalid colorway collection.");
  }
  if (new Set((value.colorways as DocumentColorway[]).map((item) => item.id)).size !== value.colorways.length || !(value.colorways as DocumentColorway[]).some((item) => item.id === value.activeColorwayId)) {
    throw new DocumentFormatError("Colorway IDs must be unique and the active colorway must exist.");
  }
  if (value.mockup !== undefined) {
    if (!isRecord(value.mockup) || !isNonEmptyString(value.mockup.templateId) || !isNonEmptyString(value.mockup.category)
      || !Array.isArray(value.mockup.views) || value.mockup.views.length === 0 || value.mockup.views.length > 12
      || !value.mockup.views.every((view) => isNonEmptyString(view) && view.length <= 40)) {
      throw new DocumentFormatError("The project mockup reference is invalid.");
    }
  }
  if (!isFiniteNumber(value.createdAt) || !isFiniteNumber(value.updatedAt)) {
    throw new DocumentFormatError("The project timestamps are invalid.");
  }

  const layerIds = new Set((value.layers as DocumentLayer[]).map((layer) => layer.id));
  if (layerIds.size !== value.layers.length) {
    throw new DocumentFormatError("Layer IDs must be unique.");
  }
  const patternIds = new Set<string>();
  for (const pattern of value.patterns as RepeatPatternDefinition[]) {
    if (patternIds.has(pattern.id)) throw new DocumentFormatError("Pattern IDs must be unique.");
    if (!layerIds.has(pattern.layerId)) throw new DocumentFormatError("Every pattern must reference an existing layer.");
    patternIds.add(pattern.id);
  }
  const panelIds = new Set((value.panels as GarmentPanel[]).map((panel) => panel.id));
  const mockupGuideIds = new Set(((value.mockupGuides ?? []) as DocumentMockupGuide[]).map((guide) => guide.id));
  const objectIds = new Set<string>();
  for (const object of value.objects as DocumentObject[]) {
    if (objectIds.has(object.id)) throw new DocumentFormatError("Object IDs must be unique.");
    if (!layerIds.has(object.layerId)) {
      throw new DocumentFormatError("Every object must reference an existing layer.");
    }
    if (object.panelId !== undefined && !panelIds.has(object.panelId)) throw new DocumentFormatError("Every panel-assigned object must reference an existing garment panel.");
    if (object.mockupGuideId !== undefined && !mockupGuideIds.has(object.mockupGuideId)) throw new DocumentFormatError("Every mockup-assigned object must reference an existing mockup area.");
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
  if (isRecord(parsed) && !Array.isArray(parsed.patterns)) parsed.patterns = [];
  if (isRecord(parsed) && !Array.isArray(parsed.playerKits)) parsed.playerKits = [];
  if (isRecord(parsed) && !Array.isArray(parsed.panels)) { parsed.panels = []; parsed.activePanelId = null; }
  if (isRecord(parsed) && parsed.activePanelId === undefined) parsed.activePanelId = null;
  if (isRecord(parsed) && (!Array.isArray(parsed.colorways) || parsed.colorways.length === 0)) {
    parsed.colorways = DEFAULT_COLORWAYS.map((item) => ({ ...item, colors: { ...item.colors } }));
    parsed.activeColorwayId = DEFAULT_COLORWAYS[0]!.id;
  }
  if (isRecord(parsed) && Array.isArray(parsed.objects)) {
    parsed.objects = parsed.objects.map((object) => !isRecord(object) || object.type !== "text"
      ? object : { stroke: null, strokeWidth: 0, fontStyle: "normal", underline: false, ...object });
  }
  assertValidDocument(parsed);
  return parsed;
}
