import { computed } from 'vue'
import Constants from '@/constants'
import { usePreferenceComputed } from '@/state/preference'
import { useLicenseComputed } from '@/state/license'
import { useLicenseStore } from '@/state/license/licenseStore'
import { usePreferenceStore } from '@/state/preference/preferenceStore'

/**
 * Task Permissions Composable
 * Vue 3 equivalent of taskPermissionsMixin from Vue 2
 */
export function useTaskPermissions() {
  // Get store instances for initialization checks
  const licenseStore = useLicenseStore()
  const preferenceStore = usePreferenceStore()

  // Computed properties from external modules
  const { myAllowedModules, allowConversationSaveInDraft } = usePreferenceComputed()
  const { availableModules, hasProjectRequesterLicense } = useLicenseComputed()

  /**
   * Gets the permission string based on module name and action
   */
  const getTaskPermissionString = (moduleName, action) => {
    const moduleMap = {
      [Constants.REQUEST]: `request.task.${action}`,
      [Constants.PROBLEM]: `problem.task.${action}`,
      [Constants.CHANGE]: `change.task.${action}`,
      [Constants.RELEASE]: `release.task.${action}`,
      [Constants.PROJECT]: `project.task.${action}`,
      [Constants.TASK]: `task.${action}`,
      [Constants.ASSET_HARDWARE]: `asset_hardware.task.${action}`,
      [Constants.ASSET_NON_IT]: `asset_non_it.task.${action}`,
      [Constants.ASSET_CONSUMABLE]: `asset_consumable.task.${action}`,
      [Constants.CMDB]: `cmdb.task.${action}`,
    }
    return moduleMap[moduleName] || `task.${action}`
  }

  /**
   * Base method to check task permissions
   */
  const hasTaskPermission = (moduleName, action) => {
    // Check if stores are initialized, if not, return false for safety
    if (!licenseStore.license || Object.keys(licenseStore.license).length === 0) {
      return false
    }

    if (!preferenceStore.preferences || Object.keys(preferenceStore.preferences).length === 0) {
      return false
    }

    if (
      moduleName === Constants.PROJECT &&
      availableModules.value &&
      availableModules.value.indexOf(Constants.PROJECT) >= 0 &&
      hasProjectRequesterLicense.value
    ) {
      return true
    }
    const permissionString = getTaskPermissionString(moduleName, action)
    return myAllowedModules.value && myAllowedModules.value.indexOf(permissionString) !== -1
  }

  /**
   * Permission check methods for specific actions
   */
  const canViewTask = (moduleName) => hasTaskPermission(moduleName, 'view')

  const canCreateTask = (moduleName) => hasTaskPermission(moduleName, 'create')

  const canUpdateTask = (moduleName) => hasTaskPermission(moduleName, 'update')

  const canAssignTask = (moduleName) => hasTaskPermission(moduleName, 'assign')

  const canUpdateTaskPriority = (moduleName) => hasTaskPermission(moduleName, 'update_priority')

  const canUpdateTaskStatus = (moduleName) => hasTaskPermission(moduleName, 'update_status')

  const canResolveTask = (moduleName) =>
    canUpdateTaskStatus(moduleName) && hasTaskPermission(moduleName, 'resolve')

  const canCloseTask = (moduleName) =>
    canUpdateTaskStatus(moduleName) && hasTaskPermission(moduleName, 'close')

  const canReopenTask = (moduleName) =>
    canUpdateTaskStatus(moduleName) && hasTaskPermission(moduleName, 'reopen')

  const canArchiveTask = (moduleName) => hasTaskPermission(moduleName, 'archive')

  /**
   * Check if user has any task permissions for the given module
   */
  const hasAnyTaskPermissions = (moduleName) => {
    const permissions = [
      'view',
      'create',
      'update',
      'assign',
      'update_priority',
      'update_status',
      'resolve',
      'close',
      'reopen',
      'archive',
    ]
    return permissions.some((permission) => hasTaskPermission(moduleName, permission))
  }

  /**
   * Check if user has all required permissions for a specific action
   * Useful for complex operations that require multiple permissions
   */
  const hasRequiredTaskPermissions = (moduleName, requiredPermissions) => {
    return requiredPermissions.every((permission) => hasTaskPermission(moduleName, permission))
  }

  /**
   * Get all available task permissions for a module
   * Useful for debugging or displaying available actions
   */
  const getAvailableTaskPermissions = (moduleName) => {
    const permissions = [
      'view',
      'create',
      'update',
      'assign',
      'update_priority',
      'update_status',
      'resolve',
      'close',
      'reopen',
      'archive',
    ]
    return permissions.filter((permission) => hasTaskPermission(moduleName, permission))
  }

  return {
    // Core methods from Vue 2 implementation
    getTaskPermissionString,
    hasTaskPermission,

    // Permission check methods for specific actions
    canViewTask,
    canCreateTask,
    canUpdateTask,
    canAssignTask,
    canUpdateTaskPriority,
    canUpdateTaskStatus,
    canResolveTask,
    canCloseTask,
    canReopenTask,
    canArchiveTask,

    // Utility methods
    hasAnyTaskPermissions,
    hasRequiredTaskPermissions,
    getAvailableTaskPermissions,

    // Additional computed properties
    allowConversationSaveInDraft,
    myAllowedModules,
  }
}
