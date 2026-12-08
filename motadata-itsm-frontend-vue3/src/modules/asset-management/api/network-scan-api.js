import api from '@/api'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformNetworkScan, transformNetworkScanForServer } from '@/data/network-scan'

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
  quals.push(
    buildRelationalQualificationStructure('networkType', 'equal', 'ip_range_network', 'enum', 'db')
  )
  return buildFlatQualificationStructure(quals)
}

export function getNetworkScanApi(filter, limit, offset) {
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
        items: (data.objectList || []).map(transformNetworkScan) || [],
        total: data.totalCount,
      }
    })
}

export function createNetworkScanApi(data) {
  return api
    .post(`/network`, transformNetworkScanForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('network_scan'),
      }),
    })
    .then(transformNetworkScan)
}

export function updateNetworkScanApi(data) {
  return api
    .patch(`/network/${data.id}`, transformNetworkScanForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('network_scan'),
      }),
    })
    .then(transformNetworkScan)
}

export function deleteNetworkScanApi(id) {
  return api.delete(`/network/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('network_scan'),
    }),
  })
}

export function runNowDiscoveryApi(id, scanPurpose, pollerId, addAssetInCmdb = false) {
  return api
    .post(
      `/network/${id}/runnow/${scanPurpose}`,
      { addAssetInCmdb },
      {
        message: __rootT(pollerId ? 'submitted_successfully' : 'started_successfully', {
          resource: __rootTc('network_scan'),
        }),
      }
    )
    .then(transformNetworkScan)
}
