import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformDepartment, transformDepartmentForServer } from '@data/department'
import { isLoggedIn } from '@utils/auth'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(
      buildRelationalQualificationStructure(
        'name',
        'contains',
        qualificationFactors.name,
        'string',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}
export function getAllDepartmentsApi(filter, limit, offset) {
  return api
    .post(
      `${!isLoggedIn() ? '/public' : ''}/department/search/byqual`,
      {
        qualDetails: filter.name ? buildQualifications(filter) : undefined,
      },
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
        items: (data.objectList || []).map(transformDepartment),
        total: data.totalCount,
      }
    })
}
export function getDepartmentApi(id) {
  return api.get(`/department/${id}`).then((data) => transformDepartment(data))
}
export function createDepartmentApi(data) {
  const updateData = transformDepartmentForServer(data)
  return api
    .post('department', updateData, {
      message: __rootT('added_successfully', {
        resource: __rootTc('department'),
      }),
    })
    .then(transformDepartment)
}

export function removeDepartmentApi(data) {
  return api.delete(`department/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('department'),
    }),
  })
}

export function updateDepartmentApi(data) {
  const updateData = transformDepartmentForServer(data)
  return api
    .patch(`department/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('department'),
      }),
    })
    .then(transformDepartment)
}

export function updateDepartmentsApi(data) {
  const patchData = {}
  data.map((c, index) => {
    patchData[c.id] = { name: c.name, objOrder: index + 1 }
  })
  return api.patch('department/bulk/update', patchData, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('department'),
    }),
  })
}
