import api from '@api'
import { isPortalLogin } from '@utils/auth'
import {
  transformSupportData,
  transformFormRuleForServer,
  transformFormRuleForList,
} from '@data/form-rules'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { portalOrPublicPrefix } from '@utils/portal-path'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getSupportDataApi(model, id) {
  return api
    .get(`${model}${id ? `/${id}` : ''}/formrule/supportedData`)
    .then((data) => transformSupportData(model, data))
}

export function createFormRuleApi(moduleName, formrule) {
  return api
    .post(
      `${moduleName}${formrule.parentId ? `/${formrule.parentId}` : ''}/formrule`,
      transformFormRuleForServer(formrule),
      {
        message: __rootT('created_successfully', {
          resource: __rootTc('form_rule'),
        }),
      }
    )
    .then(transformFormRuleForList)
}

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
  if (qualificationFactors.executionTypes) {
    quals.push(
      buildRelationalQualificationStructure(
        'formRuleExecutionOn',
        'in',
        Array.isArray(qualificationFactors.executionTypes)
          ? qualificationFactors.executionTypes
          : [qualificationFactors.executionTypes],
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.eventType) {
    quals.push(
      buildRelationalQualificationStructure(
        'formRuleEvent',
        'in',
        Array.isArray(qualificationFactors.eventType)
          ? qualificationFactors.eventType
          : [qualificationFactors.eventType],
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.filterType) {
    quals.push(
      buildRelationalQualificationStructure(
        'disabled',
        'equal',
        qualificationFactors.filterType !== 'enabled',
        'boolean',
        'db'
      )
    )
  }
  if (qualificationFactors.reversibleAction) {
    quals.push(
      buildRelationalQualificationStructure(
        'reversibleAction',
        'equal',
        qualificationFactors.reversibleAction,
        'boolean',
        'db'
      )
    )
  }
  if (qualificationFactors.formRuleUserType) {
    quals.push(
      buildRelationalQualificationStructure(
        'formRuleUserType',
        'in',
        qualificationFactors.formRuleUserType,
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.createdTime) {
    quals.push(
      buildRelationalQualificationStructure(
        'createdAt',
        'equal',
        qualificationFactors.createdTime,
        'long',
        'db'
      )
    )
  }
  // Handle qualifications from FlotoSearchBar
  if (qualificationFactors.quals && Array.isArray(qualificationFactors.quals)) {
    quals.push(...qualificationFactors.quals.filter(Boolean))
  }
  return buildFlatQualificationStructure(quals)
}

export function getFormRulesApi(qualificationFactors, limit, offset, isPublic) {
  const publicOrPortalPrefix = portalOrPublicPrefix()
  return api
    .post(
      `${isPublic || isPortalLogin() ? publicOrPortalPrefix : ''}/${qualificationFactors.moduleName}${
        qualificationFactors.parentId ? `/${qualificationFactors.parentId}` : ''
      }/formrule/search/byqual`,
      { qualDetails: buildQualifications(qualificationFactors) },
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
        items: (data.objectList || []).map(transformFormRuleForList),
        total: data.totalCount,
      }
    })
}

export function updateFormRuleApi(data) {
  return api
    .patch(`formrule/${data.id}`, transformFormRuleForServer(data), {
      message: __rootT('saved_successfully', {
        resource: __rootTc('form_rule'),
      }),
    })
    .then(transformFormRuleForList)
}

export function bulkUpdateFormRuleApi(moduleName, items) {
  const payload = {}
  items.forEach((i) => {
    payload[i.id] = { objOrder: i.order }
  })
  return api.patch(`${moduleName}/formrule/order/update`, payload, {
    message: __rootT('saved_successfully', {
      resource: __rootTc('form_rule', 2),
    }),
  })
}

export function bulkDeleteFormRuleApi(moduleName, ids) {
  return api.delete(`${moduleName}/formrule/bulk/delete`, {
    data: { objectIds: Array.isArray(ids) ? ids : [ids] },
    message: __rootT('deleted_successfully', {
      resource: __rootTc('form_rule', 2),
    }),
  })
}

export function bulkDisableFormRuleApi(moduleName, ids, disabled = true) {
  const objectIds = Array.isArray(ids) ? ids : ids != null ? [ids] : []
  const payload = {
    objectIds,
    updateMap: { disabled },
  }
  return api.patch(
    `${moduleName}/formrule/bulk/update`,
    { objectIds: payload.objectIds, updateMap: payload.updateMap },
    {
      message: __rootT('updated_successfully', {
        resource: __rootTc('form_rule', 2),
      }),
    }
  )
}

export function bulkEnableFormRuleApi(moduleName, ids) {
  return bulkDisableFormRuleApi(moduleName, ids, false)
}

export function toggleEnableApi(moduleName, id, data) {
  return api
    .patch(`${moduleName}/formrule/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('form_rule'),
      }),
    })
    .then((data) => transformFormRuleForList(data))
}

export function deleteFormRuleApi(id) {
  return api.delete(`formrule/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('form_rule'),
    }),
  })
}
