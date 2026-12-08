export function transformSoftwareLicense(license) {
  return {
    id: license.id,
    name: license.name,
    displayName: license.displayName,
    productId: license.productId,
    licenceTypeId: license.licenceTypeId,
    softwareAssetIds: license.softwareAssetIds,
    allocatedAssetIds: license.allocatedAssetIds,
    allocationCount: license.allocationCount,
    licenseKeys: license.licenseKeys,
    purchaseCount: license.purchaseCount,
    purchaseDate: license.purchaseDate,
    expiryDate: license.expiryDate,
    ignoreVersion: license.ignoreVersion,
    cost: license.cost,
    currencyId: license.currencyId,
    locationId: license.locationId,
    departmentId: license.departmentId,
    vendorId: license.vendorId,
    companyId: license.companyId,
    version: license.version,
    description: license.description,
    totalInstallation: license.totalInstallation,
    userAllocationCount: license.userAllocationCount,
    userIds: license.userIds,
    licenseAttachment: license.licenseAttachment || [],
    invoiceDate: license.invoiceDate,
    invoiceAttachment: license.invoiceAttachment || [],
    purchaseOrderDate: license.purchaseOrderDate,
    purchaseOrderAttachment: license.purchaseOrderAttachment || [],
    underUtilizationLimit: license.underUtilizationLimit,
    overUtilizationLimit: license.overUtilizationLimit,
    compliance: license.compliance,
    disabled: license.inActive,
    archived: license.removed,
    createdBy: license.createdById,
    createdAt: license.createdTime,
    canDelete: license.deleteableOob,
    canEdit: license.updatebleOob,
    isSuite: license.isSuite,
    fieldValueDetails: license.fieldValueDetails || {},
    ...(license.fieldValueDetails || {}),
  }
}

export function transformSoftwareLicenseForServer(license) {
  const transformedProps = ['fieldValueDetails']
  const obj = {
    ...(license.fieldValueDetails
      ? {
          fieldValueDetails: {
            ...license.fieldValueDetails,
          },
        }
      : {}),
  }
  Object.keys(license).forEach((paramName) => {
    if (/^\d+$/.test(paramName)) {
      if (obj.fieldValueDetails) {
        obj.fieldValueDetails[paramName] = license[paramName]
      } else {
        obj.fieldValueDetails = {
          [paramName]: license[paramName],
        }
      }
    } else if (!transformedProps.includes(paramName)) {
      obj[paramName] = license[paramName]
    }
  })
  if ('description' in license) {
    obj.description = license.description || ''
  }
  if ('softwareAssetIds' in license) {
    obj['softwareAssetIds'] = Array.isArray(license.softwareAssetIds)
      ? license.softwareAssetIds
      : [license.softwareAssetIds]
  }
  return obj
}
