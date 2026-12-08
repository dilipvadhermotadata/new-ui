export function transformDiscoveryPreferenceRule(rule) {
  return {
    id: rule.id,
    name: rule.name,
    assetTypeId: rule.assetTypeId,
    ciTypeId: rule.ciTypeId,
    preference: rule.preference,
    createdBy: rule.createdById,
    createdAt: rule.createdTime,
    canDelete: rule.deleteableOob,
    canEdit: rule.updatebleOob,
  }
}

export function transformDiscoveryPreferenceRuleForServer(rule) {
  return {
    name: rule.name,
    assetTypeId: rule.assetTypeId,
    ciTypeId: rule.ciTypeId,
    preference: rule.preference,
  }
}
