import api from '@api'

import { getRootTranslator } from '@utils/get-module-translator'
import { transformAutoAssignemnt, transformAutoAssignemntForServer } from '@data/auto-assignment'

const __rootT = getRootTranslator()

export function getAutoAssignmentApi(moduleName) {
  return api.get(`${moduleName}/autoAssignment`).then(transformAutoAssignemnt)
}

export function updateAutoAssignmentApi(moduleName, assignment) {
  return api
    .patch(`${moduleName}/autoAssignment`, transformAutoAssignemntForServer(assignment), {
      message: __rootT('saved_successfully', {
        resource: __rootT('auto_assignment'),
      }),
    })
    .then(transformAutoAssignemnt)
}
