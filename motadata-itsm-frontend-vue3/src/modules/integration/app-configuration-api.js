import api from '@api'
import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function transformAppConfiguration(config) {
  return {
    id: config.id,
    name: config.name,
    description: config.description,
    identifier: config.identifier,
    inActive: config.inActive,
    dynamicProperties: config.dynamicProperties,
    mappingProperties: config.mappingProperties,
    staticProperties: config.staticProperties,
    archived: config.removed,
    updatedAt: config.updatedTime,
    updatedBy: config.updatedById,
    canEdit: config.updatebleOob,
    canDelete: config.deleteableOob,
  }
}

export function getAppConfigurationSearchByQualApi(filter, limit, offset) {
  return api
    .post(
      `/app-configuration/search/byqual`,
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
        items: (data.objectList || []).map(transformAppConfiguration),
        total: data.totalCount,
      }
    })
}

export const deleteAppConfigurationApi = (id) => {
  return api.delete(`app-configuration/${id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('app'),
    }),
  })
}
