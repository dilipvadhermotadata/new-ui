export function transformQRCodeLabelTemplate(labelTemplate) {
  return {
    id: labelTemplate.id,
    name: labelTemplate.name,
    description: labelTemplate.description,
    printFormat: labelTemplate.printFormat,
    assetTypeId: labelTemplate.assetTypeId,
    default: labelTemplate.isDefault,
    enabled: labelTemplate.enabled,
    labelWidth: labelTemplate.labelWidth,
    labelHeight: labelTemplate.labelHeight,
    noOfLabelsPerRow: labelTemplate.noOfLabelsPerRow,
    gapBetweenLabels: labelTemplate.gapBetweenLabels,
    attribute: labelTemplate.attribute,
    canDelete: labelTemplate.deleteableOob,
    canEdit: labelTemplate.updatebleOob,
  }
}

export function transformQRCodeLabelTemplateForServer(labelTemplate) {
  return {
    name: labelTemplate.name,
    description: labelTemplate.description,
    printFormat: labelTemplate.printFormat,
    assetTypeId: labelTemplate.assetTypeId,
    isDefault: labelTemplate.default,
    enabled: labelTemplate.enabled,
    labelWidth: labelTemplate.labelWidth,
    labelHeight: labelTemplate.labelHeight,
    noOfLabelsPerRow: labelTemplate.noOfLabelsPerRow,
    gapBetweenLabels: labelTemplate.gapBetweenLabels,
    attribute: labelTemplate.attribute,
  }
}
