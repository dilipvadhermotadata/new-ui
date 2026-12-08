import api from '@api'

import { getRootTranslator } from '@utils/get-module-translator'
import { transformPriorityMatrix, transformPriorityMatrixForServer } from '@data/priority'

const __rootT = getRootTranslator()

export function getPriorityMatrixsApi() {
  return api
    .get('prioritymatrix', {
      params: {
        offset: 0,
        size: 1000,
      },
    })
    .then((data) => {
      return (data.objectList || []).map(transformPriorityMatrix)
    })
}

export function updatePriorityMatrixApi(data, id) {
  const updateData = transformPriorityMatrixForServer(data)
  return api
    .patch(`prioritymatrix/${id}`, updateData, {
      message: __rootT('updated_successfully', {
        resource: __rootT('priority_matrix'),
      }),
    })
    .then(transformPriorityMatrix)
}
