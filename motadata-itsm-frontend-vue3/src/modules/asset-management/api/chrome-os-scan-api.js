import { transformChromeOsScanForServer, tansformChromeOsScan } from '@/data/chrome-os-scan'
import api from '@/api'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function createChromeOsScanApi(data) {
  return api
    .post(`/network`, transformChromeOsScanForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('chromeos_scan'),
      }),
    })
    .then(tansformChromeOsScan)
}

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
  quals.push(
    buildRelationalQualificationStructure('networkType', 'equal', 'chrome_os_network', 'enum', 'db')
  )
  return buildFlatQualificationStructure(quals)
}

export function getChromeOsScanApi(filter, limit, offset) {
  return api
    .post(
      '/network/search/byqual',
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
        items: (data.objectList || []).map(tansformChromeOsScan) || [],
        total: data.totalCount,
      }
    })
}

export function updateChromeOsScanApi(data) {
  return api
    .patch(`/network/${data.id}`, transformChromeOsScanForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('chromeos_scan'),
      }),
    })
    .then(tansformChromeOsScan)
}

export function runNowDiscoveryApi(id, scanPurpose, addAssetInCmdb = false) {
  return api
    .post(
      `/network/${id}/runnow/${scanPurpose}`,
      { addAssetInCmdb },
      {
        message: __rootT('started_successfully', {
          resource: __rootTc('chromeos_scan'),
        }),
      }
    )
    .then(tansformChromeOsScan)
}

export function deleteChromeOsScanApi(id) {
  return api.delete(`/network/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('chromeos_scan'),
    }),
  })
}
