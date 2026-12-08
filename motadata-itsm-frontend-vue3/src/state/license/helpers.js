import { storeToRefs } from 'pinia'
import { useLicenseStore } from './licenseStore'

/**
 * Composable for accessing license state and getters.
 * This ensures reactivity is maintained.
 *
 * @returns {object} Reactive state and getters (all are refs, use .value to access)
 */
export const useLicenseComputed = () => {
  const store = useLicenseStore()
  const {
    license,
    isTrial,
    trialExpiresAt,
    isLicenseExpiring,
    isTrialExpired,
    isLicenseExpired,
    isSuspended,
    availableModules,
    mspEnabled,
    mspPortal,
    isSaasApplication,
    aiEnabled,
    hasProjectRequesterLicense,
    userLicenseType,
  } = storeToRefs(store)

  return {
    license,
    isTrial,
    trialExpiresAt,
    isLicenseExpiring,
    isTrialExpired,
    isLicenseExpired,
    isSuspended,
    availableModules,
    mspEnabled,
    mspPortal,
    isSaasApplication,
    aiEnabled,
    hasProjectRequesterLicense,
    userLicenseType,
  }
}

/**
 * Composable for accessing license actions.
 *
 * @returns {object} Store actions
 */
export const useLicenseMethods = () => {
  const store = useLicenseStore()
  return {
    initLicense: store.init,
    fetchLicense: store.fetch,
    updateLicense: store.updateLicense,
    destroyLicense: store.destroy,
  }
}

// For backward compatibility if needed
export { useLicenseStore }
