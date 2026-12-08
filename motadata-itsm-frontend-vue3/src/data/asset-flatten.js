import { transformProperties, transformDiscoveryComponentRestProperties } from './asset'

export function flattenAssetItem(item) {
  if (!item || typeof item !== 'object') return item
  const rest = item.assetRest || {}
  const fvd = rest.fieldValueDetails || item.fieldValueDetails || {}
  const fvdAssetType =
    rest.fieldValueDetailsForAssetType || item.fieldValueDetailsForAssetType || {}
  const propsList = rest.assetPropertyGroupRestList || item.assetPropertyGroupRestList
  const groupProps = propsList ? transformProperties(propsList) : {}
  const discoveryList =
    rest.discoveryComponentRestList || item.discoveryComponentRestList
  const discoveryProps = discoveryList
    ? transformDiscoveryComponentRestProperties(discoveryList)
    : {}
  return {
    ...rest,
    ...fvd,
    ...fvdAssetType,
    ...groupProps,
    ...discoveryProps,
    ...item,
  }
}

export function flattenAssetItems(items) {
  if (!Array.isArray(items)) return items
  return items.map(flattenAssetItem)
}
