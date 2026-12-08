import { useAuthStore } from '@state/auth/authStore'
import { useAssetTypeStore } from '@/state/asset-type/assetTypeStore'
import { useCiTypeStore } from '@/state/ci-type/ciTypeStore'
import { usePriorityStore } from '@state/priority/priorityStore'
import { useLeaveTypeStore } from '@state/leave-type/leaveTypeStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'

export function token() {
  const authStore = useAuthStore()
  return authStore.token && authStore.token.access_token
}

export function publicToken() {
  const authStore = useAuthStore()
  return authStore.publicToken && authStore.publicToken.access_token
}

export function isLoggedIn() {
  const authStore = useAuthStore()
  return Boolean(authStore.user)
}

export function isPortalLogin() {
  const authStore = useAuthStore()
  return authStore.isPortalLogin
}

export function logout() {
  const authStore = useAuthStore()
  return authStore.logout()
}

export function getCurrentUser() {
  const authStore = useAuthStore()
  return authStore.user || {}
}

export function getSamlRequest() {
  const authStore = useAuthStore()
  return authStore.samlRequest || {}
}

export function isCxoUser() {
  const authStore = useAuthStore()
  return Boolean((authStore.user || {}).cxoUser)
}

export function isCxoTechnician() {
  return isCxoUser() && !isPortalLogin()
}

// export function getCurrentOrganization() {
//   return store.state.organization.organization || {}
// }

export function getPriorities() {
  const store = usePriorityStore()
  return store.priorityOptions || []
}

export function getLeaveTypes() {
  const store = useLeaveTypeStore()
  return store.leaveTypeOptions || []
}
export function theme() {
  const pref = usePreferenceStore()
  const applied = pref.appliedTheme
  return applied === 'black' ? 'dark_theme' : 'light_theme'
}
export function getAssetCiTypes(moduleName) {
  if (moduleName === 'cmdb') {
    const ciTypeStore = useCiTypeStore()
    return ciTypeStore.ciTypes || []
  }
  const assetTypeStore = useAssetTypeStore()
  return assetTypeStore.assetTypes || []
}
