import api from '@api'

import { getRootTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
// data reindexing api
export function reindexApi(data) {
  return api.post(`/reindex`, data, {
    message: __rootT('started_successfully', {
      resource: 'Reindex',
    }),
  })
}

export function updateLogInfoApi(data) {
  return api.get(`/log/setLogLevel`, {
    params: {
      level: data.level,
    },
    message: __rootT('updated_successfully', {
      resource: __rootT('log_config'),
    }),
  })
}

export function getLogInfoApi() {
  return api
    .get(`/log/info`, {
      notify: false,
    })
    .then((data) => {
      let level
      data.forEach((i) => {
        if (i['com.flotomate.common.logger.ServiceLogger']) {
          level = i['com.flotomate.common.logger.ServiceLogger']
        }
      })
      return { level }
    })
}
