import api from '@api'
import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'
import {
  transformSuseRepository,
  transformSuseToken,
  transformSuseTokenServer,
} from '@data/suse-enterprise-linux'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getSuseRepositoriesApi(limit, offset) {
  return api
    .post(
      '/suse/repository/search/byqual',
      {
        qualDetails: undefined, // Add qualification building if filter criteria are added later
      },
      {
        params: {
          offset: offset || 0,
          size: limit || 10,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformSuseRepository) || [],
        total: data.totalCount,
      }
    })
}
export function getSuseTokensApi(limit, offset) {
  return api
    .post(
      '/suse/token/search/byqual',
      {
        qualDetails: undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit || 10,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformSuseToken) || [],
        total: data.totalCount,
      }
    })
}

export function updateSuseTokenApi(id, data) {
  return api
    .patch(`/suse/token/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('registration_code'),
      }),
    })
    .then(transformSuseTokenServer)
}
