export interface ImageInspection {
  sha256: string;
  perceptualHash: string;
  width: number;
  height: number;
  bytes: number;
  transparent: boolean | undefined;
  colors: { r: number; g: number; b: number }[];
  quality: string;
  extension: string;
}
export interface ResearchImport {
  file: string;
  id?: string;
  sourceURL?: string;
  imageURL?: string;
  series?: string;
  product?: string;
  type?: string;
  scenes?: string[];
  copyright?: string;
  personalUseBasis?: string;
}
export interface ImportResult {
  id?: string;
  file?: string;
  status: string;
  localPath?: string;
  width?: number;
  height?: number;
  reason?: string;
}
export function inspectImage(bytes: Buffer): Promise<ImageInspection>;
export function hashDistance(a: string, b: string): number;
export function importResearch(
  manifestFile: string,
  entries: ResearchImport[],
): Promise<ImportResult[]>;
