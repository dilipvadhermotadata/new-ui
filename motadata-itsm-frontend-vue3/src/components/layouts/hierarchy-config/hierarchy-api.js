import api from '@api'

import {
  getRootTranslator,
  // getRootPluaralTranslator,
} from '@utils/get-module-translator'
import {
  transformHierarchyConfig,
  transformHierarchyConfigForServer,
} from '@components/layouts/hierarchy-config/hierarchy-config'
import { isLoggedIn } from '@utils/auth'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

const __rootT = getRootTranslator()
// const __rootTc = getRootPluaralTranslator()

export function updateHierarchyConfigApi(moduleName, data) {
  return api
    .patch(`${moduleName}/hierarchyManagement`, transformHierarchyConfigForServer(data), {
      message: __rootT('updated_successfully', {
        resource: `${__rootT(moduleName)} ${__rootT('configuration', 2)}`,
      }),
    })
    .then(transformHierarchyConfig)
}

export function getHierarchyConfigApi(moduleName) {
  return api
    .get(`${portalPublicOrAdminPrefix(!isLoggedIn())}/${moduleName}/hierarchyManagement`, {
      loader: false,
      notify: false,
    })
    .then(transformHierarchyConfig)
}
