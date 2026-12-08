import api from '@api'
import SortBy from 'lodash/sortBy'
import { transformCategoryRecursive } from '@data/category'
import { isLoggedIn } from '@utils/auth'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

export function getCategoriesApi(moduleName, archived = false, params = {}) {
  return api
    .get(`${portalPublicOrAdminPrefix(!isLoggedIn())}/${moduleName}/category`, {
      params: {
        ...(archived ? { archived: true } : {}),
        ...params,
      },
      loader: false,
      notify: false,
    })
    .then((data) => {
      return transformCategoryRecursive(SortBy(data, (d) => d.node.objOrder))
    })
}
