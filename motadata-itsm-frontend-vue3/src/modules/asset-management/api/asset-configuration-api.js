import api from '@api'
import Constants from '@constants'
import { transformRemoteDeploymentForList } from '@data/remote-deployment'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { getRootTranslator } from '@utils/get-module-translator'
import { transformDiscoveryAgents } from '@data/discovery-agents'

const __rootT = getRootTranslator()

const configType = {
  [Constants.ASSET_CONFIGURATION]: 'asset_configuration',
}

const deletedQuery = (value) =>
  buildRelationalQualificationStructure('removed', 'equal', value, 'boolean', 'db')

export function getAssetConfigurationSupportedDataApi() {
  return api.get(`/asset/configuration/supporteddata`)
}

const buildQualifications = (qualifications) => {
  const quals = []
  if (qualifications.displayName) {
    quals.push(
      buildRelationalQualificationStructure(
        'displayName',
        'contains',
        qualifications.displayName,
        'string',
        'db'
      )
    )
  }
  if (qualifications.assetConfiguration) {
    quals.push(
      buildRelationalQualificationStructure(
        'assetConfiguration',
        'in',
        [qualifications.assetConfiguration],
        'enum',
        'db'
      )
    )
  }
  if (qualifications.archived) {
    quals.push(
      buildRelationalQualificationStructure(
        'removed',
        'equal',
        qualifications.archived,
        'boolean',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function searchAssetConfigurationApi(
  moduleName,
  qualifications,
  limit,
  offset,
  sortedColumn
) {
  return api
    .post(
      `remotedeployment/search/byqual`,
      {
        ...(qualifications
          ? {
              qualDetails:
                qualifications.displayName ||
                qualifications.assetConfiguration ||
                qualifications.archived
                  ? buildQualifications(qualifications)
                  : qualifications,
            }
          : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
          configType: configType[moduleName],
        },
        notification: {
          error: {
            message: __rootT('error'),
          },
        },
      }
    )
    .then((data) => {
      return {
        items: data.objectList ? (data.objectList || []).map(transformRemoteDeploymentForList) : [],
        total: data.totalCount,
      }
    })
}

export function getAssetConfigurationComputersApi(
  searchCriteria,
  filters,
  limit,
  offset,
  additionalSearchData = {}
) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  if ('archived' in filters) {
    qualDetails.push(deletedQuery(true))
  }
  return api
    .post(
      `/computer/usbconfiguration/search/byqual`,
      {
        qual: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
        ...additionalSearchData,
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
        items: (data.objectList || []).map(transformDiscoveryAgents) || [],
        total: data.totalCount,
      }
    })
}
