import api from '@/api'
import UniqBy from 'lodash/uniqBy'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  transformAgentNetworkScan,
  transformAgentNetworkScanForServer,
  transformAvailableComputer,
} from '@/data/agent-network-scan'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.hostName) {
    quals.push(
      buildRelationalQualificationStructure(
        'hostName',
        'in',
        qualificationFactors.hostName,
        'string',
        'db'
      )
    )
  }
  if (qualificationFactors.excludedHostName) {
    quals.push(
      buildRelationalQualificationStructure(
        'excludedHostName',
        'not_in',
        qualificationFactors.excludedHostName,
        'string',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}
export function getAgentNetworkScanApi(filter, limit, offset) {
  return api
    .post(
      `/agentnetwork/search/byqual`,
      {},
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
        items: (data.objectList || []).map(transformAgentNetworkScan) || [],
        total: data.totalCount,
      }
    })
}
export function createAgentNetworkScanApi(data) {
  return api
    .post(`/agentnetwork`, transformAgentNetworkScanForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('agent_installation'),
      }),
    })
    .then(transformAgentNetworkScan)
}

export function updateAgentNetworkScanApi(data) {
  return api
    .patch(`/agentnetwork/${data.id}`, transformAgentNetworkScanForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('agent_installation'),
      }),
    })
    .then(transformAgentNetworkScan)
}

export function deleteAgentNetworkScanApi(id) {
  return api.delete(`/agentnetwork/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('agent_installation'),
    }),
  })
}
export function executeInstallationAgentNetworkScanApi(id, action) {
  return api
    .post(
      `/agentnetwork/execute/${action}/${id}`,
      {},
      {
        message: __rootT('executed_successfully', {
          resource: __rootTc('agent_installation'),
        }),
      }
    )
    .then(transformAgentNetworkScan)
}
export function getAvailableComputersAgentNetworkScanApi(filter, qual) {
  return api
    .post(
      `/agentnetwork/available/computers`,
      {
        qualDetails:
          filter.hostName || filter.excludedHostName ? buildQualifications(filter) : undefined,
        ...transformAgentNetworkScanForServer(qual),
      },
      {
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: UniqBy(data.adComputerList || [], 'hostName').map(transformAvailableComputer) || [],
        total: (data.adComputerList || []).length,
      }
    })
}

export function testAgentDomainScanApi(config) {
  return api.post('/test/domainNetwork', {
    domainNetworkRest: transformAgentNetworkScanForServer(config.domainNetworkRest),
  })
}
