import api from '@api'
import {
  transformPreference,
  transformPreferenceForServer,
  transformTenantPreference,
  transformTenantPreferenceForServer,
  // transformTenantPreferencesForServer,
} from '@src/data/preference'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { isLoggedIn } from '@utils/auth'
import { portalDir, portalPrefix, portalPublicOrAdminPrefix } from '@utils/portal-path'

const __t = getRootTranslator()
const __tc = getRootPluaralTranslator()

export function getPreferenceApi() {
  return api.get(`${portalPrefix()}/user/preference`).then((data) => transformPreference(data))
}

export function getTenantPreferenceApi(params) {
  return api
    .get(`${portalPublicOrAdminPrefix(!isLoggedIn())}/tenantpreference`, { params })
    .then((data) => transformTenantPreference(data))
}

export function updateTenantPreferenceApi(preference) {
  return api
    .patch('tenantpreference', transformTenantPreferenceForServer(preference), {
      message: __t('saved_successfully', { resource: __tc('preference') }),
    })
    .then((data) => transformPreference(data))
}

// `silent` skips the success toast for background saves (pin toggles, tour flag).
export function updatePreferenceApi(preference, { silent = false } = {}) {
  const options = silent
    ? undefined
    : { message: __t('saved_successfully', { resource: __tc('preference') }) }
  return api
    .patch(`${portalDir()}user/preference`, transformPreferenceForServer(preference), options)
    .then((data) => transformPreference(data))
}

export function updateAdminTourGuideApi(preference) {
  return updatePreferenceApi(preference, { silent: true })
}
