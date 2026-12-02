import { PROJECT_FORMAT_VERSION } from "@/lib/brand";
import { toPixels, validateNewDocument, type NewDocumentInput } from "./new-document";
import type { Unit } from "@/types/project";

export const DOCUMENT_FORMAT = "apparel-design-document" as const;
export const DOCUMENT_SCHEMA_VERSION = PROJECT_FORMAT_VERSION;

export type BlendMode = "normal" | "multiply" | "screen" | "overlay";

export interface DocumentLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: BlendMode;
}

export interface ObjectTransform {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
}

interface BaseDocumentObject extends ObjectTransform {
  id: string;
  layerId: string;
  name: string;
}

export interface RectangleObject extends BaseDocumentObject {
  type: "rectangle";
  fill: string;
  stroke: string | null;
  strokeWidth: number;
  cornerRadius: number;
}

export interface EllipseObject extends BaseDocumentObject {
  type: "ellipse";
  fill: string;
  stroke: string | null;
  strokeWidth: number;
}

export interface TextObject extends BaseDocumentObject {
  type: "text";
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number;
  textAlign: "left" | "center" | "right";
  fill: string;
  stroke: string | null;
  strokeWidth: number;
  fontStyle: "normal" | "italic";
  underline: boolean;
}

export interface ImageObject extends BaseDocumentObject {
  type: "image";
  assetId: string;
  mimeType: string;
  sourceWidth: number;
  sourceHeight: number;
}

export type DocumentObject = RectangleObject | EllipseObject | TextObject | ImageObject;

export type DocumentObjectPatch = Partial<ObjectTransform> & {
  name?: string;
  fill?: string;
  stroke?: string | null;
  strokeWidth?: number;
  cornerRadius?: number;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: "left" | "center" | "right";
  fontStyle?: "normal" | "italic";
  underline?: boolean;
};

export type RepeatPatternKind = "dots" | "stripes" | "checker" | "grid" | "confetti";

export interface RepeatPatternConfig {
  kind: RepeatPatternKind;
  seed: string;
  tileWidth: number;
  tileHeight: number;
  spacing: number;
  scale: number;
  density: number;
  rotation: number;
  palette: string[];
}

export interface RepeatPatternDefinition {
  id: string;
  name: string;
  layerId: string;
  config: RepeatPatternConfig;
  objectIds: string[];
}

export type DocumentBackground =
  | { type: "transparent" }
  | { type: "solid"; color: string };

export interface HabiDocument {
  format: typeof DOCUMENT_FORMAT;
  version: typeof DOCUMENT_SCHEMA_VERSION;
  id: string;
  name: string;
  width: number;
  height: number;
  unit: Unit;
  dpi: number;
  pixelWidth: number;
  pixelHeight: number;
  colorProfile: "srgb";
  background: DocumentBackground;
  layers: DocumentLayer[];
  objects: DocumentObject[];
  patterns: RepeatPatternDefinition[];
  createdAt: number;
  updatedAt: number;
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  throw new Error("A secure random ID generator is not available in this environment.");
}

export function createDocument(
  input: NewDocumentInput,
  options: { id?: string; layerId?: string; now?: number } = {},
): HabiDocument {
  const validation = validateNewDocument(input);
  if (!validation.ok) {
    throw new Error(Object.values(validation.errors).filter(Boolean).join(" "));
  }

  const value = validation.value;
  const now = options.now ?? Date.now();
  const pixelWidth = Math.round(toPixels(value.width, value.unit, value.dpi));
  const pixelHeight = Math.round(toPixels(value.height, value.unit, value.dpi));
  const id = options.id ?? createId();
  const layerId = options.layerId ?? createId();

  if (pixelWidth < 1 || pixelHeight < 1) {
    throw new Error("Document dimensions must resolve to at least one pixel.");
  }
  if (!id.trim() || !layerId.trim() || !Number.isFinite(now)) {
    throw new Error("Document identity and timestamps must be valid.");
  }

  return {
    format: DOCUMENT_FORMAT,
    version: DOCUMENT_SCHEMA_VERSION,
    id,
    name: value.name,
    width: value.width,
    height: value.height,
    unit: value.unit,
    dpi: value.dpi,
    pixelWidth,
    pixelHeight,
    colorProfile: "srgb",
    background: { type: "transparent" },
    layers: [{
      id: layerId,
      name: "Layer 1",
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: "normal",
    }],
    objects: [],
    patterns: [],
    createdAt: now,
    updatedAt: now,
  };
}
