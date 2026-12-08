import api from '@api'
import { portalPrefix } from '@utils/portal-path'

export function getFieldMappingApi(moduleName, additionalUrlParams = {}) {
  return api.get(`${portalPrefix()}/fieldmapping/user/${moduleName}`, {
    params: {
      ...additionalUrlParams,
    },
  })
}
