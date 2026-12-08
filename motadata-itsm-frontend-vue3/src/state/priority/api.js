import api from '@api'
import SortBy from 'lodash/sortBy'
import { transformPriority } from '@data/priority'
import { isLoggedIn } from '@utils/auth'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

export async function fetchPrioritiesApi(params) {
  try {
    const data = await api.get(`${portalPublicOrAdminPrefix(!isLoggedIn())}/priority/list`, {
      loader: false,
      notify: false,
      params,
    })
    const priorities = SortBy(data.objectList, 'objOrder')
    return priorities.map(transformPriority)
  } catch (e) {
    return []
  }
}

// Admin-only (called from admin views), so no /public or /cportal variant.
export async function getPrioritiesApi(params) {
  try {
    const data = await api.post(
      '/priority/search/byqual',
      {},
      {
        loader: false,
        notify: false,
        params,
      }
    )
    const priorities = SortBy(data.objectList, 'objOrder')
    return priorities.map(transformPriority)
  } catch (e) {
    return []
  }
}
