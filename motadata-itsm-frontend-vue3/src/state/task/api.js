import api from '@api'
import SortBy from 'lodash/sortBy'
import { transformTaskType } from '@data/task'
import { portalPrefix } from '@utils/portal-path'

export function getTaskTypes(params = {}) {
  return api
    .post(
      `${portalPrefix()}/tasktype/search/byqual`,
      {},
      {
        params: {
          offset: 0,
          size: 1000,
          ...params,
        },
        notify: false,
      }
    )
    .then((data) => SortBy(data.objectList || [], 'objOrder').map(transformTaskType))
}
