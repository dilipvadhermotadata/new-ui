import api from '@api'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

export function getTimezoneApi() {
  return api.get(`${portalPublicOrAdminPrefix(true)}/supported/timezones`).then((data) => {
    const options = []
    Object.keys(data).forEach((k) => {
      options.push({ text: data[k], key: k })
    })
    return options
  })
}
