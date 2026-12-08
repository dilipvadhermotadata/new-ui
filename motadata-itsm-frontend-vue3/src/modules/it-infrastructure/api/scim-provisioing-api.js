import api from '@api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import {
  transformScimProvisioningForServer,
  transformScimProvisioning,
  transformScimSupportData,
} from '@data/scim-provisioning'

import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

function buildQualification(filters) {
  const quals = []
  if (filters.name) {
    quals.push(
      buildRelationalQualificationStructure('name', 'contains', filters.name, 'string', 'db')
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getScimProvisioningApi(filters, limit, offset) {
  return api
    .post(
      '/scim/config/search/byqual',
      {
        qualDetails: filters.name ? buildQualification(filters) : undefined,
      },
      {
        params: {
          size: limit || 1000,
          offset: offset || 0,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformScimProvisioning),
        total: data.totalCount,
      }
    })
}

export function createScimProvisioningApi(data) {
  return api
    .post('/scim/config', transformScimProvisioningForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootT('scim_provisioning'),
      }),
    })
    .then((data) => transformScimProvisioning(data))
}

export function updateScimProvisioningApi(data) {
  return api
    .patch(`/scim/config/${data.id}`, transformScimProvisioningForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootT('scim_provisioning'),
      }),
    })
    .then((data) => transformScimProvisioning(data))
}

export function toggleScimProvisioing(id, enabled) {
  return api
    .patch(
      `/scim/config/${id}`,
      { enabled },
      {
        message: __rootT('updated_successfully', {
          resource: __rootT('scim_provisioning'),
        }),
      }
    )
    .then((data) => transformScimProvisioning(data))
}

export function deleteScimProvisioningApi(id) {
  return api.delete(`/scim/config/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('scim_provisioning'),
    }),
  })
}

export function getScimSupporrtedDataApi() {
  return api
    .get('/scim/config/supporteddata')
    .then((response) => transformScimSupportData(response))
}
