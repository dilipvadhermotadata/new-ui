import api from '@/api'
import { generateId } from '@/utils/id'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

function transformUniqeIdentifier(data) {
  return {
    guid: generateId(),
    id: data.id,
    order: data.objOrder,
    uniqueIdentifierFields: data.uniqueIdentifierFields,
  }
}
function transformUniqeIdentifierForServer(data) {
  return {
    uniqueIdentifierFields: data.uniqueIdentifierFields,
  }
}

export function getAssetCiUniqeIdentifiersApi(moduleName, parentId, limit, offset) {
  return api
    .post(
      `${moduleName}/${parentId}/unique-indentifier/search/byqual`,
      {},
      {
        params: { offset: offset || 0, size: limit === undefined ? 1000 : limit },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformUniqeIdentifier),
        total: data.totalCount,
      }
    })
}

export function createAssetCiUniqeIdentifierApi(moduleName, parentId, data) {
  const requestData = transformUniqeIdentifierForServer(data)
  return api
    .post(`${moduleName}/${parentId}/unique-indentifier`, requestData, {
      message: __rootT('added_successfully', { resource: `${__rootTc('unique_identifier')}` }),
    })
    .then(transformUniqeIdentifier)
}

export function removeAssetCiUniqeIdentifireApi(data) {
  return api.delete(`unique-indentifier/${data.id}`, {
    message: __rootT('removed_successfully', { resource: `${__rootTc('unique_identifier')}` }),
  })
}

export function updateAssetCiUniqeIdentifierApi(data) {
  const updateData = transformUniqeIdentifierForServer(data)
  return api
    .patch(`unique-indentifier/${data.id}`, updateData, {
      message: __rootT('updated_successfully', { resource: `${__rootTc('unique_identifier')}` }),
    })
    .then(transformUniqeIdentifier)
}

export function getUniqeIdentifierSupportDataApi() {
  return api.get(`unique-indentifier/supportedData`)
}

export function bulkUpdateUniqueIdentifierApi(items) {
  const payload = {}
  items.forEach((i) => {
    payload[i.id] = { objOrder: i.order }
  })
  return api.patch(`/unique-indentifier/bulk/update`, payload, {
    message: __rootT('saved_successfully', { resource: __rootTc('unique_identifier') }),
  })
}
