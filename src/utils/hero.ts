import type { PostCollectionEntry } from "./types";
import type { PresetName, StylePreset } from "../config/images";
import { stylePresets } from "../config/images";

type PostCollection = PostCollectionEntry["collection"];

const collectionDefaults: Record<PostCollection, PresetName> = {
  blogPosts: "coverScrim",
  seriesPosts: "coverScrim",
  astrophotography: "fullBleedContain",
  page: "cover",
};

export function getHeroConfig(entry: PostCollectionEntry): StylePreset {
  const override = (entry.data as any).heroStyleOverride as
    | PresetName
    | undefined;
  const def = collectionDefaults[entry.collection] ?? "cover";
  const name = override ?? def;
  return stylePresets[name];
}
