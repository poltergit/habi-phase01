import "fake-indexeddb/auto";
import { Blob as NodeBlob } from "node:buffer";
import { describe, expect, it } from "vitest";
import type { ImageAssetRecord } from "@/engine/assets/image-asset";
import { deleteImageAsset, getImageAsset, listImageAssets } from "@/storage/indexeddb/image-assets";
import { IMAGE_ASSET_STORE, withStore } from "@/storage/indexeddb/database";

describe("image asset storage", () => {
  it("persists source bytes and thumbnail separately from document metadata", async () => {
    const source = new NodeBlob(["original-image-bytes"], { type: "image/png" });
    const thumbnail = new NodeBlob(["thumbnail-bytes"], { type: "image/png" });
    const record: ImageAssetRecord = {
      id: "asset-persistence-test",
      name: "front-art.png",
      mimeType: "image/png",
      sourceWidth: 1200,
      sourceHeight: 800,
      fileSize: source.size,
      createdAt: 100,
      provenance: { sourceAssetId: "original-reference", extractionMethod: "rectangular-crop", fidelity: "source-pixels" },
      source,
      thumbnail,
    };

    await withStore(IMAGE_ASSET_STORE, "readwrite", (store) => store.put(record));
    const restored = await getImageAsset(record.id);

    expect(restored?.name).toBe("front-art.png");
    expect(restored?.source).toBeInstanceOf(NodeBlob);
    expect(restored?.thumbnail).toBeInstanceOf(NodeBlob);
    expect(restored?.source.size).toBe(source.size);
    expect(restored?.thumbnail.size).toBe(thumbnail.size);
    expect(await listImageAssets()).toEqual([{
      id: record.id,
      name: record.name,
      mimeType: record.mimeType,
      sourceWidth: record.sourceWidth,
      sourceHeight: record.sourceHeight,
      fileSize: record.fileSize,
      createdAt: record.createdAt,
      provenance: record.provenance,
    }]);
  });


  it("persists segmented-source provenance for transparent derivatives", async () => {
    const record: ImageAssetRecord = {
      id: "asset-transparent-provenance",
      name: "logo-cutout.png",
      mimeType: "image/png",
      sourceWidth: 320,
      sourceHeight: 180,
      fileSize: 12,
      createdAt: 200,
      provenance: {
        sourceAssetId: "original-reference",
        extractionMethod: "border-connected-background-removal",
        fidelity: "segmented-source-pixels",
      },
      source: new NodeBlob(["transparent-png"], { type: "image/png" }),
      thumbnail: new NodeBlob(["thumbnail"], { type: "image/png" }),
    };

    await withStore(IMAGE_ASSET_STORE, "readwrite", (store) => store.put(record));

    expect((await getImageAsset(record.id))?.provenance).toEqual(record.provenance);
    expect((await listImageAssets()).find((asset) => asset.id === record.id)?.provenance).toEqual(record.provenance);
  });

  it("deletes an asset without affecting other records", async () => {
    const makeRecord = (id: string): ImageAssetRecord => ({
      id,
      name: `${id}.png`,
      mimeType: "image/png",
      sourceWidth: 10,
      sourceHeight: 10,
      fileSize: 1,
      createdAt: 100,
      source: new NodeBlob(["x"], { type: "image/png" }),
      thumbnail: new NodeBlob(["x"], { type: "image/png" }),
    });
    await withStore(IMAGE_ASSET_STORE, "readwrite", (store) => store.put(makeRecord("asset-delete-a")));
    await withStore(IMAGE_ASSET_STORE, "readwrite", (store) => store.put(makeRecord("asset-delete-b")));

    await deleteImageAsset("asset-delete-a");

    expect(await getImageAsset("asset-delete-a")).toBeNull();
    expect((await getImageAsset("asset-delete-b"))?.name).toBe("asset-delete-b.png");
  });
});
