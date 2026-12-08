import api from '@api'
import {
  transformApplicationStabilityMonitoringConfig,
  transformApplicationStabilityMonitoringData,
  transformCacheInfo,
} from '@data/application-stability-monitoring'

import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'
const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()

export function getApplicationStabilityMonitoringConfigurationApi() {
  return api
    .get(`/system-monitoring-configuration`, {
      notify: false,
    })
    .then((data) => transformApplicationStabilityMonitoringConfig(data))
}

export function getDatabaseHealthApi() {
  return api.get(`/database/health`)
}

export function updateApplicationStabilityMonitoringConfigurationApi(data) {
  return api
    .patch('/system-monitoring-configuration', data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('application_monitoring_configuration'),
      }),
    })
    .then((data) => transformApplicationStabilityMonitoringConfig(data))
}

export function getCacheInfoApi() {
  return api
    .get(`/cache/info`, {
      notify: false,
    })
    .then((data) => {
      return {
        items: (data || []).map((i) => transformCacheInfo(i)),
      }
    })
}

export function clearCacheInfoApi(name) {
  return api.get(`/cache/${name}/clear`)
}

export function getApplicationStabilityMonitoringApi(systemMonitoringTypes, limit, offset) {
  return api
    .post(
      `${systemMonitoringTypes}/system-monitoring-data/search/byqual`,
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
        items: (data.objectList || []).map((i) =>
          transformApplicationStabilityMonitoringData(i, systemMonitoringTypes)
        ),
        total: data.totalCount,
      }
    })
}

export function getApplicationStabilityMonitoringChartApi(
  systemMonitoringTypes,
  filterFactor,
  limit,
  offset
) {
  return api.post(
    `${systemMonitoringTypes}/system-monitoring-data/search/byqual`,
    {
      qualDetails:
        filterFactor.startDate && filterFactor.endDate
          ? buildFlatQualificationStructure(
              [
                buildRelationalQualificationStructure(
                  'createdTime',
                  'between',
                  [filterFactor.startDate, filterFactor.endDate],
                  'long',
                  'db'
                ),
              ].filter(Boolean)
            )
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
}
