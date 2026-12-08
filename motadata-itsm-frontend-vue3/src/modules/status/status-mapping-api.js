import api from '@/api'
import { generateId } from '@/utils/id'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

function transformStatusMapping(mapping) {
  return {
    guid: generateId(),
    id: mapping.id,
    assetStatusId: mapping.assetStatusId,
    ciStatusId: mapping.ciStatusId,
    canDelete: mapping.deleteableOob,
  }
}

function transformStatusMappingForServer(moduleName, mapping) {
  return {
    model: moduleName,
    assetStatusId: mapping.assetStatusId,
    ciStatusId: mapping.ciStatusId,
  }
}

export function getAssetCiStatusMappingApi(moduleName, limit, offset) {
  return api
    .post(
      `/${moduleName}/statusmapping/search/byqual`,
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
        items: (data.objectList || []).map(transformStatusMapping),
        total: data.totalCount,
      }
    })
}

export function createAssetCiStatusMappingApi(moduleName, data) {
  const requestData = transformStatusMappingForServer(moduleName, data)
  return api
    .post(`asset-ci/statusmapping`, requestData, {
      message: __rootT('added_successfully', {
        resource: `${__rootTc('status')} ${__rootTc('mapping')}`,
      }),
    })
    .then(transformStatusMapping)
}

export function removeAssetCiStatusMappingApi(data) {
  return api.delete(`asset-ci/statusmapping/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: `${__rootTc('status')} ${__rootTc('mapping')}`,
    }),
  })
}

export function updateAssetCiStatusMappingApi(moduleName, data) {
  const updateData = transformStatusMappingForServer(moduleName, data)
  return api
    .patch(`asset-ci/statusmapping/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: `${__rootTc('status')} ${__rootTc('mapping')}`,
      }),
    })
    .then(transformStatusMapping)
}
