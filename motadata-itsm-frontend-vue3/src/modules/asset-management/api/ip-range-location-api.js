import { buildFlatQualificationStructure } from '@/data/qualification'
import api from '@/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function transformIpRangeLocation(data) {
  return {
    id: data.id,
    fromIp: data.fromIp,
    toIp: data.toIp,
    locationId: data.locationId,
  }
}

export function getApi(searchCriteria, limit, offset) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  return api
    .post(
      `/iprangelocation/search/byqual`,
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
        items: (data.objectList || []).map(transformIpRangeLocation),
        total: data.totalCount,
      }
    })
}

export function createApi(data) {
  return api
    .post(`/iprangelocation`, transformIpRangeLocation(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('ip_range_location'),
      }),
    })
    .then(transformIpRangeLocation)
}

export function updateApi(data) {
  return api
    .patch(`/iprangelocation/${data.id}`, transformIpRangeLocation(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('ip_range_location'),
      }),
    })
    .then(transformIpRangeLocation)
}

export function deleteApi(id) {
  return api.delete(`/iprangelocation/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('ip_range_location'),
    }),
  })
}
