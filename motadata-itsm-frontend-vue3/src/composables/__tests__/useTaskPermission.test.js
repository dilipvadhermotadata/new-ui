import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

import { useTaskPermissions } from '../useTaskPermission'
import { useLicenseStore } from '@/state/license/licenseStore'
import { usePreferenceStore } from '@/state/preference/preferenceStore'

describe('useTaskPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  function setupStores({ allowedModules = [], availableModules = [] } = {}) {
    useLicenseStore().$patch({
      license: { availableModules },
    })
    usePreferenceStore().$patch({
      preference: { myAllowedModules: allowedModules },
    })
  }

  describe('getTaskPermissionString', () => {
    it('returns request.task.view for request module', () => {
      setupStores()
      const { getTaskPermissionString } = useTaskPermissions()
      expect(getTaskPermissionString('request', 'view')).toBe('request.task.view')
    })

    it('returns problem.task.create for problem module', () => {
      setupStores()
      const { getTaskPermissionString } = useTaskPermissions()
      expect(getTaskPermissionString('problem', 'create')).toBe('problem.task.create')
    })

    it('returns change.task.update for change module', () => {
      setupStores()
      const { getTaskPermissionString } = useTaskPermissions()
      expect(getTaskPermissionString('change', 'update')).toBe('change.task.update')
    })

    it('returns release.task.assign for release module', () => {
      setupStores()
      const { getTaskPermissionString } = useTaskPermissions()
      expect(getTaskPermissionString('release', 'assign')).toBe('release.task.assign')
    })

    it('returns project.task.view for project module', () => {
      setupStores()
      const { getTaskPermissionString } = useTaskPermissions()
      expect(getTaskPermissionString('project', 'view')).toBe('project.task.view')
    })

    it('returns task.view for task module', () => {
      setupStores()
      const { getTaskPermissionString } = useTaskPermissions()
      expect(getTaskPermissionString('task', 'view')).toBe('task.view')
    })

    it('returns task.<action> for unknown module', () => {
      setupStores()
      const { getTaskPermissionString } = useTaskPermissions()
      expect(getTaskPermissionString('unknown', 'view')).toBe('task.view')
    })

    it.each([
      ['asset_hardware', 'view', 'asset_hardware.task.view'],
      ['asset_non_it', 'create', 'asset_non_it.task.create'],
      ['asset_consumable', 'update', 'asset_consumable.task.update'],
      ['cmdb', 'assign', 'cmdb.task.assign'],
    ])('maps %s/%s to %s', (moduleName, action, expected) => {
      setupStores()
      const { getTaskPermissionString } = useTaskPermissions()
      expect(getTaskPermissionString(moduleName, action)).toBe(expected)
    })
  })

  describe('hasTaskPermission', () => {
    it('returns false when license store is not initialized', () => {
      // Don't patch license — leave it empty
      const pinia = createPinia()
      setActivePinia(pinia)
      const { hasTaskPermission } = useTaskPermissions()
      expect(hasTaskPermission('request', 'view')).toBe(false)
    })

    it('returns false when preference store is not initialized', () => {
      const pinia = createPinia()
      setActivePinia(pinia)
      useLicenseStore().$patch({ license: { availableModules: ['request'] } })
      const { hasTaskPermission } = useTaskPermissions()
      expect(hasTaskPermission('request', 'view')).toBe(false)
    })

    it('returns true when permission string is in allowedModules', () => {
      setupStores({
        allowedModules: ['request.task.view', 'request.task.create'],
        availableModules: ['request'],
      })
      const { hasTaskPermission } = useTaskPermissions()
      expect(hasTaskPermission('request', 'view')).toBe(true)
    })

    it('returns false when permission string is NOT in allowedModules', () => {
      setupStores({
        allowedModules: ['request.task.view'],
        availableModules: ['request'],
      })
      const { hasTaskPermission } = useTaskPermissions()
      expect(hasTaskPermission('request', 'create')).toBe(false)
    })

    it('canViewTask true for cmdb when cmdb.task.view is allowed', () => {
      setupStores({ allowedModules: ['cmdb.task.view'], availableModules: ['cmdb'] })
      const { canViewTask } = useTaskPermissions()
      expect(canViewTask('cmdb')).toBe(true)
    })

    it('canViewTask true for hardware asset when asset_hardware.task.view is allowed', () => {
      setupStores({
        allowedModules: ['asset_hardware.task.view'],
        availableModules: ['asset_hardware'],
      })
      const { canViewTask } = useTaskPermissions()
      expect(canViewTask('asset_hardware')).toBe(true)
    })
  })

  describe('convenience permission methods', () => {
    beforeEach(() => {
      setupStores({
        allowedModules: [
          'request.task.view',
          'request.task.create',
          'request.task.update',
          'request.task.assign',
          'request.task.update_priority',
          'request.task.update_status',
          'request.task.resolve',
          'request.task.close',
          'request.task.archive',
        ],
        availableModules: ['request'],
      })
    })

    it('canViewTask returns true when permitted', () => {
      const { canViewTask } = useTaskPermissions()
      expect(canViewTask('request')).toBe(true)
    })

    it('canCreateTask returns true when permitted', () => {
      const { canCreateTask } = useTaskPermissions()
      expect(canCreateTask('request')).toBe(true)
    })

    it('canUpdateTask returns true when permitted', () => {
      const { canUpdateTask } = useTaskPermissions()
      expect(canUpdateTask('request')).toBe(true)
    })

    it('canAssignTask returns true when permitted', () => {
      const { canAssignTask } = useTaskPermissions()
      expect(canAssignTask('request')).toBe(true)
    })

    it('canResolveTask requires update_status AND resolve', () => {
      const { canResolveTask } = useTaskPermissions()
      expect(canResolveTask('request')).toBe(true)
    })

    it('canCloseTask requires update_status AND close', () => {
      const { canCloseTask } = useTaskPermissions()
      expect(canCloseTask('request')).toBe(true)
    })

    it('canArchiveTask returns true when permitted', () => {
      const { canArchiveTask } = useTaskPermissions()
      expect(canArchiveTask('request')).toBe(true)
    })

    it('canReopenTask returns false when reopen is not in permissions', () => {
      const { canReopenTask } = useTaskPermissions()
      expect(canReopenTask('request')).toBe(false)
    })
  })

  describe('hasTaskPermission - project module special path', () => {
    it('returns true for project module when project is in availableModules and hasProjectRequesterLicense', () => {
      // hasProjectRequesterLicense = availableModules includes 'project' AND projectRequesterCount > 0
      useLicenseStore().$patch({
        license: {
          availableModules: ['project'],
          projectRequesterCount: 5,
        },
      })
      usePreferenceStore().$patch({
        preference: { myAllowedModules: [] },
      })
      const { hasTaskPermission } = useTaskPermissions()
      expect(hasTaskPermission('project', 'view')).toBe(true)
    })

    it('returns false for project module when project is not in availableModules', () => {
      useLicenseStore().$patch({
        license: {
          availableModules: ['request'],
          projectRequesterCount: 5,
        },
      })
      usePreferenceStore().$patch({
        preference: { myAllowedModules: [] },
      })
      const { hasTaskPermission } = useTaskPermissions()
      expect(hasTaskPermission('project', 'view')).toBe(false)
    })

    it('falls back to permission string check when projectRequesterCount is 0', () => {
      useLicenseStore().$patch({
        license: {
          availableModules: ['project'],
          projectRequesterCount: 0,
        },
      })
      usePreferenceStore().$patch({
        preference: { myAllowedModules: ['project.task.view'] },
      })
      const { hasTaskPermission } = useTaskPermissions()
      // hasProjectRequesterLicense is false (count=0), so falls back to permission string
      expect(hasTaskPermission('project', 'view')).toBe(true)
    })
  })

  describe('hasAnyTaskPermissions', () => {
    it('returns true when at least one permission exists', () => {
      setupStores({
        allowedModules: ['request.task.view'],
        availableModules: ['request'],
      })
      const { hasAnyTaskPermissions } = useTaskPermissions()
      expect(hasAnyTaskPermissions('request')).toBe(true)
    })

    it('returns false when no permissions exist', () => {
      setupStores({
        allowedModules: [],
        availableModules: ['request'],
      })
      const { hasAnyTaskPermissions } = useTaskPermissions()
      expect(hasAnyTaskPermissions('request')).toBe(false)
    })
  })

  describe('hasRequiredTaskPermissions', () => {
    it('returns true when all required permissions exist', () => {
      setupStores({
        allowedModules: ['request.task.view', 'request.task.create'],
        availableModules: ['request'],
      })
      const { hasRequiredTaskPermissions } = useTaskPermissions()
      expect(hasRequiredTaskPermissions('request', ['view', 'create'])).toBe(true)
    })

    it('returns false when some required permissions are missing', () => {
      setupStores({
        allowedModules: ['request.task.view'],
        availableModules: ['request'],
      })
      const { hasRequiredTaskPermissions } = useTaskPermissions()
      expect(hasRequiredTaskPermissions('request', ['view', 'create'])).toBe(false)
    })
  })

  describe('getAvailableTaskPermissions', () => {
    it('returns list of available permissions for a module', () => {
      setupStores({
        allowedModules: ['request.task.view', 'request.task.create'],
        availableModules: ['request'],
      })
      const { getAvailableTaskPermissions } = useTaskPermissions()
      const perms = getAvailableTaskPermissions('request')
      expect(perms).toContain('view')
      expect(perms).toContain('create')
      expect(perms).not.toContain('update')
    })

    it('returns empty array when no permissions', () => {
      setupStores({
        allowedModules: [],
        availableModules: ['request'],
      })
      const { getAvailableTaskPermissions } = useTaskPermissions()
      expect(getAvailableTaskPermissions('request')).toEqual([])
    })
  })
})
