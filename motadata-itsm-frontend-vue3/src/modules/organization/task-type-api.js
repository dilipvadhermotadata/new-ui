import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import { transformTaskType, transformTaskTypeForServer } from '@data/task'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function createTaskType(data) {
  const requestData = transformTaskTypeForServer(data)
  return api
    .post(`/tasktype`, requestData, {
      message: __rootT('added_successfully', {
        resource: __rootTc('task_type'),
      }),
    })
    .then(transformTaskType)
}

export function removeTaskType(data) {
  return api.delete(`/tasktype/${data.id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('task_type'),
    }),
  })
}

export function updateTaskType(data) {
  const updateData = transformTaskTypeForServer(data)
  return api
    .patch(`/tasktype/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('task_type'),
      }),
    })
    .then(transformTaskType)
}

export function updateTaskTypes(data) {
  const patchData = {}
  data.map((c, index) => {
    patchData[c.id] = { name: c.name, objOrder: c.order }
  })
  return api.patch(`/tasktype/bulk/update`, patchData, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('task_type', 2),
    }),
  })
}
