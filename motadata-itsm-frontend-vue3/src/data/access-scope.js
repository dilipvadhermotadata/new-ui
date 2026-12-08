import { transformQualification, transformQualificationForServer } from './qualification'

const qualificationOrEmpty = (qual) => transformQualification(qual || { groups: [], operators: [] })

const qualificationForServer = (qual) =>
  qual && qual.groups.length ? transformQualificationForServer(qual) : null

export const transformAccessScope = (scope) => ({
  id: scope.id,
  name: scope.name,
  description: scope.description,
  enabled: scope.enabled,
  defaultScope: scope.defaultScope,
  // Global scopes are held by every super admin and CXO technician and cannot be taken away.
  isGlobalScope: Boolean(scope.isGlobalScope),
  createdTime: scope.createdTime,
  canEdit: scope.updatebleOob,
  canDelete: scope.deleteableOob,
  // The list sends the module names it covers; a single scope sends its entries instead.
  coveredModules: scope.coveredModules || [],
  // Counts come off the holder ids; a server older than the one-save API sends counts only.
  technicianIds: scope.userIds || [],
  technicianGroupIds: scope.technicianGroupIds || [],
  technicianCount: scope.userIds ? scope.userIds.length : scope.technicianCount || 0,
  groupCount: scope.technicianGroupIds ? scope.technicianGroupIds.length : scope.groupCount || 0,
  modules: (scope.moduleAccessEntries || []).map((entry) => ({
    moduleName: entry.model,
    taskModules: entry.parentModules || [],
    viewAccessType: entry.viewAccessType,
    viewAccessQualification: qualificationOrEmpty(entry.viewAccessQualification),
    updateAccessType: entry.updateAccessType,
    updateAccessQualification: qualificationOrEmpty(entry.updateAccessQualification),
  })),
})

// Holders apart from `data`: the form's payload still carries the ids the scope was read with.
// Left out, the server keeps the holders as they are.
export const transformAccessScopeForServer = (data, holders) => ({
  ...(holders && {
    userIds: holders.technicianIds,
    technicianGroupIds: holders.technicianGroupIds,
  }),
  name: data.name,
  description: data.description,
  enabled: data.enabled ?? true,
  defaultScope: Boolean(data.defaultScope),
  moduleAccessEntries: data.modules.map((entry) => ({
    model: entry.moduleName,
    // An empty parent set on a Task entry means standalone tasks only.
    parentModules: entry.moduleName === 'task' ? entry.taskModules || [] : undefined,
    viewAccessType: entry.viewAccessType,
    viewAccessQualification: qualificationForServer(entry.viewAccessQualification),
    updateAccessType: entry.updateAccessType,
    updateAccessQualification: qualificationForServer(entry.updateAccessQualification),
  })),
})
