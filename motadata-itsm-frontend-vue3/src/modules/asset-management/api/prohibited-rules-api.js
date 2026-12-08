import api from '@api'
import { transformSupportData } from '@data/workflow'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { transformProhibitedRule, transformProhibitedRuleForServer } from '@data/prohibited-rule'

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
  if (qualificationFactors.enabled) {
    quals.push(buildRelationalQualificationStructure('disabled', 'equal', false, 'boolean', 'db'))
  }
  return buildFlatQualificationStructure(quals)
}

export function getSupportDataApi() {
  return api.get(`/asset/prohibitedRule/supportedData`).then((data) => {
    return transformSupportData({
      qualifications: data.objectList || [],
    })
  })
}

export function getProhibitedRulesApi(filter, limit, offset) {
  return api
    .post(
      `/asset/prohibitedRule/search/byqual`,
      {
        qualDetails: filter.name || filter.enabled ? buildQualifications(filter) : undefined,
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
        items: (data.objectList || []).map(transformProhibitedRule),
        total: data.totalCount,
      }
    })
}

export function createProhibitedRuleApi(data) {
  return api
    .post(`/asset/prohibitedRule`, transformProhibitedRuleForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('software_rule_preference'),
      }),
    })
    .then(transformProhibitedRule)
}

export function updateProhibitedRuleApi(data) {
  return api
    .patch(`/asset/prohibitedRule/${data.id}`, transformProhibitedRuleForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('software_rule_preference'),
      }),
    })
    .then(transformProhibitedRule)
}

export function deleteProhibitedRuleApi(id) {
  return api.delete(`/asset/prohibitedRule/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('software_rule_preference'),
    }),
  })
}

export function scanExistingSoftwareApi() {
  return api.get(`/asset/prohibitedRule/runnow`, {
    message: __rootT('software_rule_preference_scanning_started'),
    notify: true,
  })
}

export function bulkDeleteApi(ids) {
  return api.delete(`/asset/bulk/delete/prohibitedrule`, {
    data: { objectIds: ids },
    message: __rootT('deleted_successfully', {
      resource: __rootTc('software_rule_preference', ids.length),
    }),
  })
}

export function bulkEnableOrDisableApi(ids, data) {
  const updateData = {
    objectIds: ids,
    updateMap: {
      disabled: data,
    },
  }
  return api.patch(`/asset/bulk/update/prohibitedrule`, updateData, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('software_rule_preference', ids.length),
    }),
  })
}
