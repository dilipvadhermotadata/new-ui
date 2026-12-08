import api from '@/api'
import {
  transformWOLSettings,
  transformWOLSettingsForServer,
  transformWOLSchedulerForList,
  transformWOLSchedulerForServer,
  transformWOLScheduler,
  transformComputerForList,
} from '@data/wake-on-lan'
import { getRootPluaralTranslator, getRootTranslator } from '@/utils/get-module-translator'

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()

// wake on lan settings apis

export function getWOLSettingsApi() {
  return api.get('/asset/wolsetting').then(transformWOLSettings)
}

export function updateWOLSettingsApi(data) {
  return api
    .patch(`/asset/wolsetting`, transformWOLSettingsForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('wake_on_lan'),
      }),
    })
    .then(transformWOLSettings)
}

export function getWOLSchedulersApi(limit, offset) {
  return api
    .post(
      `/wakeOnLanSchedule/search/byqual`,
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
        items: (data.objectList || []).map(transformWOLSchedulerForList),
        total: data.totalCount,
      }
    })
}

export function updateWOLSchedulerApi(data) {
  return api
    .patch(`/wakeOnLanSchedule/${data.id}`, transformWOLSchedulerForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('wol_schedule'),
      }),
    })
    .then(transformWOLSchedulerForList)
}

export function createWOLSchedulerApi(data) {
  return api
    .post(`/wakeOnLanSchedule`, transformWOLSchedulerForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('wol_schedule'),
      }),
    })
    .then(transformWOLSchedulerForList)
}

export function getWOLSchedulerApi(id) {
  return api.get(`/wakeOnLanSchedule/${id}`).then(transformWOLScheduler)
}

export function deleteWOLSchedulerApi(id) {
  return api.delete(`/wakeOnLanSchedule/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('wol_schedule'),
    }),
  })
}

export function toggleEnableApi(id, data) {
  return api
    .patch(`/wakeOnLanSchedule/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('wol_schedule'),
      }),
    })
    .then(transformWOLSchedulerForList)
}

export function getComputersApi(qualifications, limit, offset, sortedColumn) {
  return api
    .post(
      `/wakeOnLanSchedule/computer/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...(sortedColumn ? { sort_by: sortedColumn } : {}),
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
        items: data.objectList ? (data.objectList || []).map(transformComputerForList) : [],
        total: data.totalCount,
      }
    })
}
