import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformIpAddressRestriction,
  transformIpAddressRestrictionForServer,
} from '@data/ip-address-restriction'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getIpAddressRestrictionApi(limit, offset) {
  return api
    .post(
      `/ipAddressRestriction/search/byqual`,
      {},
      {
        params: {
          size: limit === undefined ? 1000 : limit,
          offset: offset || 0,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformIpAddressRestriction) || [],
        total: data.totalCount,
      }
    })
}

export function createIpAddressRestrictionApi(data) {
  return api
    .post(`/ipAddressRestriction`, transformIpAddressRestrictionForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('ip_address_restriction'),
      }),
    })
    .then(transformIpAddressRestriction)
}

export function updateIpAddressRestrictionApi(data) {
  return api
    .patch(`/ipAddressRestriction/${data.id}`, transformIpAddressRestrictionForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('ip_address_restriction'),
      }),
    })
    .then(transformIpAddressRestriction)
}

export function deleteIpAddressRestrictionApi(id) {
  return api.delete(`/ipAddressRestriction/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('ip_address_restriction'),
    }),
  })
}
