import api from '@/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  transformAutoTaskCreate,
  transformAutoTaskCreateForServer,
  transformAutoTaskCreateForList,
} from '@/data/auto-task-create'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAutoTaskCreatesApi(limit, offset) {
  return api
    .post(
      '/task/AutoTaskCreate/search/byqual',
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
        items: (data.objectList || []).map(transformAutoTaskCreateForList),
        total: data.totalCount,
      }
    })
}

export function createAutoTaskCreateApi(task) {
  return api.post('/task/AutoTaskCreate/', transformAutoTaskCreateForServer(task), {
    message: __rootT('created_successfully', {
      resource: __rootTc('task_schedule'),
    }),
  })
}

export function getAutoTaskCreateApi(id) {
  return api.get(`/task/AutoTaskCreate/${id}`).then((data) => transformAutoTaskCreate(data))
}

export function updateAutoTaskCreateApi(data) {
  return api
    .patch(`/task/AutoTaskCreate/${data.id}`, transformAutoTaskCreateForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('task_schedule'),
      }),
    })
    .then(transformAutoTaskCreate)
}

export function deleteAutoTaskCreateApi(id) {
  return api.delete(`/task/AutoTaskCreate/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('task_schedule'),
    }),
  })
}

export function toggleEnableApi(id, data) {
  return api
    .patch(`/task/AutoTaskCreate/${id}`, data, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('task_schedule'),
      }),
    })
    .then((data) => transformAutoTaskCreateForList(data))
}
