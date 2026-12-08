import SortBy from 'lodash/sortBy'
import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { buildNameFilterQuery, buildFlatQualificationStructure } from '@data/qualification'
import { transformSoftwareType, transformSoftwareTypeForServer } from '@data/software-type'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// softwaretype

const buildQualification = ({ name, selectedName }) => {
  return {
    ...(name || selectedName
      ? {
          qualDetails: buildFlatQualificationStructure(
            [
              name && buildNameFilterQuery(name),
              selectedName && buildNameFilterQuery(selectedName),
            ].filter(Boolean)
          ),
        }
      : {}),
  }
}
export function getSoftwareTypesApi({ name, selectedName }, pageSize, offset, params = {}) {
  return api
    .post('/asset/softwaretype/search/byqual', buildQualification({ name, selectedName }), {
      params: {
        size: pageSize || 1000,
        offset: offset || 0,
        ...params,
      },
      notify: false,
    })
    .then((data) => {
      const list = SortBy(data.objectList || [], (d) => d.objOrder)
      return { items: list.map(transformSoftwareType), total: data.totalCount }
    })
}

export function createSoftwareTypeApi(data) {
  const updateData = transformSoftwareTypeForServer(data)
  return api
    .post('/asset/softwaretype', updateData, {
      message: __rootT('added_successfully', {
        resource: __rootTc('software_type'),
      }),
    })
    .then(transformSoftwareType)
}

export function removeSoftwareTypeApi(data) {
  return api.delete(`/asset/softwaretype/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('software_type'),
    }),
  })
}

export function updateSoftwareTypeApi(data) {
  const updateData = transformSoftwareTypeForServer(data)
  return api
    .patch(`/asset/softwaretype/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('software_type'),
      }),
    })
    .then(transformSoftwareType)
}
