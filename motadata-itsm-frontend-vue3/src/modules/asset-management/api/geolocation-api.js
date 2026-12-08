import api from '@api'

import { getRootPluaralTranslator, getRootTranslator } from '@utils/get-module-translator'

import {
  transformGeolocationPreferences,
  transformGeolocationPreferencesForServer,
  transformGeolocationHistoryPreferences,
  transformGeolocationHistoryPreferencesForServer,
} from '@data/geolocation'

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()

export function getGeolocationPreferencesApi() {
  return api.get(`/asset/geo/preference`).then(transformGeolocationPreferences)
}

export function updateGeolocationPreferencesApi(data) {
  return api
    .patch(`/asset/geo/preference`, transformGeolocationPreferencesForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootT('geolocation_preference'),
      }),
    })
    .then(transformGeolocationPreferences)
}

export function getGeolocationHistoryPreferencesApi(limit, offset) {
  return api
    .post(
      `/asset/geo/historypreference/search/byqual`,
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
        items: (data.objectList || []).map(transformGeolocationHistoryPreferences),
        total: data.totalCount,
      }
    })
}

export function createGeolocationHistoryPreferencesApi(data) {
  return api
    .post(`/asset/geo/historypreference`, transformGeolocationHistoryPreferencesForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('geolocation_history_preference'),
      }),
    })
    .then(transformGeolocationHistoryPreferences)
}

export function updateGeolocationHistoryPreferencesApi(data, id) {
  return api
    .patch(
      `/asset/geo/historypreference/${data.id}`,
      transformGeolocationHistoryPreferencesForServer(data),
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('geolocation_history_preference'),
        }),
      }
    )
    .then(transformGeolocationHistoryPreferences)
}

export function deleteGeolocationHistoryPreferencesApi(id) {
  return api.delete(`/asset/geo/historypreference/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('geolocation_history_preference'),
    }),
  })
}
