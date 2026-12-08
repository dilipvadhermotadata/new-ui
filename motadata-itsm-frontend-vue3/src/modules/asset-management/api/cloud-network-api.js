import api from '@/api'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformCloudNetwork, transformCloudNetworkForServer } from '@/data/cloud-network'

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
  if (qualificationFactors.type) {
    quals.push(
      buildRelationalQualificationStructure(
        'networkType',
        'equal',
        qualificationFactors.type,
        'enum',
        'db'
      )
    )
  }

  return buildFlatQualificationStructure(quals)
}
export function getCloudNetworkApi(filter, limit, offset) {
  return api
    .post(
      `/network/search/byqual`,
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
        items: (data.objectList || []).map(transformCloudNetwork) || [],
        total: data.totalCount,
      }
    })
}
export function createCloudNetworkApi(type, data) {
  return api
    .post(`/network`, transformCloudNetworkForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc(type),
      }),
    })
    .then(transformCloudNetwork)
}

export function updateCloudNetworkApi(type, data) {
  return api
    .patch(`/network/${data.id}`, transformCloudNetworkForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc(type),
      }),
    })
    .then(transformCloudNetwork)
}

export function deleteCloudNetworkApi(type, id) {
  return api.delete(`/network/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc(type),
    }),
  })
}

export function runNowDiscoveryApi(type, id, scanPurpose, addAssetInCmdb = false) {
  return api
    .post(
      `/network/${id}/runnow/${scanPurpose}`,
      { addAssetInCmdb },
      {
        message: __rootT('started_successfully', {
          resource: __rootTc(type),
        }),
      }
    )
    .then(transformCloudNetwork)
}
