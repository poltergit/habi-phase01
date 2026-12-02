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
}
