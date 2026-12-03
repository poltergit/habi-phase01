import {
  createImageAssetId,
  getImageAssetDisplayName,
  IMAGE_THUMBNAIL_EDGE,
  MAX_IMAGE_DIMENSION,
  type ImageAssetMetadata,
  type ImageAssetRecord,
  type ImageAssetProvenance,
  validateImageFile,
} from "@/engine/assets/image-asset";
import { IMAGE_ASSET_STORE, withStore } from "./database";

function createThumbnail(bitmap: ImageBitmap): Promise<Blob> {
  const scale = Math.min(1, IMAGE_THUMBNAIL_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return Promise.reject(new Error("Could not prepare the image thumbnail."));
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode the image thumbnail."));
    }, "image/png");
  });
}

/** Imports an image into the local asset library without modifying its source bytes. */
export async function addImageAsset(file: File, provenance?: ImageAssetProvenance): Promise<ImageAssetMetadata> {
  const issues = validateImageFile(file);
  if (issues.length) throw new Error(issues.join(" "));

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("The selected file could not be decoded as an image.");
  }

  try {
    const sourceWidth = bitmap.width;
    const sourceHeight = bitmap.height;
    if (sourceWidth < 1 || sourceHeight < 1 || sourceWidth > MAX_IMAGE_DIMENSION || sourceHeight > MAX_IMAGE_DIMENSION) {
      throw new Error(`Image dimensions must be between 1 and ${MAX_IMAGE_DIMENSION.toLocaleString()} pixels on each side.`);
    }

    const thumbnail = await createThumbnail(bitmap);
    const metadata: ImageAssetMetadata = {
      id: createImageAssetId(),
      name: getImageAssetDisplayName(file.name),
      mimeType: file.type as ImageAssetMetadata["mimeType"],
      sourceWidth,
      sourceHeight,
      fileSize: file.size,
      createdAt: Date.now(),
      ...(provenance ? { provenance } : {}),
    };
    const record: ImageAssetRecord = { ...metadata, source: file, thumbnail };
    await withStore(IMAGE_ASSET_STORE, "readwrite", (store) => store.add(record));
    return metadata;
  } finally {
    bitmap.close();
  }
}

export async function getImageAsset(id: string): Promise<ImageAssetRecord | null> {
  return (await withStore<ImageAssetRecord | undefined>(IMAGE_ASSET_STORE, "readonly", (store) => store.get(id))) ?? null;
}

export async function listImageAssets(): Promise<ImageAssetMetadata[]> {
  const records = await withStore<ImageAssetRecord[]>(IMAGE_ASSET_STORE, "readonly", (store) => store.getAll());
  return records
    .map(({ id, name, mimeType, sourceWidth, sourceHeight, fileSize, createdAt, provenance }) => ({
      id, name, mimeType, sourceWidth, sourceHeight, fileSize, createdAt, ...(provenance ? { provenance } : {}),
    }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteImageAsset(id: string): Promise<void> {
  await withStore(IMAGE_ASSET_STORE, "readwrite", (store) => store.delete(id));
}
