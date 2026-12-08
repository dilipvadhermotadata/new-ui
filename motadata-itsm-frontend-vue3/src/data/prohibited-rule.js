import { transformQualificationForServer, transformQualification } from './qualification'
import {
  platformActionsToMap,
  mapToPlatformActions,
} from '@/modules/asset-management/helpers/os-uninstall-config'

export function transformProhibitedRule(rule) {
  return {
    id: rule.id,
    name: rule.name,
    qualifications: transformQualification(rule.qualification || { groups: [], operators: [] }),
    description: rule.description,
    createdBy: rule.createdById,
    createdAt: rule.createdTime,
    enabled: !rule.disabled,
    canDelete: rule.deleteableOob,
    canEdit: rule.updatebleOob,
    // Per-platform action map drives the OS-tabbed Action editor. Legacy rules
    // (no platformActions) seed the Windows tab from the flat action fields.
    platformActionMap: platformActionsToMap(rule.platformActions, {
      actionType: rule.actionType || null,
      silentUninstallCommand: rule.silentUninstallCommand || '',
      uninstallScript: rule.uninstallScript || '',
      scriptType: rule.scriptType || null,
    }),
  }
}

export function transformProhibitedRuleForServer(rule) {
  return {
    name: rule.name,
    type: rule.type,
    qualification: transformQualificationForServer(rule.qualifications),
    description: rule.description,
    disabled: !rule.enabled,
    platformActions: mapToPlatformActions(rule.platformActionMap),
  }
}
