import api from '@api'
import SortBy from 'lodash/sortBy'
import { transformImpact } from '@data/impact'
import { isLoggedIn } from '@utils/auth'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

export function fetchImpactsApi(params) {
  return api
    .get(`${portalPublicOrAdminPrefix(!isLoggedIn())}/impact/list`, {
      notify: false,
      params,
    })
    .then((data) => {
      const impact = SortBy(data.objectList || [], 'objOrder')
      return impact.map(transformImpact)
    })
}

// Admin-only (called from admin views), so no /public or /cportal variant.
export function getImpactsApi(params) {
  return api
    .post(
      '/impact/search/byqual',
      {},
      {
        notify: false,
        params,
      }
    )
    .then((data) => {
      const impact = SortBy(data.objectList || [], 'objOrder')
      return impact.map(transformImpact)
    })
}
