import { transformQualificationForServer, transformQualification } from './qualification'
import { generateId } from '@utils/id'

function transformSyncRuleActionsForServer(action) {
  return {
    id: action.id,
    actionOrder: action.order,
    fieldMapping: action.fieldMapping.reduce(
      (obj, field) => Object.assign(obj, { [field.source]: field.destination }),
      {}
    ),
    ...(action.qualifications
      ? {
          qualification: transformQualificationForServer(action.qualifications),
        }
      : {}),
  }
}

function transformSyncRuleActions(action) {
  return {
    ...('id' in action ? { id: action.id } : {}),
    guid: generateId(),
    order: action.actionOrder,
    fieldMapping: (Object.keys(action.fieldMapping) || []).length
      ? (Object.keys(action.fieldMapping) || []).map((key) => ({
          guid: generateId(),
          source: key,
          destination: action.fieldMapping[key],
        }))
      : [],
    qualifications: transformQualification(action.qualification),
  }
}

export function transformSyncRule(syncRule) {
  return {
    id: syncRule.id,
    name: syncRule.name,
    assetCiTypeId: syncRule.assetCiTypeId,
    description: syncRule.description || '',
    shouldPerformAssetCiCreation: syncRule.shouldPerformAssetCiCreation,
    shouldPerformAssetCiFieldMapping: syncRule.shouldPerformAssetCiFieldMapping,
    qualifications: transformQualification(syncRule.qualification),
    enabled: !syncRule.disabled,
    ...(syncRule.refId ? { parentId: syncRule.refId } : {}),
    syncRuleActions: (syncRule.syncRuleActions || []).map(transformSyncRuleActions),
    canUpdate: syncRule.deleteableOob,
    canDelete: syncRule.updatebleOob,
    createdAt: syncRule.createdTime,
  }
}
export function transformSyncRuleForList(syncRule) {
  return {
    id: syncRule.id,
    name: syncRule.name,
    assetCiTypeId: syncRule.assetCiTypeId,
    enabled: !syncRule.disabled,
    canUpdate: syncRule.deleteableOob,
    canDelete: syncRule.updatebleOob,
    createdAt: syncRule.createdTime,
  }
}

export function transformSyncRuleForServer(syncRule) {
  return {
    id: syncRule.id,
    name: syncRule.name,
    assetCiTypeId: syncRule.assetCiTypeId,
    description: syncRule.description,
    disabled: !syncRule.enabled,
    shouldPerformAssetCiCreation: syncRule.shouldPerformAssetCiCreation,
    shouldPerformAssetCiFieldMapping: syncRule.shouldPerformAssetCiFieldMapping,
    syncRuleActions: (syncRule.syncRuleActions || []).length
      ? syncRule.syncRuleActions.map(transformSyncRuleActionsForServer)
      : [],
    ...(syncRule.qualifications
      ? {
          qualification: transformQualificationForServer(syncRule.qualifications),
        }
      : {}),
  }
}
