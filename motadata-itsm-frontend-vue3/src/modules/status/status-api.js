import api from '@/api'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import { transformStatus, transformStatusForServer } from '@/data/status'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function createStatusApi(moduleName, data) {
  const requestData = transformStatusForServer(data)
  return api
    .post(`${moduleName}/status`, requestData, {
      message: __rootT('added_successfully', {
        resource: __rootTc('status'),
      }),
    })
    .then(transformStatus)
}

export function removeStatusApi(moduleName, data) {
  return api.delete(`${moduleName}/status/${data.id}`, {
    message: __rootT('removed_successfully', {
      resource: __rootTc('status'),
    }),
  })
}

export function updateStatusApi(moduleName, data) {
  const updateData = transformStatusForServer(data)
  return api
    .patch(`${moduleName}/status/${data.id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootTc('status'),
      }),
    })
    .then(transformStatus)
}

export function updateStatusesApi(moduleName, data) {
  const patchData = {}
  data.map((c, index) => {
    patchData[c.id] = { name: c.name, objOrder: c.order }
  })
  return api.patch(`${moduleName}/status/bulk/update`, patchData, {
    message: __rootT('updated_successfully', {
      resource: __rootTc('status', 2),
    }),
  })
}
