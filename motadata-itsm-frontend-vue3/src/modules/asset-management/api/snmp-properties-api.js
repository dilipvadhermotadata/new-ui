import api from '@/api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import { getRootTranslator, getModuleTranslator } from '@/utils/get-module-translator'
import { transformSnmpProperty, transformSnmpPropertyForServer } from '@/data/snmp-property'
import moduleConfig from './config'
const __rootT = getRootTranslator()
const __mtc = getModuleTranslator(moduleConfig.translationKey)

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
  if (qualificationFactors.tableName) {
    quals.push(
      buildRelationalQualificationStructure(
        'tableName',
        'contains',
        qualificationFactors.tableName,
        'string',
        'db'
      )
    )
  }
  if (qualificationFactors.parentId) {
    quals.push(
      buildRelationalQualificationStructure(
        'refId',
        'equal',
        qualificationFactors.parentId,
        'long',
        'db'
      )
    )
  }
  if (qualificationFactors.type) {
    quals.push(
      buildRelationalQualificationStructure(
        'fieldType',
        'equal',
        qualificationFactors.type,
        'enum',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getSnmpPropertyApi(refId, filter, limit, offset) {
  return api
    .post(
      `/snmpproperty/${refId}/search/byqual`,
      {
        qualDetails: buildQualifications(filter),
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
        items: (data.objectList || []).map(transformSnmpProperty),
        total: data.totalCount,
      }
    })
}
export function bulkCreateSnmpPropertyApi(id, data) {
  return api
    .post(`/snmpproperty/${id}/bulk/create`, data.map(transformSnmpPropertyForServer), {
      message: __rootT('added_successfully', {
        resource: __mtc('snmp_property', 2),
      }),
    })
    .then(transformSnmpProperty)
}
export function createSnmpPropertyApi(id, data) {
  return api
    .post(`/snmpproperty/${id}`, transformSnmpPropertyForServer(data), {
      message: __rootT('added_successfully', {
        resource: __mtc('snmp_property'),
      }),
    })
    .then(transformSnmpProperty)
}

export function updateSnmpPropertyApi(data) {
  return api
    .patch(`/snmpproperty/${data.id}`, transformSnmpPropertyForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __mtc('snmp_property'),
      }),
    })
    .then(transformSnmpProperty)
}

export function deleteSnmpPropertyApi(id) {
  return api.delete(`/snmpproperty/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __mtc('snmp_property'),
    }),
  })
}

export function bulkDeleteSnmpPropertiesApi(ids) {
  return api.delete(`/snmpproperty/bulk/delete`, {
    data: { objectIds: ids },
    message: __rootT('archived_successfully', {
      resource: __mtc('snmp_property', ids.length),
    }),
  })
}

export function bulkUpdateSnmpPropertiesApi(data) {
  return api.patch(`/snmpproperty/bulk/update`, data, {
    notify: true,
    message: __rootT('updated_successfully', {
      resource: __mtc('snmp_property', 2),
    }),
  })
}
