import { assetComponentTypeMap } from '@modules/asset/helpers/asset'
import Invert from 'lodash/invert'
import OmitBy from 'lodash/omitBy'
import { generateId } from '@utils/id'
import { transformAudit } from '@data/audit'
import { transformRules, transformRulesForServer } from './baseline'
import { transformUserForVuex } from './user'

// Consumable allocations share one asset id; the allocation id keeps each row distinct.
export function allocationRowKey(item) {
  return item.allocationId ? `${item.id}-${item.allocationId}` : undefined
}

export function transformAssetForList(asset) {
  return {
    guid: generateId(),
    id: asset.id,
    name: asset.name,
    displayName: asset.displayName,
    type: asset.type,
    model: asset.model,
    assetTypeId: asset.assetTypeId,
    description: asset.description,
    impactId: asset.impactId,
    statusId: asset.statusId,
    origin: asset.origin,
    vendorId: asset.vendorId,
    productId: asset.productId,
    assignedUserIds: asset.assignedUserIds,
    assignedDepartmentId: asset.assignedDepartmentId,
    acquitionTime: asset.acquitionTime,
    assignmentTime: asset.assignmentTime,
    resourceId: asset.resourceId,
    managedById: asset.managedById,
    managedByGroupId: asset.managedByGroupId,
    assetGroupId: asset.assetGroupId,
    userIds: asset.userIds,
    groupIds: asset.groupIds,
    locationId: asset.locationId,
    tags: asset.tags,
    fileAttachments: asset.fileAttachments,
    fieldValueDetails: asset.fieldValueDetails || {},
    parentAssetId: asset.parentAssetId,
    archived: asset.removed,
    uninstallCommandType: asset.uninstallCommandType || 'pre_uninstall_command',
    silentUninstallCommand: asset.silentUninstallCommand || asset.slientSwitch || '',
    uninstallScript: asset.uninstallScript || '',
    scriptType: asset.scriptType || null,
    // Per-platform uninstall actions (TFS-42940). The OS-aware policy editor
    // hydrates its tabs from this; legacy assets carry only the flat fields above.
    platformActions: asset.platformActions || [],
    canDelete: asset.deleteableOob,
    canEdit: asset.updatebleOob,
    createdAt: asset.createdTime,
    updatedAt: asset.updatedTime,
    lastAgentSyncTime: asset.lastAgentSyncTime,
    relationId: asset.relationId,
    relationType: asset.relationType,
    ...(asset.relationId ? { id: `${asset.id}:${asset.model}` } : {}),
    ...(asset.fieldValueDetails || {}),
    approvalStatus: asset.approvalStatus,
    checkerApprovalStatus: asset.checkerApprovalStatus,
    businessServiceId: asset.businessServiceId,
    companyId: asset.companyId,
    lastUpdatedByData: transformUserForVuex({
      id: asset.updatedById,
      name: asset.updatedByName,
    }),
    // hardware asset
    ipAddress: asset.ipAddress,
    hostName: asset.hostName,
    computerUuid: asset.computerUuid,
    domainName: asset.domainName,
    subnetMask: asset.subnetMask,
    barCode: asset.barCode,
    macAddress: asset.macAddress,
    inReview: asset.inReview,
    firstDiscoveredTime: asset.firstDiscoveredTime,
    lastDiscoveredTime: asset.lastDiscoveredTime,
    excludedFromScan: asset.excludedFromScan,
    networkId: asset.networkId,
    exemptSwProhibit: asset.exemptSwProhibit,
    varianceDetected: asset.varianceDetected,
    excludeSWMandatoryScan: asset.excludeSWMandatoryScan,
    isMandatory: asset.mandatory,
    ignoreVersion: asset.ignoreVersion,
    agentActiveStatus: asset.agentActiveStatus,
    rdpRecordingExists: asset.rdpRecordingExists,
    // software asset
    version: asset.version,
    swTypeId: asset.swTypeId,
    swCategoryId: asset.swCategoryId,
    underChangeControl: asset.underChangeControl,
    assetCondition: asset.assetCondition,
    movementStatus: asset.movementStatus,
    swComplianceAlert: asset.swComplianceAlert,
    softwareLicenseId: asset.softwareLicenseId,
    agentName: asset.agentName,
    lastQRAndBarcodeScanBy: asset.lastQRAndBarcodeScanBy,
    lastQRAndBarcodeScanDate: asset.lastQRAndBarcodeScanDate,
    ...(asset.assetPropertyGroupRestList || []
      ? transformProperties(asset.assetPropertyGroupRestList)
      : {}),
    ...(asset.discoveryComponentRestList || []
      ? transformDiscoveryComponentRestProperties(asset.discoveryComponentRestList)
      : {}),
    availableQuantity: asset.availableQuantity,
    totalQuantity: asset.totalQuantity,
    allocatedQuantity: asset.allocatedQuantity,
    // Allocation fields; only set when listing a requester's own assets
    allocationId: asset.allocationId,
    allocationStatusId: asset.allocationStatusId,
    allocationLocationId: asset.allocationLocationId,
    allocationDepartmentId: asset.allocationDepartmentId,
    allocatedQuantityForUser: asset.allocatedQuantityForUser,
    allocatedOn: asset.allocatedOn,
    minQuantity: asset.minQuantity,
    minQuantityType: asset.minQuantityType,
    geoLocationEnable: asset.geoLocationEnable,
    geoLocationPreferenceType: asset.geoLocationPreferenceType,
    defaultLatitude: asset.defaultLatitude || '',
    defaultLongitude: asset.defaultLongitude || '',
    locationEnabled: asset.locationEnabled,
    defaultLocationName: asset.defaultLocationName,
    // CMDB properties
    ci: asset.ci,
    asset: asset.asset,
    ciName: asset.ciName,
    ciDisplayName: asset.ciDisplayName,
    ciTypeId: asset.ciTypeId,
    ciStatusId: asset.ciStatusId,
    ciGroupId: asset.ciGroupId,
    ciInReview: asset.ciInReview,
    ciApprovalStatus: asset.ciApprovalStatus,
    categoryId: asset.categoryId,
    createdBy: asset.createdById,
    nutanixModel: asset.models,
    serialNumber:
      asset.assetPropertyMap?.[
        asset.type === 'HardwareAssetRest' ? 'hardware_property_group' : 'non_it_property_group'
      ]?.serialNumber || asset.serialNumber,
    // Flatten warranty fields (Hardware + Non-IT) and manufacturer (Hardware
    // only) to the top level so the create/edit form can pre-fill them, the
    // same way serialNumber is flattened above.
    warrantyStartDate:
      asset.assetPropertyMap?.[
        asset.type === 'HardwareAssetRest' ? 'hardware_property_group' : 'non_it_property_group'
      ]?.warrantyStartDate ?? asset.warrantyStartDate,
    warrentyExpirationDate:
      asset.assetPropertyMap?.[
        asset.type === 'HardwareAssetRest' ? 'hardware_property_group' : 'non_it_property_group'
      ]?.warrentyExpirationDate ?? asset.warrentyExpirationDate,
    manufacturerId:
      asset.assetPropertyMap?.hardware_property_group?.manufacturerId ?? asset.manufacturerId,
    vulnCoverageEnabled: asset.vulnCoverageEnabled,
  }
}
export function transformVmForDetail(vmDetail) {
  return {
    id: vmDetail.id,
    assetDispalyName: vmDetail.assetDispalyName,
    assetName: vmDetail.assetName,
    cpuLimit: vmDetail.cpuLimit,
    cpuReservation: vmDetail.cpuReservation,
    cpuShares: vmDetail.cpuShares,
    cpuSharesLevel: vmDetail.cpuSharesLevel,
    hardwareAssetId: vmDetail.hardwareAssetId,
    memoryLimit: vmDetail.memoryLimit,
    memoryReservation: vmDetail.memoryReservation,
    memoryShares: vmDetail.memoryShares,
    memorySharesLevel: vmDetail.memorySharesLevel,
    ci: vmDetail.ci,
  }
}
export function transformSoftwareUninstallTask(task) {
  return {
    id: task.id,
    name: task.name,
    assetId: task.assetId,
    assetName: task.assetName,
    assetType: task.assetType,
    assetTypeId: task.assetTypeId,
    createdTime: task.createdTime,
    assignedUserIds: task.assignedUserIds,
    assetDisplayName: task.assetDisplayName,
    uninstallationDate: task.uninstallationDate,
    unistalltationTimeBy: task.unistalltationTimeBy,
    status: task.status,
    result: task.result,
    uninstallCommandType: task.uninstallCommandType || 'pre_uninstall_command',
    silentUninstallCommand: task.silentUninstallCommand || '',
    uninstallScript: task.uninstallScript || '',
    scriptType: task.scriptType || null,
  }
}
export function transformSoftwareUninstallTasForServer(task) {
  return {
    name: task.name,
    assetId: task.assetId,
    assetName: task.assetName,
    assetType: task.assetType,
    assetTypeId: task.asetTypeId,
    createdTime: task.createdTime,
    assignedUserIds: task.assignedUserIds,
    assetDisplayName: task.assetDisplayName,
    uninstallationDate: task.uninstallationDate,
    unistalltationTimeBy: task.unistalltationTimeBy,
    status: task.status,
    result: task.result,
  }
}
export function transformAssetForDetail(asset) {
  const listProps = transformAssetForList(asset)
  return {
    ...listProps,
    enableMinQuantityNotification: asset.enableMinQuantityNotification,
  }
}

export function transformAssetForServer(asset) {
  const transformedProps = [
    'fieldValueDetails',
    'fieldValueDetailsForAssetType',
    'guid',
    'approvalStatus',
    'checkerApprovalStatus',
  ]
  const obj = {
    ...(asset.fieldValueDetails || asset.fieldValueDetailsForAssetType
      ? {
          fieldValueDetails: {
            ...OmitBy(asset.fieldValueDetails, (value, key) => {
              return /^\d+$/.test(key) !== true
            }),
            ...asset.fieldValueDetailsForAssetType,
          },
        }
      : {}),
  }
  Object.keys(asset).forEach((paramName) => {
    if (/^\d+$/.test(paramName)) {
      if (obj.fieldValueDetails) {
        obj.fieldValueDetails[paramName] = asset[paramName]
      } else {
        obj.fieldValueDetails = {
          [paramName]: asset[paramName],
        }
      }
    } else if (!transformedProps.includes(paramName)) {
      obj[paramName] = asset[paramName]
    }
  })
  if ('description' in asset) {
    obj.description = asset.description || ''
  }
  // Build the asset property group payload for Hardware / Non-IT assets.
  // serialNumber, warranty dates (both types) and manufacturer (Hardware only)
  // are nested under the property group the same way serialNumber always was.
  const buildPropertyGroup = (keys, type) => {
    const group = { type }
    keys.forEach((key) => {
      const value = asset[key]
      if (key in asset && value !== undefined && value !== null && value !== '') {
        group[key] = value
      }
    })
    return group
  }
  const hardwarePropertyKeys = [
    'serialNumber',
    'warrantyStartDate',
    'warrentyExpirationDate',
    'auditDate',
    'manufacturerId',
  ]
  const nonItPropertyKeys = [
    'serialNumber',
    'warrantyStartDate',
    'warrentyExpirationDate',
    'auditDate',
  ]
  if (asset.type === 'HardwareAssetRest' && hardwarePropertyKeys.some((key) => key in asset)) {
    obj.assetPropertyMap = {
      hardware_property_group: buildPropertyGroup(
        hardwarePropertyKeys,
        'HardwarePropertyGroupRest'
      ),
    }
  } else if (asset.type === 'NonITAssetRest' && nonItPropertyKeys.some((key) => key in asset)) {
    obj.assetPropertyMap = {
      non_it_property_group: buildPropertyGroup(nonItPropertyKeys, 'NonITPropertyGroupRest'),
    }
  }
  return obj
}

export function transformAssetComponentForServer(component) {
  return {
    ...component,
    ...('type' in component && component.type
      ? { type: assetComponentTypeMap()[component.type] }
      : {}),
  }
}

export function transformSuggestedRelationshipForServer(relationship) {
  return {
    refId: relationship.refId,
    destinationTypeId: relationship.destinationTypeId,
    relationTypeId: relationship.relationTypeId,
    inverse: relationship.inverse,
  }
}

export function transformAssetComponent(component) {
  const InvertMap = Invert(assetComponentTypeMap())
  return {
    ...component,
    ...('type' in component && component.type ? { type: InvertMap[component.type] } : {}),
    ...(component.fieldValueDetails || {}),
  }
}
export function transformAssetProperties(property) {
  return {
    ...property,
    ...(property.fieldValueDetails || {}),
  }
}
export function transformSummaryBaseline(summaryBaseline) {
  return {
    id: summaryBaseline.id,
    name: summaryBaseline.name,
    displayName: summaryBaseline.displayName,
    description: summaryBaseline.description,
    createdTime: summaryBaseline.createdTime,
    createdById: summaryBaseline.createdById,
    publishedDate: summaryBaseline.publishedDate,
    baselineId: summaryBaseline.baselineId,
    rules: summaryBaseline.rules.map(transformRules),
  }
}

export function transformSummaryBaselineForServer(summaryBaseline) {
  return {
    id: summaryBaseline.id,
    name: summaryBaseline.name,
    description: summaryBaseline.description,
    createdTime: summaryBaseline.createdTime,
    createdById: summaryBaseline.createdById,
    rules: summaryBaseline.rules.map(transformRulesForServer),
  }
}
export function transformSummaryVariance(summaryVariance) {
  return {
    id: summaryVariance.id,
    createdTime: summaryVariance.createdTime,
    assetComponent: summaryVariance.assetComponent,
    componentId: summaryVariance.componentId,
    componentModel: summaryVariance.componentModel,
    componentName: summaryVariance.componentName,
    fieldName: summaryVariance.fieldName,
    fromValue: summaryVariance.fromValue,
    toValue: summaryVariance.toValue,
    referenceRollbackRequest: summaryVariance.referenceRollbackRequest,
    status: summaryVariance.status,
    rejectChangeId: summaryVariance.rejectChangeId,
    rejectChangeName: summaryVariance.rejectChangeName,
  }
}
export function transformBaselineHistory(baselineHistory) {
  return {
    id: baselineHistory.id,
    createdById: baselineHistory.createdById,
    createdTime: baselineHistory.createdTime,
    reason: baselineHistory.reason,
    changeId: baselineHistory.changeId,
    changeStatusId: baselineHistory.changeStatusId,
    incidentId: baselineHistory.incidentId,
    incidentName: baselineHistory.incidentName,
    changeName: baselineHistory.changeName,
    incidentStatusId: baselineHistory.incidentStatusId,
    latest: baselineHistory.latest,
    baselineName: baselineHistory.baselineName,
    name: baselineHistory.name,
    rules: baselineHistory.rules.map(transformRules),
  }
}
export function transformBaselineCompareInfo(compareBaseline) {
  return {
    id: generateId(),
    fieldKey: compareBaseline.fieldKey,
    fieldName: compareBaseline.fieldName,
    baselineOneValue: compareBaseline.baseline1Value,
    baselineTwoValue: compareBaseline.baseline2Value,
    baseline1Name: compareBaseline.baseline1Name,
    baseline2Name: compareBaseline.baseline2Name,
    different: compareBaseline.different,
  }
}
export function transformVarianceHistory(varianceHistory) {
  return {
    id: varianceHistory.id,
    name: varianceHistory.name,
    createdTime: varianceHistory.createdTime,
    componentId: varianceHistory.componentId,
    componentModel: varianceHistory.componentModel,
    componentName: varianceHistory.componentName,
    fieldName: varianceHistory.fieldName,
    fromValue: varianceHistory.fromValue,
    toValue: varianceHistory.toValue,
    status: varianceHistory.status,
    actionUserId: varianceHistory.actionUserId,
    actionDate: varianceHistory.actionDate,
    changeId: varianceHistory.changeId,
    changeName: varianceHistory.changeName,
    requestName: varianceHistory.requestName,
    requestId: varianceHistory.requestId,
    referenceRollbackRequest: varianceHistory.referenceRollbackRequest,
    rejectChangeId: varianceHistory.rejectChangeId,
    rejectChangeName: varianceHistory.rejectChangeName,
  }
}

// RDP History
export function transformRdpHistory(rdpHistory) {
  return {
    id: generateId(),
    startTime: rdpHistory.startTime,
    endTime: rdpHistory.endTime,
    duration: rdpHistory.duration,
    userId: rdpHistory.userId,
    reason: rdpHistory.reason,
    rdpUserIds: rdpHistory.rdpUserIds,
  }
}

export function transformUsedByOrLocationHistory(history) {
  return {
    id: history.id,
    startTime: history.startTime,
    endTime: history.endTime,
    value: history.value,
    duration: history.duration,
    rdpUserIds: history.rdpUserIds,
    approvalRequestDate: history.approvalRequestDate,
    approvalResponseDate: history.approvalResponseDate,
    approvalEndDate: history.approvalEndDate,
    approvalStatus: history.approvalStatus,
    conversationId: history.conversationId,
    remarks: history.remarks,
  }
}

export function transformGeolocationHistory(history) {
  return {
    ...transformAudit(history),
    createdAt: history.historyLogTime,
    loggingPreference: history.loggingPreference,
    prevLocationName: history.prevLocationName,
    prevLongitude: history.prevLongitude,
    prevLatitude: history.prevLatitude,
    locationName: history.locationName,
    longitude: history.longitude,
    latitude: history.latitude,
  }
}

export function transformGeolocationCoordinates(coordinates) {
  return {
    id: coordinates.id,
    historyId: coordinates.historyId,
    name: coordinates.name,
    displayName: coordinates.displayName,
    assetTypeId: coordinates.assetTypeId,
    lastSyncTime: coordinates.lastSyncTime,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    locationName: coordinates.locationName,
    assetId: coordinates.assetId,
  }
}

export function transformAssetSystemAction(action) {
  return {
    id: action.id,
    actionType: action.systemAction,
    currentStatus: action.commandState,
    result: action.result,
    createdBy: action.createdById,
    createdAt: action.createdTime,
    updatedAt: action.updatedTime,
  }
}

export function transformAssetUtilizationHistory(action) {
  return {
    id: action.id,
    assetStartTime: action.assetStartTime,
    startEventId: action.startEventId,
    assetShutDownTime: action.assetShutDownTime,
    upTimeDuration: action.upTimeDuration,
    downTimeDuration: action.downTimeDuration,
    remark: action.remark,
    stopEventId: action.stopEventId,
    createdBy: action.createdById,
    createdAt: action.createdTime,
    updatedTime: action.updatedTime,
  }
}

export function transformAssetPropertyGroupRest(list, moduleRest) {
  const supportedModuleProperties = list.find((i) => i.type === moduleRest)
  return (list || []).length > 0 && supportedModuleProperties !== undefined
    ? {
        serialNumber: supportedModuleProperties.serialNumber,
        auditDate: supportedModuleProperties.auditDate,
        warrentyExpirationDate: supportedModuleProperties.warrentyExpirationDate,
      }
    : {}
}

export function transformProperties(propertiesList) {
  const osArchitectureSupportedModuleProperties = (propertiesList || []).find(
    (i) => i.type === 'ComputerPropertyGroupRest'
  )
  const ramSupportedModuleProperties = (propertiesList || []).find(
    (i) => i.type === 'RamPropertyGroupRest'
  )
  const nutanixVmProperties = (propertiesList || []).find(
    (i) => i.type === 'NutanixVmPropertyGroupRest'
  )
  const nutanixHostProperties = (propertiesList || []).find(
    (i) => i.type === 'NutanixHostPropertyGroupRest'
  )
  const nutanixStorageContainerProperties = (propertiesList || []).find(
    (i) => i.type === 'NutanixStorageContainerPropertyGroupRest'
  )
  const nutanixStoragePoolProperties = (propertiesList || []).find(
    (i) => i.type === 'NutanixStoragePoolPropertyGroupRest'
  )
  const nutanixClusterProperties = (propertiesList || []).find(
    (i) => i.type === 'NutanixClusterPropertyGroupRest'
  )
  const eoslSupportedModuleProperties = (propertiesList || []).find(
    (i) => i.type === 'EoslPropertyGroupRest'
  )
  let modulePropertyRest = ['HardwarePropertyGroupRest', 'NonITPropertyGroupRest']
  const properties = (propertiesList || []).find((i) => modulePropertyRest.indexOf(i.type) >= 0)
  return (propertiesList || []).length > 0 || propertiesList !== undefined
    ? {
        ...(osArchitectureSupportedModuleProperties !== undefined
          ? {
              ComputerPropertyGroup: {
                osArchitecture: osArchitectureSupportedModuleProperties.osArchitecture,
                osVersion: osArchitectureSupportedModuleProperties.osVersion,
                osManufacturer: osArchitectureSupportedModuleProperties.osManufacturer,
                lastRebootTime: osArchitectureSupportedModuleProperties.lastRebootTime,
                memorySize: osArchitectureSupportedModuleProperties.memorySize,
                diskSize: osArchitectureSupportedModuleProperties.diskSize,
                cpuSpeed: osArchitectureSupportedModuleProperties.cpuSpeed,
                cpuCoreCount: osArchitectureSupportedModuleProperties.cpuCoreCount,
                lastLoggedInUser: osArchitectureSupportedModuleProperties.lastLoggedInUser,
              },
            }
          : {}),
        ...(ramSupportedModuleProperties !== undefined
          ? {
              RamPropertyGroup: {
                totalSize: ramSupportedModuleProperties.totalSize,
              },
            }
          : {}),
        ...(nutanixVmProperties !== undefined
          ? {
              NutanixVmPropertyGroup: {
                memorySize: nutanixVmProperties.memorySize,
                UUID: nutanixVmProperties.UUID,
                powerState: nutanixVmProperties.powerState,
                hyperVType: nutanixVmProperties.hyperVType,
                hostUUID: nutanixVmProperties.hostUUID,
              },
            }
          : {}),
        ...(nutanixHostProperties !== undefined
          ? {
              NutanixHostPropertyGroup: {
                state: nutanixHostProperties.state,
                numberOfVms: nutanixHostProperties.numberOfVms,
                hostType: nutanixHostProperties.hostType,
                cvmIP: nutanixHostProperties.cvmIP,
                cpuSpeed: nutanixHostProperties.cpuSpeed,
                memorySize: nutanixHostProperties.memorySize,
              },
            }
          : {}),
        ...(nutanixStorageContainerProperties !== undefined
          ? {
              NutanixStorageContainerPropertyGroup: {
                containerId: nutanixStorageContainerProperties.containerId,
                uuid: nutanixStorageContainerProperties.uuid,
                size: nutanixStorageContainerProperties.size,
              },
            }
          : {}),
        ...(nutanixStoragePoolProperties !== undefined
          ? {
              NutanixStoragePoolPropertyGroup: {
                poolId: nutanixStoragePoolProperties.poolId,
                uuid: nutanixStoragePoolProperties.uuid,
                size: nutanixStoragePoolProperties.size,
              },
            }
          : {}),
        ...(nutanixClusterProperties !== undefined
          ? {
              NutanixClusterPropertyGroup: {
                clusterName: nutanixClusterProperties.clusterName,
                UUID: nutanixClusterProperties.UUID,
                version: nutanixClusterProperties.version,
                internalSubnet: nutanixClusterProperties.internalSubnet,
                externalSubnet: nutanixClusterProperties.externalSubnet,
                architecture: nutanixClusterProperties.architecture,
                state: nutanixClusterProperties.state,
              },
            }
          : {}),
        ...(eoslSupportedModuleProperties !== undefined
          ? {
              EoslPropertyGroup: {
                releaseDate: eoslSupportedModuleProperties.releaseDate,
                endOfActiveSupportDate: eoslSupportedModuleProperties.endOfActiveSupportDate,
                endOfLifeDate: eoslSupportedModuleProperties.endOfLifeDate,
                endOfExtendedSupportDate: eoslSupportedModuleProperties.endOfExtendedSupportDate,
                eoslStatus: eoslSupportedModuleProperties.eoslStatus,
              },
            }
          : {}),
        ...(properties !== undefined
          ? {
              [properties.type === 'HardwarePropertyGroupRest'
                ? `HardwarePropertyGroup`
                : `NonITPropertyGroup`]: {
                serialNumber: properties.serialNumber,
                auditDate: properties.auditDate,
                warrentyExpirationDate: properties.warrentyExpirationDate,
                warrantyStartDate: properties.warrantyStartDate,
                manufacturerId: properties.manufacturerId,
                warrantySyncLastDate: properties.warrantySyncLastDate,
              },
            }
          : {}),
      }
    : {}
}

export function transformDiscoveryComponentRestProperties(propertiesList) {
  const motherboardSupportedModuleProperties = (propertiesList || []).find(
    (i) => i.type === 'MotherboardComponentRest'
  )
  const computerSystemSupportedModuleProperties = (propertiesList || []).find(
    (i) => i.type === 'ComputerSystemComponentRest'
  )
  return (propertiesList || []).length > 0 || propertiesList !== undefined
    ? {
        ...(motherboardSupportedModuleProperties !== undefined
          ? {
              MotherboardComponent: {
                manufacturerId: motherboardSupportedModuleProperties.manufacturerId,
                serialNumber: motherboardSupportedModuleProperties.serialNumber,
                version: motherboardSupportedModuleProperties.version,
              },
            }
          : {}),

        ...(computerSystemSupportedModuleProperties !== undefined
          ? {
              ComputerSystemComponent: {
                manufacturerId: computerSystemSupportedModuleProperties.manufacturerId,
                modelName: computerSystemSupportedModuleProperties.modelName,
                systemFamily: computerSystemSupportedModuleProperties.systemFamily,
              },
            }
          : {}),
      }
    : {}
}
