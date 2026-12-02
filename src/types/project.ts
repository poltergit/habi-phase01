import type { HabiDocument } from "@/engine/document/model";

export type Unit = "px" | "mm" | "cm" | "in";

export interface ProjectRecord {
  id: string;
  name: string;
  width: number;
  height: number;
  unit: Unit;
  dpi: number;
  createdAt: number;
  updatedAt: number;
  /** Versioned editable document payload; absent only on projects created before Phase 02. */
  documentJson?: string;
}
