import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  transformTenant,
  transformTenantForCreate,
  transformTenantForUpdate,
  transformCount,
} from '@/data/tenant-management'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(
      buildRelationalQualificationStructure(
        'userFullName',
        'contains',
        qualificationFactors.name,
        'string',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getTenantApi(filter = {}, limit, offset) {
  return api
    .post(
      '/tenant/search/byqual',
      {
        qualDetails: filter.name ? buildQualifications(filter) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformTenant) || [],
        total: data.totalCount,
      }
    })
}

export function createTenantApi(data) {
  return api
    .post('/tenant/create', transformTenantForCreate(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('tenant'),
      }),
    })
    .then(transformTenant)
}

export function updateTenantApi(data) {
  return api
    .patch(`/tenant/${data.id}`, transformTenantForUpdate(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('tenant'),
      }),
    })
    .then(transformTenant)
}

export function enableDisableTenantApi(data) {
  return api
    .patch(
      `/tenant/${data.id}/disable`,
      { disabled: !data.enabled },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('tenant'),
        }),
      }
    )
    .then(transformTenant)
}

export function updateSubdomainApi(data) {
  return api
    .patch(
      `/tenant/${data.id}/update/subdomain`,
      { subdomain: data.subdomain },
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('tenant'),
        }),
      }
    )
    .then(transformTenant)
}

export function getCountsApi() {
  return api.get(`/tenant/license/count`).then(transformCount)
}
