import api from '@/api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
  buildSubQueryQualificationStructure,
  transformBatchQualForServer,
} from '@/data/qualification'

import {
  transformDiscoveryProgressForList,
  transformDiscoveryProgressHistoryForList,
} from '@/data/discovery-progress'

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(
      transformBatchQualForServer(
        [
          buildRelationalQualificationStructure(
            'networkName',
            'contains',
            qualificationFactors.name,
            'string',
            'db'
          ),
          buildFlatQualificationStructure([
            buildSubQueryQualificationStructure(
              buildRelationalQualificationStructure(
                'name',
                'contains',
                qualificationFactors.name,
                'string',
                'db'
              ),
              'id',
              'netowrk',
              'networkId',
              'contains'
            ),
          ]),
        ],
        'or'
      )
    )
  }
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
  if (qualificationFactors.cloudAssetName) {
    quals.push(
      buildRelationalQualificationStructure(
        'cloudAssetName',
        'contains',
        qualificationFactors.cloudAssetName,
        'string',
        'db'
      )
    )
  }
  if ('discovered' in qualificationFactors) {
    quals.push(
      buildRelationalQualificationStructure(
        'discovered',
        'equal',
        qualificationFactors.discovered,
        'boolean',
        'db'
      )
    )
  }
  if ('ping' in qualificationFactors) {
    quals.push(
      buildRelationalQualificationStructure(
        'icmp',
        'equal',
        qualificationFactors.ping,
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

export function getDiscoveryProgressApi(filter, limit, offset) {
  return api
    .post(
      `/discoveryprogress/search/byqual`,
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
        items: data.objectList
          ? (data.objectList || []).map(transformDiscoveryProgressForList)
          : [],
        total: data.totalCount,
      }
    })
}
export function getDiscoveryProgressHistoryApi(id, filter, limit, offset) {
  return api
    .post(
      `/discoveryprogress/${id}/ipaddressdetails`,
      {
        qualDetails:
          filter.ipAddress ||
          filter.cloudAssetName ||
          'ping' in filter ||
          'discovered' in filter ||
          'pollerId' in filter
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
          ? (data.objectList || []).map(transformDiscoveryProgressHistoryForList)
          : [],
        total: data.totalCount,
      }
    })
}

export function stopDiscoveryServiceApi() {
  return api.get(`/asset/discoveryservice/stop`)
}

export function stopPollerDiscoveryServiceApi(id) {
  return api.get(`/poller/discoveryservice/${id}/stop`)
}
