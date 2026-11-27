import privateResearchAssets from "virtual:local-research-theme";
export interface CharacterAsset {
  src: string;
  alt: string;
  credit: string;
  source: string;
  scope: "local-research";
}
export type CharacterScene =
  | "hero"
  | "empty"
  | "search"
  | "waiting"
  | "preparing"
  | "completed"
  | "success";
// Vite supplies these ONLY to the loopback visual-review dev server.
// Production builds receive {} and never import or emit reference image files.
export const characterAssets: Partial<Record<CharacterScene, CharacterAsset>> =
  privateResearchAssets;
