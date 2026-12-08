import api from '@/api'
import { isPortalLogin } from '@/utils/auth'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import { portalDir } from '@utils/portal-path'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
  buildUnaryQualificationStructure,
} from '@/data/qualification'
import {
  transformRoleForList,
  transformRole,
  transformRoleForServer,
  transformAvailablePermissions,
} from '@/data/role'

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()

export function getSupportedPerissionsApi(moduleName) {
  return api
    .get(`/role/${moduleName ? `${moduleName}/` : ''}supportedpermissions`)
    .then(transformAvailablePermissions)
}

function buildRolesQualifications(qualificationFactors) {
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
  if (qualificationFactors.oobType) {
    quals.push(buildUnaryQualificationStructure('oobType', qualificationFactors.oobType, 'db'))
  }
  if (!quals.length) return undefined
  return buildFlatQualificationStructure(quals)
}

export function getRolesApi(
  moduleName,
  limit,
  offset,
  additionalUrlParams = {},
  qualificationFactors = {}
) {
  const qualDetails = buildRolesQualifications(qualificationFactors)
  return api
    .post(
      `${isPortalLogin() && !moduleName ? '/cportal/' : ''}role/${moduleName ? `${moduleName}/` : ''}search/byqual`,
      qualDetails ? { qualDetails } : {},
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...additionalUrlParams,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformRoleForList),
        total: data.totalCount,
      }
    })
}

export function createRoleApi(data) {
  return api.post(`/role`, transformRoleForServer(data), {
    message: __rootT('created_successfully', {
      resource: __rootTc('role'),
    }),
  })
}

export function getRoleApi(id) {
  return api.get(`role/${id}`).then(transformRole)
}

export function updateRoleApi(data) {
  return api.patch(`/role/${data.id}`, transformRoleForServer(data), {
    message: __rootT('updated_successfully', {
      resource: __rootTc('role'),
    }),
  })
}

export function deleteRoleApi(id) {
  return api.delete(`/role/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('role'),
    }),
  })
}

export function getRoleNamesApi(ids) {
  return api
    .post(
      `${portalDir()}role/search/byqual`,
      {
        qualDetails:
          ids.length > 0
            ? buildRelationalQualificationStructure('id', 'in', ids, 'long', 'db')
            : undefined,
      },
      {
        params: {
          offset: 0,
          size: ids.length,
        },
        notify: false,
      }
    )
    .then((data) => {
      return (data.objectList || []).map((r) => r.name)
    })
}
