import api from '@api'
import { transformSupportData } from '@data/workflow'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import {
  transformSoftwareNormalizationRule,
  transformSoftwareNormalizationRuleForServer,
  transformSchedule,
  transformScheduleForServer,
} from '@data/software-normalization-rule'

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
  return quals
}

export function getSupportDataApi(ruleType) {
  return api
    .get(`asset/softwareNormalization/supportedData`, {
      params: {
        ruleType,
      },
    })
    .then(transformSupportData)
}

export function getSoftwareNormalizationRulesApi(filters, searchCriterias, limit, offset) {
  const qualDetails = [...((searchCriterias || {}).quals || []), ...buildQualifications(filters)]
  return api
    .post(
      `/asset/softwareNormalization/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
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
        items: (data.objectList || []).map(transformSoftwareNormalizationRule),
        total: data.totalCount,
      }
    })
}

export function createSoftwareNormalizationRuleApi(data) {
  return api
    .post(`/asset/softwareNormalization`, transformSoftwareNormalizationRuleForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('software_normalization_rule'),
      }),
    })
    .then(transformSoftwareNormalizationRule)
}

export function updateSoftwareNormalizationRuleApi(data) {
  return api
    .patch(
      `/asset/softwareNormalization/${data.id}`,
      transformSoftwareNormalizationRuleForServer(data),
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('software_normalization_rule'),
        }),
      }
    )
    .then(transformSoftwareNormalizationRule)
}

export function deleteSoftwareNormalizationRuleApi(id) {
  return api.delete(`/asset/softwareNormalization/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('software_normalization_rule'),
    }),
  })
}

export function runNowApi() {
  return api.get(`/asset/softwareNormalization/runnow`, {
    message: __rootT('run_now_started'),
    notify: true,
  })
}
export function bulkUpdateSoftwareNormalizationRuleApi(items) {
  const payload = {}
  items.forEach((i) => {
    payload[i.id] = { objOrder: i.order }
  })
  return api.patch(`asset/softwareNormalization/bulk/update`, payload, {
    message: __rootT('saved_successfully', {
      resource: __rootTc('software_normalization_rule', 2),
    }),
  })
}

export function getScheduleApi() {
  return api.get(`/asset/softwareNormalization/schedule`).then(transformSchedule)
}

export function updateScheduleApi(data) {
  return api
    .patch(`/asset/softwareNormalization/schedule`, transformScheduleForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('schedule'),
      }),
    })
    .then(transformSchedule)
}

export function toggleScheduleApi(data) {
  return api
    .patch(
      `/asset/softwareNormalization/schedule`,
      { disabled: !data.enabled },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('schedule'),
        }),
      }
    )
    .then(transformSchedule)
}
