declare module "virtual:local-research-theme" {
  const assets: Partial<
    Record<import("./theme").CharacterScene, import("./theme").CharacterAsset>
  >;
  export default assets;
}
