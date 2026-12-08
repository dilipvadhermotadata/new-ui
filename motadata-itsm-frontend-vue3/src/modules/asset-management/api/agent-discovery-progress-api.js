import api from '@/api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

import {
  transformAgentProgressForList,
  transformAgentProgressHistoryForList,
} from '@/data/agent-progress'

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.statuses) {
    quals.push(
      buildRelationalQualificationStructure(
        'status',
        'in',
        qualificationFactors.statuses,
        'enum',
        'db'
      )
    )
  }
  if (qualificationFactors.ipAddress) {
    quals.push(
      buildRelationalQualificationStructure(
        'ipAddress',
        'equal',
        qualificationFactors.ipAddress,
        'string',
        'db'
      )
    )
  }
  if (qualificationFactors.platform) {
    quals.push(
      buildRelationalQualificationStructure(
        'platform',
        'in',
        [qualificationFactors.platform],
        'listEnum',
        'db'
      )
    )
  }
  if ('status' in qualificationFactors) {
    quals.push(
      buildRelationalQualificationStructure(
        'status',
        'equal',
        qualificationFactors.status,
        'boolean',
        'db'
      )
    )
  }
  if ('pollerId' in qualificationFactors) {
    quals.push(
      buildRelationalQualificationStructure(
        'pollerId',
        'in',
        qualificationFactors.pollerId,
        'long',
        'db'
      )
    )
  }
  return buildFlatQualificationStructure(quals)
}

export function getAgentDiscoveryProgressApi(filter, limit, offset) {
  return api
    .post(
      `/agentprogress/search/byqual`,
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
        items: data.objectList ? (data.objectList || []).map(transformAgentProgressForList) : [],
        total: data.totalCount,
      }
    })
}
export function getDiscoveryProgressHistoryApi(id, filter, limit, offset) {
  return api
    .post(
      `/agentprogress/${id}/ipaddressdetails`,
      {
        qualDetails:
          filter.ipAddress || 'status' in filter || filter.type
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
        items: data.objectList
          ? (data.objectList || []).map(transformAgentProgressHistoryForList)
          : [],
        total: data.totalCount,
      }
    })
}

export function stopAgentNetworkScanApi() {
  return api.post(`/agentnetwork/stop/execution`)
}
export function scanHistoryStopAgentNetworkScanApi(id) {
  return api.post(`/agentnetwork/stop/poller/execution/${id}`)
}
