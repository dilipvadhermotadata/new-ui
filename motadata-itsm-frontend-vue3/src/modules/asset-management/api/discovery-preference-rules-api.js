import api from '@/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import {
  transformDiscoveryPreferenceRule,
  transformDiscoveryPreferenceRuleForServer,
} from '@/data/discovery-preference-rule.js'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

// product-type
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

export function getDiscoveryPreferenceRulesApi(filter, limit, offset) {
  return api
    .post(
      `/discovery-preference/search/byqual`,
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
        items: (data.objectList || []).map(transformDiscoveryPreferenceRule),
        total: data.totalCount,
      }
    })
}

export function createDiscoveryPreferenceRuleApi(data) {
  return api
    .post(`/discovery-preference`, transformDiscoveryPreferenceRuleForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('discovery_preference_rule'),
      }),
    })
    .then(transformDiscoveryPreferenceRule)
}

export function updateDiscoveryPreferenceRuleApi(data) {
  return api
    .patch(`/discovery-preference/${data.id}`, transformDiscoveryPreferenceRuleForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('discovery_preference_rule'),
      }),
    })
    .then(transformDiscoveryPreferenceRule)
}

export function deleteDiscoveryPreferenceRuleApi(id) {
  return api.delete(`/discovery-preference/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('discovery_preference_rule'),
    }),
  })
}
