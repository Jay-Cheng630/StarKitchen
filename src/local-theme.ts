import type { CharacterAsset, CharacterScene } from "./theme";
import type { LocalReference, ReferenceScene } from "./local-reference";

export const sceneRoles: Record<ReferenceScene, CharacterScene> = {
  basket: "empty",
  empty: "search",
  orders: "waiting",
  success: "success",
  preparing: "preparing",
  completed: "completed",
};
export function resolveLocalTheme(
  defaults: Partial<Record<CharacterScene, CharacterAsset>>,
  hero: LocalReference | null,
  heroURL: string,
  images: Partial<Record<ReferenceScene, LocalReference>>,
  urls: Partial<Record<ReferenceScene, string>>,
): Partial<Record<CharacterScene, CharacterAsset>> {
  const assets = { ...defaults };
  const asset = (image: LocalReference, src: string): CharacterAsset => ({
    src,
    alt: `本机研究参考：${image.name}`,
    source: image.source,
    credit: "版权归原权利人，仅本机研究",
    scope: "local-research",
  });
  if (hero && heroURL) {
    assets.hero = asset(hero, heroURL);
    for (const scene of hero.scenes ?? [])
      assets[sceneRoles[scene]] = asset(hero, heroURL);
  }
  for (const scene of Object.keys(sceneRoles) as ReferenceScene[]) {
    const image = images[scene],
      src = urls[scene];
    if (image && src) assets[sceneRoles[scene]] = asset(image, src);
  }
  return assets;
}
