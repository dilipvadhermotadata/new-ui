import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformIntegration,
  transformIntegrationForServer,
  transformAppIntegration,
  transformAppIntegrationForServer,
} from '@data/integration'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getIntegrationsApi(filter, limit, offset) {
  return api
    .post(
      `/integrationbase/search/byqual`,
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
        items: (data.objectList || []).map(transformIntegration),
        total: data.totalCount,
      }
    })
}

export function createIntegrationApi(data) {
  return api
    .post(`/integrationbase`, transformIntegrationForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('integration'),
      }),
    })
    .then(transformIntegration)
}

export function updateIntegrationApi(data) {
  return api
    .patch(`/integrationbase/${data.id}`, transformIntegrationForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('integration'),
      }),
    })
    .then(transformIntegration)
}

export function deleteIntegrationApi(id) {
  return api.delete(`/integrationbase/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('integration'),
    }),
  })
}

export function getAppIntegrationsApi(filter, limit, offset) {
  return api
    .post(
      `/app/integration/search/byqual`,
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
        items: (data.objectList || []).map(transformAppIntegration),
        total: data.totalCount,
      }
    })
}

export function createAppIntegrationApi(data) {
  return api
    .post(`/app/integration`, transformAppIntegrationForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('integration'),
      }),
    })
    .then(transformAppIntegration)
}

export function updateAppIntegrationApi(data) {
  return api
    .patch(`/app/integration/${data.id}`, transformAppIntegrationForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('integration'),
      }),
    })
    .then(transformAppIntegration)
}

export function deleteAppIntegrationApi(id) {
  return api.delete(`/app/integration/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('integration'),
    }),
  })
}
