import { PROJECT_FORMAT_VERSION } from "@/lib/brand";
import { toPixels, validateNewDocument, type NewDocumentInput } from "./new-document";
import type { Unit } from "@/types/project";

export const DOCUMENT_FORMAT = "apparel-design-document" as const;
export const DOCUMENT_SCHEMA_VERSION = PROJECT_FORMAT_VERSION;

export type BlendMode = "normal" | "multiply" | "screen" | "overlay" | "darken" | "lighten" | "color-dodge" | "color-burn" | "hard-light" | "soft-light" | "difference" | "exclusion";
export const GARMENT_COLOR_ROLES = ["body", "sleeve", "trim", "accent", "number", "lettering", "detail"] as const;
export type GarmentColorRole = (typeof GARMENT_COLOR_ROLES)[number];
export interface ColorwayPalette { body: string; sleeve: string; trim: string; accent: string; number: string; lettering: string; detail: string; }
export interface DocumentColorway { id: string; name: string; description: string; builtin: boolean; colors: ColorwayPalette; createdAt: number; updatedAt: number; }
export const DEFAULT_COLORWAYS: DocumentColorway[] = [
{ id:"colorway-home",name:"Home · Voltage",description:"Electric navy with bright team contrast",builtin:true,colors:{body:"#111827",sleeve:"#1F3A5F",trim:"#F5B942",accent:"#7F9CF5",number:"#FFFFFF",lettering:"#E8F1FF",detail:"#A8B7D8"},createdAt:0,updatedAt:0 },
{ id:"colorway-away",name:"Away · Chalk",description:"Clean light base with decisive dark details",builtin:true,colors:{body:"#F4F5F7",sleeve:"#DDE3EA",trim:"#17263D",accent:"#D83A42",number:"#17263D",lettering:"#26384F",detail:"#7B8794"},createdAt:0,updatedAt:0 },
{ id:"colorway-third",name:"Third · Signal",description:"Warm signal tones for a standout alternate",builtin:true,colors:{body:"#24313B",sleeve:"#354C56",trim:"#F0A35E",accent:"#E36B5D",number:"#FFF1D6",lettering:"#F7D7B5",detail:"#9FB5B2"},createdAt:0,updatedAt:0 },
{ id:"colorway-stealth",name:"Stealth · Mono",description:"Monochrome foundation with restrained metallic contrast",builtin:true,colors:{body:"#17191D",sleeve:"#292D33",trim:"#777F89",accent:"#B9C0C9",number:"#F2F3F4",lettering:"#D7DBE0",detail:"#8C949E"},createdAt:0,updatedAt:0 },
{ id:"colorway-club",name:"Club · Heritage",description:"Classic athletic colors with a confident warm accent",builtin:true,colors:{body:"#173B35",sleeve:"#24584D",trim:"#E8D9B5",accent:"#D46A45",number:"#FFF8E9",lettering:"#E8D9B5",detail:"#91B3A2"},createdAt:0,updatedAt:0 }
];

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
  /** Horizontal and vertical reflection, like a graphics editor Flip control. */
  flipX?: boolean;
  flipY?: boolean;
  opacity: number;
  visible: boolean;
  locked: boolean;
}

interface BaseDocumentObject extends ObjectTransform {
  id: string;
  panelId?: string;
  /** Reusable garment print-area assignment; assigned artwork is clipped to this boundary. */
  mockupGuideId?: string;
  /** View-specific artwork; omitted means shared across every mockup view. */
  mockupView?: string;
  colorRole?: GarmentColorRole;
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
  /** Non-destructive crop rectangle, normalized to the original image bounds. */
  cropLeft?: number;
  cropTop?: number;
  cropWidth?: number;
  cropHeight?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
}

export type DocumentObject = RectangleObject | EllipseObject | TextObject | ImageObject;

export type DocumentObjectPatch = Partial<ObjectTransform> & {
  name?: string;
  colorRole?: GarmentColorRole;
  panelId?: string;
  mockupGuideId?: string;
  mockupView?: string;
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
  cropLeft?: number;
  cropTop?: number;
  cropWidth?: number;
  cropHeight?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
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

export type PlayerKitPlacement = "front-center" | "back-center" | "left-sleeve" | "right-sleeve";
export type PlayerKitPresetId = "player-number" | "varsity-outline" | "speedline" | "condensed-stack";
export interface DocumentPlayerKit {
  id: string;
  playerName: string;
  number: string;
  placement: PlayerKitPlacement;
  presetId: PlayerKitPresetId;
  objectIds: string[];
  createdAt: number;
  updatedAt: number;
}
export const GARMENT_PANEL_TYPES = ["front-body", "back-body", "left-sleeve", "right-sleeve", "collar", "cuff", "pocket", "custom"] as const;
export type GarmentPanelType = (typeof GARMENT_PANEL_TYPES)[number];
export type GarmentPanelEdge = "top" | "right" | "bottom" | "left";
export interface GarmentPanelNotch {
  id: string;
  edge: GarmentPanelEdge;
  /** Position along the selected edge, expressed as a percentage from 0 to 100. */
  position: number;
  kind: "single" | "double";
}
export type GarmentPanelOutline = "rectangle" | "trapezoid" | "tapered" | "angled";
export interface GarmentPanel {
  id: string; name: string; type: GarmentPanelType; width: number | null; height: number | null;
  /** Four-sided schematic outline preset; omitted in older files means rectangle. */
  outline?: GarmentPanelOutline;
  seamAllowance: number;
  /** User-entered grainline angle in degrees; 0° follows panel height, 90° follows panel width. */
  grainAngle?: number;
  /** User-defined alignment notches along panel edges. */
  notches?: GarmentPanelNotch[];
  notes: string; createdAt: number; updatedAt: number;
}

export type DocumentBackground =
  | { type: "transparent" }
  | { type: "solid"; color: string };

export interface DocumentMockupGuide {
  id: string;
  name: string;
  /** Garment view this guide belongs to; omitted means shared across views. */
  mockupView?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: "rectangle" | "rounded" | "ellipse" | "diamond";
  color: string;
}

export interface DocumentMockupReference {
  templateId: string;
  category: string;
  garmentColor?: string;
  views: string[];
  /** Reusable blank garment image data URLs keyed by view. */
  viewImages?: Record<string, string>;
}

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
  playerKits: DocumentPlayerKit[];
  panels: GarmentPanel[];
  activePanelId: string | null;
  colorways: DocumentColorway[];
  activeColorwayId: string;
  /** Source reusable mockup setup, when this project was created from Mockup Studio. */
  mockup?: DocumentMockupReference;
  /** Non-printing visual guides copied from the source mockup template. */
  mockupGuides?: DocumentMockupGuide[];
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
    playerKits: [],
    panels: [],
    activePanelId: null,
    colorways: DEFAULT_COLORWAYS.map((item) => ({ ...item, colors: { ...item.colors } })),
    activeColorwayId: DEFAULT_COLORWAYS[0]!.id,
    createdAt: now,
    updatedAt: now,
  };
}
