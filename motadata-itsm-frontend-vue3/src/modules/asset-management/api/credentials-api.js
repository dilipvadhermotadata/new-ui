import api from '@/api'
import {
  // getModuleTranslator,
  getRootTranslator,
  getRootPluaralTranslator,
} from '@/utils/get-module-translator'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformCredentials, transformCredentialsForServer } from '@/data/credentials'
// import moduleConfig from './config'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()
// const __t = getModuleTranslator(moduleConfig.translationKey)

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
  if (qualificationFactors.discoveryType) {
    quals.push(
      buildRelationalQualificationStructure(
        'discoveryType',
        'equal',
        qualificationFactors.discoveryType,
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.omittedTypes && qualificationFactors.omittedTypes.length) {
    quals.push(
      buildRelationalQualificationStructure(
        'discoveryType',
        'not_in',
        qualificationFactors.omittedTypes,
        'enum',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}
export function getCredentialsApi(filter, limit, offset) {
  return api
    .post(
      `/credential/search/byqual`,
      {
        qualDetails:
          filter.name || filter.enabled || filter.discoveryType || filter.omittedTypes
            ? buildQualifications(filter)
            : undefined,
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
        items: (data.objectList || []).map(transformCredentials) || [],
        total: data.totalCount,
      }
    })
}
export function createCredentialsApi(data) {
  return api
    .post(`/credential`, transformCredentialsForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('credentials'),
      }),
    })
    .then(transformCredentials)
}

export function updateCredentialsApi(data) {
  return api
    .patch(`/credential/${data.id}`, transformCredentialsForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('credentials'),
      }),
    })
    .then(transformCredentials)
}

export function deleteCredentialsApi(id) {
  return api.delete(`/credential/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('credentials'),
    }),
  })
}
export function getSupportedDataCloudCredentialsApi() {
  return api.get(`/credential/supportedData`)
}

export function testCredentialsApi(config) {
  return api.post('/credential/test', {
    credentialRest: transformCredentialsForServer(config.credentialRest),
    ipAddress: config.ipAddress,
    pollerId: config.pollerId,
  })
}
