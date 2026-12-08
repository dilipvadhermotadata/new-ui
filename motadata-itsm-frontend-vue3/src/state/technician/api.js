import api from '@api'
import { transformUserForVuex } from '@data/user'
import { isLoggedIn } from '@utils/auth'
import { portalPrefix } from '@utils/portal-path'

export function fetchTechniciansApi(params = {}) {
  return api
    .get(`${!isLoggedIn() ? '/public' : portalPrefix()}/technician/list`, {
      params: {
        ...params,
      },
      loader: false,
      notify: false,
    })
    .then(({ objectList, totalCount }) => {
      const users = (objectList || []).map(transformUserForVuex)
      return { users, total: totalCount }
    })
}
