import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { portalPrefix } from '@utils/portal-path'
import { decryptResponse } from '@utils/password'
import { transformSupportPortalConfig } from '@data/it-infrastructure'

// The public view omits the logged-in portal settings (My Approvals, My Changes, link asset, ...).
export function getSupportPortalConfigApi(params) {
  return api
    .get(`${!isLoggedIn() ? '/public' : portalPrefix()}/supportPortalConfig`, { params })
    .then(decryptResponse)
    .then(transformSupportPortalConfig)
}
