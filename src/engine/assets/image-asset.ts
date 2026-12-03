export const SUPPORTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export type SupportedImageType = (typeof SUPPORTED_IMAGE_TYPES)[number];

export const MAX_IMAGE_FILE_BYTES = 40 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 12000;
export const IMAGE_THUMBNAIL_EDGE = 384;

export interface ImageAssetProvenance {
  sourceAssetId: string;
  extractionMethod: "rectangular-crop" | "border-connected-background-removal";
  fidelity: "source-pixels" | "segmented-source-pixels";
}

export interface ImageAssetMetadata {
  id: string;
  name: string;
  mimeType: SupportedImageType;
  sourceWidth: number;
  sourceHeight: number;
  fileSize: number;
  createdAt: number;
  provenance?: ImageAssetProvenance;
}

export interface ImageAssetRecord extends ImageAssetMetadata {
  source: Blob;
  thumbnail: Blob;
}

export interface ImageFileLike {
  name: string;
  type: string;
  size: number;
}

export function validateImageFile(file: ImageFileLike): string[] {
  const issues: string[] = [];
  if (!SUPPORTED_IMAGE_TYPES.includes(file.type as SupportedImageType)) {
    issues.push("Use a PNG, JPEG, or WebP image.");
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    issues.push("The selected image is empty or invalid.");
  } else if (file.size > MAX_IMAGE_FILE_BYTES) {
    issues.push("Images must be 40 MB or smaller.");
  }
  if (!file.name.trim()) issues.push("The image must have a file name.");
  return issues;
}

export function createImageAssetId(): string {
  if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") {
    throw new Error("A secure random ID generator is not available in this environment.");
  }
  return crypto.randomUUID();
}

export function getImageAssetDisplayName(name: string): string {
  const cleaned = name.replace(/[\\/]+/g, "-").replace(/[<>:"|?*\u0000-\u001f]/g, "").trim();
  return cleaned.slice(0, 120) || "Untitled image";
}
