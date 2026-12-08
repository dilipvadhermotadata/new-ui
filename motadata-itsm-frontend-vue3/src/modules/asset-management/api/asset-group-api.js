import api from '@/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
  buildNameFilterQuery,
} from '@/data/qualification'
import { transformAssetGroup, transformAssetGroupForServer } from '@/data/asset-group'
import { useAssetGroupMethods } from '@/state/asset-group/helpers'
import { portalPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// assetgroup

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(buildNameFilterQuery(qualificationFactors.name))
  }
  if (qualificationFactors.selectedName && qualificationFactors.selectedName.length) {
    quals.push(buildNameFilterQuery(qualificationFactors.selectedName, 'in'))
  }
  if (qualificationFactors.enabled) {
    quals.push(buildRelationalQualificationStructure('disabled', 'equal', false, 'boolean', 'db'))
  }
  if (qualificationFactors.ids) {
    quals.push(
      buildRelationalQualificationStructure('id', 'in', qualificationFactors.ids, 'long', 'db')
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getAssetGroupsApi(moduleName, filter, limit, offset, additionParams = {}) {
  return api
    .post(
      `${portalPrefix()}/${moduleName}/group/search/byqual`,
      {
        qualDetails:
          filter?.name || filter?.enabled || filter?.selectedName || filter?.ids
            ? buildQualifications(filter)
            : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...additionParams,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map((i) => transformAssetGroup(i, moduleName)),
        total: data.totalCount,
      }
    })
}

export function createAssetGroupApi(moduleName, data, type) {
  return api
    .post(`/${moduleName}/group`, transformAssetGroupForServer(data, moduleName), {
      message: __rootT('created_successfully', {
        resource: __rootTc(`${type}_group`),
      }),
    })
    .then((i) => {
      useAssetGroupMethods().invalidateAssetGroups()
      return transformAssetGroup(i, moduleName)
    })
}

export function updateAssetGroupApi(moduleName, data, type) {
  return api
    .patch(`/${moduleName}/group/${data.id}`, transformAssetGroupForServer(data, moduleName), {
      message: __rootT('updated_successfully', {
        resource: __rootTc(`${type}_group`),
      }),
    })
    .then((i) => {
      useAssetGroupMethods().invalidateAssetGroups()
      return transformAssetGroup(i, moduleName)
    })
}

export function deleteAssetGroupApi(moduleName, id, type) {
  return api
    .delete(`/${moduleName}/group/${id}`, {
      message: __rootT('deleted_successfully', {
        resource: __rootTc(`${type}_group`),
      }),
    })
    .then((response) => {
      useAssetGroupMethods().invalidateAssetGroups()
      return response
    })
}
