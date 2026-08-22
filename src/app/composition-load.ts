export interface CompositionLoadState {
  key: string;
  loadedAssetIds: ReadonlySet<string>;
  failedAssetId: string | null;
}

export type CompositionLoadEvent =
  | { type: "loaded"; key: string; assetId: string }
  | { type: "failed"; key: string; assetId: string };

export function updateCompositionLoadState(state: CompositionLoadState, event: CompositionLoadEvent): CompositionLoadState {
  if (event.key !== state.key || state.failedAssetId) return state;
  if (event.type === "failed") return { ...state, failedAssetId: event.assetId };
  if (state.loadedAssetIds.has(event.assetId)) return state;
  const loadedAssetIds = new Set(state.loadedAssetIds); loadedAssetIds.add(event.assetId);
  return { ...state, loadedAssetIds };
}

const loadedAppearanceAssets = new Set<string>();

export const hasCachedAppearanceAsset = (src: string) => loadedAppearanceAssets.has(src);
export const cacheAppearanceAsset = (src: string) => loadedAppearanceAssets.add(src);
export const resetAppearanceAssetCacheForTests = () => loadedAppearanceAssets.clear();
