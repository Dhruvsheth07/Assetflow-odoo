import { Asset } from '../models/Asset';

/**
 * Auto-generates a unique asset tag in format AF-XXXX
 */
export const generateAssetTag = async (): Promise<string> => {
  const lastAsset = await Asset.findOne({}, { assetTag: 1 })
    .sort({ createdAt: -1 })
    .lean();

  let nextNum = 1;
  if (lastAsset?.assetTag) {
    const match = lastAsset.assetTag.match(/AF-(\d+)/);
    if (match) {
      nextNum = parseInt(match[1], 10) + 1;
    }
  }

  return `AF-${String(nextNum).padStart(4, '0')}`;
};
