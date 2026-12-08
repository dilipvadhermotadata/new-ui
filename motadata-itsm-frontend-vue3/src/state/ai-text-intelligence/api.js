import api from '@/api'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { portalPrefix } from '@utils/portal-path'
import {
  transformAiTextIntelligenceConfig as transformConfig,
  transformAiTextIntelligenceConfigForServer as transformConfigForServer,
  transformAiTextIntelligenceAppConfig as transformAppConfig,
  STORE_TO_API_KEYS,
} from '@/data/ai-management'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

/**
 * Get all AI text intelligence configs in one call
 * GET /api/text_intelligence/config
 */
export function getAiTextIntelligenceAppConfigApi() {
  return api
    .get(`/text_intelligence${portalPrefix()}/config`, { notify: false })
    .then(transformAppConfig)
}

/**
 * Get single feature config (legacy - uses bulk API internally)
 */
export function getAiTextIntelligenceConfigApi(featureName) {
  return api
    .get(`/text_intelligence/config`, { notify: false })
    .then((appConfig) => {
      const apiKey = STORE_TO_API_KEYS[featureName] || featureName
      if (appConfig && Object.prototype.hasOwnProperty.call(appConfig, apiKey)) {
        return transformConfig(appConfig[apiKey])
      }
      return { enabled: false }
    })
    .catch((error) => {
      if (error.response?.status === 404) return { enabled: false }
      throw error
    })
}

/**
 * Update AI text intelligence config using single PATCH endpoint
 * PATCH /api/text_intelligence/config
 * Body: { featureName: true/false }
 */
export function updateAiTextIntelligenceConfigApi(featureName, config) {
  // Convert store key to API key
  const apiKey = STORE_TO_API_KEYS[featureName] || featureName

  // Build payload: { apiKey: enabled }
  const payload = {
    [apiKey]: !!config?.enabled,
  }

  return api
    .patch(`/text_intelligence/config`, payload, {
      message: __rootT('updated_successfully', {
        resource: __rootTc(featureName),
      }),
    })
    .then((response) => {
      // Return the updated config for this feature
      if (response && Object.prototype.hasOwnProperty.call(response, apiKey)) {
        return transformConfig(response[apiKey])
      }
      return { enabled: !!config?.enabled }
    })
}

export const __internal = { transformConfig, transformConfigForServer, transformAppConfig }
