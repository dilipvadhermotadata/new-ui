export function transformProductType(productType) {
  return {
    id: productType.id,
    name: productType.name,
    type: productType.type,
    category: productType.category,
    assetTypeId: productType.assetTypeId,
    description: productType.description,
    canDelete: productType.deleteableOob,
    canEdit: productType.updatebleOob,
  }
}

export function transformProductTypeForServer(productType) {
  return {
    name: productType.name,
    type: productType.type,
    category: productType.category,
    assetTypeId: productType.assetTypeId,
    description: productType.description,
  }
}
