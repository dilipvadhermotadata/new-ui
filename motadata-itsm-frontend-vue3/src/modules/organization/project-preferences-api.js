import api from '@api'

import { getRootTranslator } from '@utils/get-module-translator'

import { transformProjectConfig, transformProjectConfigForServer } from '@data/project-preference'

const __rootT = getRootTranslator()

export function getProjectConfigApi() {
  return api.get(`/projectconfig`).then(transformProjectConfig)
}

export function createProjectConfigApi(data) {
  return api
    .patch('/projectconfig', transformProjectConfigForServer(data), {
      message: __rootT('added_successfully', {
        resource: `${__rootT('project_config')}`,
      }),
    })
    .then(transformProjectConfig)
}
