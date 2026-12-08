import api from '@api'
import { portalPrefix } from '@utils/portal-path'

export function getMspApi() {
  return api.get(`${portalPrefix()}/mspconfiguration`)
}
