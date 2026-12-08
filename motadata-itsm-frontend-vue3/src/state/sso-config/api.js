import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { portalPrefix } from '@utils/portal-path'
import {
  transformSsoConfig,
  transformVuexSsoConfig,
  transformSsoConfigForServer,
} from '@data/sso-config'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getSsoConfigApi(usePublic = false) {
  let apiSignature = '/ssoConfig'
  if (usePublic) {
    if (isLoggedIn()) {
      apiSignature = `${portalPrefix()}/myssoconfig`
    } else {
      apiSignature = '/public/ssoconfig/details'
    }
  }
  return api.get(apiSignature).then((data) => {
    if (apiSignature === '/public/ssoconfig/details') {
      return transformVuexSsoConfig(data)
    }
    return transformSsoConfig(data)
  })
}

export function updateSsoConfigApi(data) {
  return api
    .patch(`/ssoConfig`, transformSsoConfigForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('sso_configuration'),
      }),
    })
    .then(transformSsoConfig)
}
