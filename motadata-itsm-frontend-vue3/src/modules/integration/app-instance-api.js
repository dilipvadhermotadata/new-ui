import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAppInstancesApi(filter, id, limit, offset) {
  return api
    .post(
      `/app-instance/${id}/search/byqual`,
      {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: data.objectList || [],
        total: data.totalCount,
      }
    })
}

export function createAppInstanceApi(data, refId) {
  return api.post(`/app-instance/${refId}`, data, {
    message: __rootT('added_successfully', {
      resource: __rootTc('integration'),
    }),
  })
}

export function updateAppInstanceApi(data) {
  return api.patch(`/app-instance/${data.id}`, data, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('integration'),
    }),
  })
}

export function deleteAppInstanceApi(id) {
  return api.delete(`/app-instance/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('integration'),
    }),
  })
}
