import api from '@api'
import { getRootTranslator } from '@utils/get-module-translator'
import { transformAssetForList } from '@data/asset'

const __rootT = getRootTranslator()

export function getMandatoryAssetsApi(moduleName, qualifications, limit, offset) {
  return api
    .post(
      `/${moduleName}/mandatory`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformAssetForList) : [],
        total: data.totalCount,
      }
    })
}
