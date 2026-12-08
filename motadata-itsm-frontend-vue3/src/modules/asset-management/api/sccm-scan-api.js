import api from '@/api'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformSccmScan, transformSccmScanForServer } from '@/data/sccm-scan'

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
    buildRelationalQualificationStructure('networkType', 'equal', 'sccm_network', 'enum', 'db')
  )
  return buildFlatQualificationStructure(quals)
}
export function getSccmScanApi(filter, limit, offset) {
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
        items: (data.objectList || []).map(transformSccmScan) || [],
        total: data.totalCount,
      }
    })
}
export function createSccmScanApi(data) {
  return api
    .post(`/network`, transformSccmScanForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('sccm_scan'),
      }),
    })
    .then(transformSccmScan)
}

export function updateSccmScanApi(data) {
  return api
    .patch(`/network/${data.id}`, transformSccmScanForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('sccm_scan'),
      }),
    })
    .then(transformSccmScan)
}

export function deleteSccmScanApi(id) {
  return api.delete(`/network/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('sccm_scan'),
    }),
  })
}
export function runNowDiscoveryApi(id, scanPurpose, addAssetInCmdb = false) {
  return api
    .post(
      `/network/${id}/runnow/${scanPurpose}`,
      { addAssetInCmdb },
      {
        message: __rootT('started_successfully', {
          resource: __rootTc('sccm_scan'),
        }),
      }
    )
    .then(transformSccmScan)
}
export function testSccmScanApi(config) {
  return api.post('/test/sccmNetwork', {
    sccmNetworkRest: transformSccmScanForServer(config.SCCMNetworkRest),
  })
}
