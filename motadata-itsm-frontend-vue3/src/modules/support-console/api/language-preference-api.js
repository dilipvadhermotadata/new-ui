import api from '@api'
import { portalPrefix } from '@utils/portal-path'

export function getSupportedLanguagesApi() {
  return api.get(`/supported/languages`).then((data) => {
    return {
      items: data.map((d) => {
        return {
          key: d.key,
          text: d.value,
        }
      }),
    }
  })
}

export function getEnabledLanguagesApi() {
  return api.get(`${portalPrefix()}/enabled/languages`)
}
